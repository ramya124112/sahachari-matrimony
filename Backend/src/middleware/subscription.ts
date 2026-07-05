import { AuthenticatedRequest } from '../types';
import { Request, Response, NextFunction } from 'express';
import prisma from '../prisma';

export const requirePremium = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  if (!req.user) {
    return res.status(401).json({ success: false, error: { code: 'UNAUTHORIZED', message: 'Not authenticated' } });
  }

  const hasActiveSubscription = await prisma.subscription.findFirst({
    where: {
      userId: req.user.id,
      expiresAt: { gt: new Date() },
      cancelledAt: null,
    },
  });

  if (!hasActiveSubscription) {
    return res.status(403).json({ success: false, error: { code: 'FORBIDDEN', message: 'Premium subscription required' } });
  }

  next();
};
