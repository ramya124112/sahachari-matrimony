import express from 'express';
import { body, validationResult } from 'express-validator';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { authenticate } from '../middleware/auth';
import { asyncHandler } from '../utils/asyncHandler';
import { ApiResponse, AuthenticatedRequest } from '../types';
import prisma from '../prisma';
import { config } from '../config';
import { authLimiter } from '../middleware/rateLimiter';
import { generateOtp, getOtpExpiry } from '../utils/otp';
import { sendSms } from '../services/sms';
import { sendEmail } from '../services/email';

const router = express.Router();

const formatValidationError = (req: AuthenticatedRequest, res: express.Response) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Validation failed',
        fields: errors.array().reduce((acc, err) => {
          const key = (err as any).param || 'unknown';
          acc[key] = acc[key] || [];
          acc[key].push(err.msg);
          return acc;
        }, {} as Record<string, string[]>),
      },
    });
  }
  return null;
};

router.post('/register', authLimiter, [
  body('email').isEmail().normalizeEmail(),
  body('mobile').isMobilePhone('en-IN'),
  body('firstName').trim().isLength({ min: 1 }),
  body('lastName').trim().isLength({ min: 1 }),
  body('password').custom((value) => {
    if (value.length < 10) throw new Error('Password must be at least 10 characters');
    if (!/[A-Z]/.test(value)) throw new Error('Password must contain at least one uppercase letter');
    if (!/[a-z]/.test(value)) throw new Error('Password must contain at least one lowercase letter');
    if (!/[0-9]/.test(value)) throw new Error('Password must contain at least one digit');
    if (!/[^A-Za-z0-9]/.test(value)) throw new Error('Password must contain at least one symbol');
    return true;
  }),
  body('gender').isIn(['male', 'female', 'other']),
  body('dob').isISO8601().toDate(),
  body('religion').trim().isLength({ min: 1 }),
  body('caste').trim().isLength({ min: 1 }),
  body('state').trim().isLength({ min: 1 }),
  body('district').trim().isLength({ min: 1 }),
], asyncHandler(async (req: AuthenticatedRequest, res: express.Response) => {
  const err = formatValidationError(req, res);
  if (err) return;

  const { email, mobile, firstName, lastName, password, gender, dob, religion, caste, state, district, village } = req.body;

  const age = new Date().getFullYear() - new Date(dob).getFullYear();
  if (age < 18) {
    return res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Age must be at least 18' } });
  }

  const existing = await prisma.user.findFirst({ where: { OR: [{ email }, { mobile }] } });
  if (existing) {
    const field = existing.email === email ? 'Email' : 'Mobile number';
    return res.status(409).json({ success: false, error: { code: 'CONFLICT', message: `${field} already registered` } });
  }

  const hashedPassword = await bcrypt.hash(password, config.bcryptRounds);
  const user = await prisma.user.create({
    data: { email, mobile, password: hashedPassword, firstName, lastName, gender, dob }
  });

  await prisma.userProfile.create({
    data: { userId: user.id, religion, caste, state, district, village }
  });

  await prisma.userPreference.create({ data: { userId: user.id } });

  const mobileOtp = generateOtp();
  await prisma.verification.create({
    data: { userId: user.id, type: 'mobile', method: 'otp', otp: mobileOtp, otpExpiresAt: getOtpExpiry(config.otpExpiry) }
  });

  const emailToken = jwt.sign({ sub: user.id, type: 'email_verify' }, config.jwtSecret as jwt.Secret, { expiresIn: '24h' as jwt.SignOptions['expiresIn'] });
  await prisma.verification.create({
    data: { userId: user.id, type: 'email', method: 'link', otp: emailToken, otpExpiresAt: getOtpExpiry(24 * 60 * 60) }
  });

  const accessToken = jwt.sign({ sub: user.id, type: 'access' }, config.jwtSecret as jwt.Secret, { expiresIn: config.jwtAccessExpiry as jwt.SignOptions['expiresIn'] });
  const refreshToken = jwt.sign({ sub: user.id, type: 'refresh' }, config.jwtRefreshSecret as jwt.Secret, { expiresIn: config.jwtRefreshExpiry as jwt.SignOptions['expiresIn'] });

  try {
    await sendSms(`+91${user.mobile}`, `Your OTP is ${mobileOtp}. Valid for ${config.otpExpiry / 60} minutes.`);
  } catch (e) {
    console.error('SMS send failed:', e);
  }

  const verifyLink = `${config.frontendUrl}/verify-email?token=${encodeURIComponent(emailToken)}`;
  try {
    await sendEmail(user.email, 'Verify your email', `Click <a href="${verifyLink}">here</a> to verify your email.`);
  } catch (e) {
    console.error('Email send failed:', e);
  }

  return res.status(201).json({
    success: true,
    data: { user: { id: user.id, email, firstName, lastName, mobile, needsMobileVerification: true, needsEmailVerification: true }, tokens: { accessToken, refreshToken, expiresIn: config.jwtAccessExpiry } }
  });
}));

