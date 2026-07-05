import express from 'express';
import { authenticate } from '../middleware/auth';
import { asyncHandler } from '../utils/asyncHandler';
import { ApiResponse, AuthenticatedRequest } from '../types';
import prisma from '../prisma';

const router = express.Router();

router.get('/me', authenticate, asyncHandler(async (req: AuthenticatedRequest, res: express.Response) => {
  const user = await prisma.user.findUnique({
    where: { id: req.user!.id },
    select: { id: true, email: true, mobile: true, firstName: true, lastName: true, gender: true, dob: true, isVerified: true, isPremium: true, createdAt: true }
  });
  return res.json({ success: true, data: user });
}));

router.put('/me', authenticate, asyncHandler(async (req: AuthenticatedRequest, res: express.Response) => {
  const { firstName, lastName } = req.body;
  const user = await prisma.user.update({
    where: { id: req.user!.id },
    data: { firstName, lastName },
    select: { id: true, email: true, mobile: true, firstName: true, lastName: true, gender: true, dob: true, isVerified: true, isPremium: true, createdAt: true }
  });
  return res.json({ success: true, data: user });
}));

router.post('/photos', authenticate, asyncHandler(async (req: AuthenticatedRequest, res: express.Response) => {
  const { url, isPublic } = req.body;
  const photo = await prisma.userPhoto.create({ data: { userId: req.user!.id, url, isPublic: isPublic ?? true } });
  return res.status(201).json({ success: true, data: photo });
}));

router.delete('/photos/:id', authenticate, asyncHandler(async (req: AuthenticatedRequest, res: express.Response) => {
  await prisma.userPhoto.deleteMany({ where: { id: req.params.id, userId: req.user!.id } });
  return res.json({ success: true, data: { message: 'Photo deleted' } });
}));

router.post('/kyc', authenticate, asyncHandler(async (req: AuthenticatedRequest, res: express.Response) => {
  const { documentType, documentUrl } = req.body;
  const kyc = await prisma.kycRequest.create({
    data: { userId: req.user!.id, documentType, documentUrl }
  });
  return res.status(201).json({ success: true, data: kyc });
}));

router.get('/export', authenticate, asyncHandler(async (req: AuthenticatedRequest, res: express.Response) => {
  const user = await prisma.user.findUnique({
    where: { id: req.user!.id },
    include: {
      profile: true,
      preferences: true,
      partnerPrefs: true,
      photos: true,
      subscriptions: { include: { plan: true } },
      verifications: true,
    }
  });

  if (!user) {
    return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'User not found' } });
  }

  const exportData = {
    user: {
      id: user.id,
      email: user.email,
      mobile: user.mobile,
      firstName: user.firstName,
      lastName: user.lastName,
      gender: user.gender,
      dob: user.dob,
      isVerified: user.isVerified,
      createdAt: user.createdAt,
    },
    profile: user.profile,
    preferences: user.preferences,
    partnerPrefs: user.partnerPrefs,
    photos: user.photos,
    subscriptions: user.subscriptions,
    verifications: user.verifications,
  };

  await prisma.consentRecord.create({
    data: { userId: req.user!.id, purpose: 'data_export', granted: true, method: 'explicit' }
  });

  return res.json({ success: true, data: exportData });
}));

router.delete('/me', authenticate, asyncHandler(async (req: AuthenticatedRequest, res: express.Response) => {
  await prisma.consentRecord.create({
    data: { userId: req.user!.id, purpose: 'account_deletion', granted: true, method: 'explicit' }
  });

  await prisma.user.update({
    where: { id: req.user!.id },
    data: { isActive: false, email: `deleted_${req.user!.id}@deleted.local`, mobile: `0000000000` }
  });

  await prisma.session.updateMany({ where: { userId: req.user!.id }, data: { revoked: true } });

  return res.json({ success: true, data: { message: 'Account deactivated successfully' } });
}));

export default router;
