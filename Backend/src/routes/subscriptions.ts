import express from 'express';
import { authenticate } from '../middleware/auth';
import { asyncHandler } from '../utils/asyncHandler';
import prisma from '../prisma';

const router = express.Router();

router.get('/plans', asyncHandler(async (_req: express.Request, res: express.Response) => {
  const plans = await prisma.subscriptionPlan.findMany({ where: { active: true }, orderBy: { displayOrder: 'asc' } });
  return res.json({ success: true, data: plans });
}));

router.get('/me', authenticate, asyncHandler(async (req: any, res: express.Response) => {
  const subscriptions = await prisma.subscription.findMany({
    where: { userId: req.user!.id },
    include: { plan: true },
    orderBy: { createdAt: 'desc' }
  });
  return res.json({ success: true, data: subscriptions });
}));

router.post('/me/cancel', authenticate, asyncHandler(async (req: any, res: express.Response) => {
  const sub = await prisma.subscription.findFirst({ where: { userId: req.user!.id } });
  if (!sub) return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'No active subscription' } });

  await prisma.subscription.update({ where: { id: sub.id }, data: { cancelledAt: new Date(), autoRenew: false } });
  return res.json({ success: true, data: { message: 'Subscription cancelled' } });
}));

export default router;