router.post('/login', authLimiter, [
  body('email').isEmail().normalizeEmail(),
  body('password').notEmpty(),
], asyncHandler(async (req: AuthenticatedRequest, res: express.Response) => {
  const err = formatValidationError(req, res);
  if (err) return;

  const { email, password } = req.body;
  const user = await prisma.user.findUnique({ where: { email } });

  if (!user) {
    await prisma.failedLogin.create({ data: { email, ipAddress: req.ip || '', userAgent: req.get('user-agent') || '' } });
    return res.status(401).json({ success: false, error: { code: 'UNAUTHORIZED', message: 'Invalid credentials' } });
  }

  if (user.lockedUntil && user.lockedUntil > new Date()) {
    return res.status(423).json({ success: false, error: { code: 'LOCKED', message: 'Account locked. Try again later.' } });
  }

  if (!user.isActive) {
    return res.status(403).json({ success: false, error: { code: 'FORBIDDEN', message: 'Account is inactive' } });
  }

  const passwordValid = await bcrypt.compare(password, user.password);
  if (!passwordValid) {
    const newAttempts = (user.failedLoginAttempts || 0) + 1;
    const lockUntil = newAttempts >= 5 ? new Date(Date.now() + 15 * 60 * 1000) : null;
    await prisma.user.update({
      where: { id: user.id },
      data: { failedLoginAttempts: newAttempts, lockedUntil: lockUntil }
    });
    await prisma.failedLogin.create({ data: { email, ipAddress: req.ip || '', userAgent: req.get('user-agent') || '' } });

    if (lockUntil) {
      return res.status(423).json({ success: false, error: { code: 'LOCKED', message: 'Account locked. Try again later.' } });
    }
    return res.status(401).json({ success: false, error: { code: 'UNAUTHORIZED', message: 'Invalid credentials' } });
  }

  await prisma.user.update({
    where: { id: user.id },
    data: { failedLoginAttempts: 0, lockedUntil: null, lastLogin: new Date() }
  });

  if (user.mfaEnabled) {
    const mfaToken = jwt.sign({ sub: user.id, type: 'mfa_pending' }, config.jwtSecret as jwt.Secret, { expiresIn: '5m' as jwt.SignOptions['expiresIn'] });
    return res.json({ success: true, data: { requiresMfa: true, mfaToken } });
  }

  const accessToken = jwt.sign({ sub: user.id, type: 'access' }, config.jwtSecret as jwt.Secret, { expiresIn: config.jwtAccessExpiry as jwt.SignOptions['expiresIn'] });
  const refreshToken = jwt.sign({ sub: user.id, type: 'refresh' }, config.jwtRefreshSecret as jwt.Secret, { expiresIn: config.jwtRefreshExpiry as jwt.SignOptions['expiresIn'] });

  await prisma.session.create({
    data: { userId: user.id, refreshToken, userAgent: req.get('user-agent') || '', ipAddress: req.ip || '', expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) }
  });

  return res.json({
    success: true,
    data: { user: { id: user.id, email, firstName: user.firstName, lastName: user.lastName, mobile: user.mobile }, tokens: { accessToken, refreshToken, expiresIn: config.jwtAccessExpiry } }
  });
}));

