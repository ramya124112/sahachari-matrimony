import express from 'express';
import { authenticate } from '../middleware/auth';
import { asyncHandler } from '../utils/asyncHandler';
import prisma from '../prisma';
import { ApiResponse, AuthenticatedRequest } from '../types';

const router = express.Router();

router.post('/checkout', authenticate, asyncHandler(async (req: AuthenticatedRequest, res: express.Response) => {
  const { planId } = req.body;
  const plan = await prisma.subscriptionPlan.findFirst({ where: { id: planId, active: true } });
  if (!plan) return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Plan not found' } });

  const payment = await prisma.payment.create({
    data: { userId: req.user!.id, amount: plan.price, currency: plan.currency, gatewayOrderId: `ORD-${Date.now()}` }
  });

  return res.status(201).json({ success: true, data: { paymentId: payment.id, amount: payment.amount, currency: payment.currency, orderId: payment.gatewayOrderId } });
}));

router.get('/', authenticate, asyncHandler(async (req: AuthenticatedRequest, res: express.Response) => {
  const payments = await prisma.payment.findMany({ where: { userId: req.user!.id }, orderBy: { createdAt: 'desc' }, take: 50 });
  return res.json({ success: true, data: payments });
}));

export default router;
