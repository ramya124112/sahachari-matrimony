import jwt from 'jsonwebtoken';
import { config } from '../config';

export const generateAccessToken = (userId: string) => {
  return jwt.sign({ sub: userId, type: 'access' }, config.jwtSecret as jwt.Secret, {
    expiresIn: config.jwtAccessExpiry as jwt.SignOptions['expiresIn'],
  });
};

export const generateRefreshToken = (userId: string) => {
  return jwt.sign({ sub: userId, type: 'refresh' }, config.jwtRefreshSecret as jwt.Secret, {
    expiresIn: config.jwtRefreshExpiry as jwt.SignOptions['expiresIn'],
  });
};

export const generateResetToken = (userId: string) => {
  return jwt.sign({ sub: userId, type: 'reset' }, config.jwtSecret as jwt.Secret, {
    expiresIn: '15m' as jwt.SignOptions['expiresIn'],
  });
};

export { verifyAccessToken, verifyRefreshToken } from '../middleware/auth';