router.post('/login-otp', authLimiter, [
  body('mobile').isMobilePhone('en-IN'),
], asyncHandler(async (req: AuthenticatedRequest, res: express.Response) => {
  const err = formatValidationError(req, res);
  if (err) return;

  const { mobile } = req.body;
  const user = await prisma.user.findUnique({ where: { mobile } });

  if (!user) {
    await prisma.failedLogin.create({ data: { email: '', ipAddress: req.ip || '', userAgent: req.get('user-agent') || '' } });
    return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Mobile not registered' } });
  }

  if (!user.isActive) {
    return res.status(403).json({ success: false, error: { code: 'FORBIDDEN', message: 'Account is inactive' } });
  }

  const otp = generateOtp();
  const existingVerification = await prisma.verification.findFirst({ where: { userId: user.id, type: 'mobile' } });
  if (existingVerification) {
    await prisma.verification.update({ where: { id: existingVerification.id }, data: { otp, otpExpiresAt: getOtpExpiry(config.otpExpiry), status: 'pending' } });
  } else {
    await prisma.verification.create({ data: { userId: user.id, type: 'mobile', method: 'otp', otp, otpExpiresAt: getOtpExpiry(config.otpExpiry) } });
  }

  try {
    await sendSms(`+91${user.mobile}`, `Your OTP is ${otp}. Valid for ${config.otpExpiry / 60} minutes.`);
  } catch (e) {
    console.error('SMS send failed:', e);
  }

  return res.json({ success: true, data: { message: 'OTP sent to your mobile number', userId: user.id } });
}));

router.post('/verify-otp', authLimiter, [
  body('userId').notEmpty(),
  body('otp').notEmpty(),
], asyncHandler(async (req: AuthenticatedRequest, res: express.Response) => {
  const err = formatValidationError(req, res);
  if (err) return;

  const { userId, otp } = req.body;
  const user = await prisma.user.findUnique({ where: { id: userId } });

  if (!user || !user.isActive) {
    return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'User not found or inactive' } });
  }

  const verification = await prisma.verification.findFirst({ where: { userId, type: 'mobile' } });
  if (!verification || verification.otp !== otp || (verification.otpExpiresAt && verification.otpExpiresAt < new Date())) {
    return res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Invalid or expired OTP' } });
  }

  await prisma.verification.update({
    where: { id: verification.id },
    data: { status: 'verified', verifiedAt: new Date(), otp: null }
  });

  const accessToken = jwt.sign({ sub: user.id, type: 'access' }, config.jwtSecret as jwt.Secret, { expiresIn: config.jwtAccessExpiry as jwt.SignOptions['expiresIn'] });
  const refreshToken = jwt.sign({ sub: user.id, type: 'refresh' }, config.jwtRefreshSecret as jwt.Secret, { expiresIn: config.jwtRefreshExpiry as jwt.SignOptions['expiresIn'] });

  await prisma.session.create({
    data: { userId: user.id, refreshToken, userAgent: req.get('user-agent') || '', ipAddress: req.ip || '', expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) }
  });

  return res.json({
    success: true,
    data: { user: { id: user.id, email: user.email, firstName: user.firstName, lastName: user.lastName, mobile: user.mobile }, tokens: { accessToken, refreshToken, expiresIn: config.jwtAccessExpiry } }
  });
}));

router.post('/refresh', asyncHandler(async (req: AuthenticatedRequest, res: express.Response) => {
  const { refreshToken } = req.body;
  if (!refreshToken) return res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'refreshToken is required' } });

  const payload = jwt.verify(refreshToken, config.jwtRefreshSecret) as any;
  const session = await prisma.session.findFirst({ where: { refreshToken, userId: payload.sub, revoked: false } });
  if (!session || session.expiresAt < new Date()) {
    return res.status(401).json({ success: false, error: { code: 'UNAUTHORIZED', message: 'Invalid refresh token' } });
  }

  await prisma.session.update({ where: { id: session.id }, data: { lastUsedAt: new Date() } });
  const accessToken = jwt.sign({ sub: session.userId, type: 'access' }, config.jwtSecret as jwt.Secret, { expiresIn: config.jwtAccessExpiry as jwt.SignOptions['expiresIn'] });

  return res.json({ success: true, data: { tokens: { accessToken, expiresIn: config.jwtAccessExpiry } } });
}));

router.post('/logout', authenticate, asyncHandler(async (req: AuthenticatedRequest, res: express.Response) => {
  const { refreshToken } = req.body;
  if (refreshToken) {
    await prisma.session.updateMany({ where: { refreshToken, userId: req.user!.id }, data: { revoked: true } });
  }
  return res.json({ success: true, data: { message: 'Logged out successfully' } });
}));

router.post('/verify-email', authenticate, asyncHandler(async (req: AuthenticatedRequest, res: express.Response) => {
  const { token } = req.body;
  if (!token) return res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'token is required' } });

  const verification = await prisma.verification.findFirst({ where: { userId: req.user!.id, type: 'email' } });
  if (!verification || verification.otp !== token) {
    return res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Invalid OTP' } });
  }

  await prisma.verification.update({
    where: { id: verification.id },
    data: { status: 'verified', verifiedAt: new Date(), otp: null }
  });
  await prisma.user.update({ where: { id: req.user!.id }, data: { isVerified: true } });

  return res.json({ success: true, data: { message: 'Email verified successfully' } });
}));

router.post('/verify-mobile', authenticate, asyncHandler(async (req: AuthenticatedRequest, res: express.Response) => {
  const { token } = req.body;
  if (!token) return res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'token is required' } });

  const verification = await prisma.verification.findFirst({ where: { userId: req.user!.id, type: 'mobile' } });
  if (!verification || verification.otp !== token) {
    return res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Invalid OTP' } });
  }

  await prisma.verification.update({
    where: { id: verification.id },
    data: { status: 'verified', verifiedAt: new Date(), otp: null }
  });

  return res.json({ success: true, data: { message: 'Mobile verified successfully' } });
}));

router.post('/forgot-password', authLimiter, [body('email').isEmail().normalizeEmail()], asyncHandler(async (req: AuthenticatedRequest, res: express.Response) => {
  const err = formatValidationError(req, res);
  if (err) return;

  const { email } = req.body;
  const user = await prisma.user.findUnique({ where: { email } });
  if (user) {
    const token = jwt.sign({ sub: user.id, type: 'reset' }, config.jwtSecret as jwt.Secret, { expiresIn: '15m' as jwt.SignOptions['expiresIn'] });
    await prisma.passwordReset.create({ data: { userId: user.id, token, expiresAt: new Date(Date.now() + 15 * 60 * 1000) } });

    const resetLink = `${config.frontendUrl}/reset-password?token=${encodeURIComponent(token)}`;
    try {
      await sendEmail(user.email, 'Reset your password', `Click <a href="${resetLink}">here</a> to reset your password.`);
    } catch (e) {
      console.error('Password reset email failed:', e);
    }
  }
  return res.json({ success: true, data: { message: 'If an account exists, a reset link has been sent' } });
}));

router.post('/reset-password', authLimiter, [body('token').notEmpty(), body('password').custom((value) => {
    if (value.length < 10) throw new Error('Password must be at least 10 characters');
    if (!/[A-Z]/.test(value)) throw new Error('Password must contain at least one uppercase letter');
    if (!/[a-z]/.test(value)) throw new Error('Password must contain at least one lowercase letter');
    if (!/[0-9]/.test(value)) throw new Error('Password must contain at least one digit');
    if (!/[^A-Za-z0-9]/.test(value)) throw new Error('Password must contain at least one symbol');
    return true;
  })], asyncHandler(async (req: AuthenticatedRequest, res: express.Response) => {
   const err = formatValidationError(req, res);
   if (err) return;

  const { token, password } = req.body;
  const reset = await prisma.passwordReset.findFirst({ where: { token, used: false } });
  if (!reset || reset.expiresAt < new Date()) {
    return res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Invalid or expired token' } });
  }

  const hashed = await bcrypt.hash(password, config.bcryptRounds);
  await prisma.user.update({ where: { id: reset.userId }, data: { password: hashed } });
  await prisma.passwordReset.update({ where: { id: reset.id }, data: { used: true } });
  await prisma.session.updateMany({ where: { userId: reset.userId }, data: { revoked: true } });

  return res.json({ success: true, data: { message: 'Password reset successfully' } });
}));

router.post('/mfa/enable', authenticate, asyncHandler(async (req: AuthenticatedRequest, res: express.Response) => {
  const user = await prisma.user.findUnique({ where: { id: req.user!.id } });
  if (!user) return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'User not found' } });

  if (user.mfaEnabled) {
    return res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'MFA is already enabled' } });
  }

  const secret = Math.random().toString(36).substring(2, 15);
  const otp = generateOtp();

  await prisma.verification.create({
    data: { userId: user.id, type: 'mfa_setup', method: 'otp', otp, otpExpiresAt: getOtpExpiry(config.otpExpiry) }
  });

  await prisma.user.update({ where: { id: user.id }, data: { mfaSecret: secret } });

  try {
    await sendEmail(user.email, 'Enable MFA', `Your MFA setup code is ${otp}. Valid for ${config.otpExpiry / 60} minutes.`);
  } catch (e) {
    console.error('MFA email failed:', e);
  }

  return res.json({ success: true, data: { message: 'MFA setup code sent to your email', secret } });
}));

router.post('/mfa/verify', authenticate, asyncHandler(async (req: AuthenticatedRequest, res: express.Response) => {
  const { otp } = req.body;
  if (!otp) return res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'otp is required' } });

  const user = await prisma.user.findUnique({ where: { id: req.user!.id } });
  if (!user || !user.mfaSecret) {
    return res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'MFA setup not initiated' } });
  }

  const verification = await prisma.verification.findFirst({ where: { userId: req.user!.id, type: 'mfa_setup' } });
  if (!verification || verification.otp !== otp || (verification.otpExpiresAt && verification.otpExpiresAt < new Date())) {
    return res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Invalid or expired OTP' } });
  }

  await prisma.user.update({ where: { id: req.user!.id }, data: { mfaEnabled: true } });
  await prisma.verification.update({
    where: { id: verification.id },
    data: { status: 'verified', verifiedAt: new Date(), otp: null }
  });

  return res.json({ success: true, data: { message: 'MFA enabled successfully' } });
}));

router.post('/mfa/disable', authenticate, asyncHandler(async (req: AuthenticatedRequest, res: express.Response) => {
  await prisma.user.update({ where: { id: req.user!.id }, data: { mfaEnabled: false, mfaSecret: null } });
  return res.json({ success: true, data: { message: 'MFA disabled successfully' } });
}));

router.post('/mfa/confirm', asyncHandler(async (req: AuthenticatedRequest, res: express.Response) => {
  const { mfaToken, otp } = req.body;
  if (!mfaToken || !otp) {
    return res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'mfaToken and otp are required' } });
  }

  let payload: any;
  try {
    payload = jwt.verify(mfaToken, config.jwtSecret) as any;
  } catch (err) {
    return res.status(401).json({ success: false, error: { code: 'UNAUTHORIZED', message: 'Invalid or expired MFA token' } });
  }

  if (payload.type !== 'mfa_pending') {
    return res.status(401).json({ success: false, error: { code: 'UNAUTHORIZED', message: 'Invalid MFA token type' } });
  }

  const user = await prisma.user.findUnique({ where: { id: payload.sub } });
  if (!user || !user.mfaEnabled) {
    return res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'MFA not enabled for this user' } });
  }

  const verification = await prisma.verification.findFirst({ where: { userId: user.id, type: 'mfa_setup' } });
  if (!verification || verification.otp !== otp || (verification.otpExpiresAt && verification.otpExpiresAt < new Date())) {
    return res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Invalid or expired OTP' } });
  }

  await prisma.verification.update({
    where: { id: verification.id },
    data: { status: 'verified', verifiedAt: new Date(), otp: null }
  });

  const accessToken = jwt.sign({ sub: user.id, type: 'access' }, config.jwtSecret as jwt.Secret, { expiresIn: config.jwtAccessExpiry as jwt.SignOptions['expiresIn'] });
  const refreshToken = jwt.sign({ sub: user.id, type: 'refresh' }, config.jwtRefreshSecret as jwt.Secret, { expiresIn: config.jwtRefreshExpiry as jwt.SignOptions['expiresIn'] });

  await prisma.session.create({
    data: { userId: user.id, refreshToken, userAgent: req.get('user-agent') || '', ipAddress: req.ip || '', expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) }
  });

  return res.json({
    success: true,
    data: { user: { id: user.id, email: user.email, firstName: user.firstName, lastName: user.lastName, mobile: user.mobile }, tokens: { accessToken, refreshToken, expiresIn: config.jwtAccessExpiry } }
  });
}));

export default router;
