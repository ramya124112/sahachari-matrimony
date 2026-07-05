import express from 'express';
import { authenticate } from '../middleware/auth';
import { requirePermission } from '../middleware/rbac';
import { asyncHandler } from '../utils/asyncHandler';
import prisma from '../prisma';
import { AuthenticatedRequest } from '../types';

const router = express.Router();

router.get('/dashboard', authenticate, requirePermission('admin.dashboard'), asyncHandler(async (req: AuthenticatedRequest, res: express.Response) => {
  const [
    totalUsers,
    activeUsers,
    verifiedUsers,
    pendingReports,
    pendingKyc
  ] = await Promise.all([
    prisma.user.count(),
    prisma.user.count({ where: { isActive: true } }),
    prisma.user.count({ where: { isVerified: true } }),
    prisma.report.count({ where: { status: 'pending' } }),
    prisma.kycRequest.count({ where: { status: 'pending' } })
  ]);

  return res.json({ success: true, data: { totalUsers, activeUsers, verifiedUsers, pendingReports, pendingKyc } });
}));

router.get('/users', authenticate, requirePermission('admin.users.read'), asyncHandler(async (req: AuthenticatedRequest, res: express.Response) => {
  const page = parseInt(req.query.page as string) || 1;
  const limit = parseInt(req.query.limit as string) || 20;
  const skip = (page - 1) * limit;

  const where: any = {};
  if (req.query.status) where.isActive = req.query.status === 'active';

  const [users, total] = await Promise.all([
    prisma.user.findMany({ where, skip, take: limit, select: { id: true, email: true, firstName: true, lastName: true, isActive: true, isVerified: true, createdAt: true } }),
    prisma.user.count({ where })
  ]);

  return res.json({ success: true, data: users, meta: { page, limit, total } });
}));

router.put('/users/:id/status', authenticate, requirePermission('admin.users.update'), asyncHandler(async (req: AuthenticatedRequest, res: express.Response) => {
  const { isActive } = req.body;
  const user = await prisma.user.update({ where: { id: req.params.id }, data: { isActive } });
  return res.json({ success: true, data: { id: user.id, isActive: user.isActive } });
}));

router.post('/users/:id/verify-profile', authenticate, requirePermission('admin.profiles.verify'), asyncHandler(async (req: AuthenticatedRequest, res: express.Response) => {
  await prisma.userProfile.updateMany({ where: { userId: req.params.id }, data: { verifiedAt: new Date() } });
  await prisma.user.update({ where: { id: req.params.id }, data: { isVerified: true } });
  return res.json({ success: true, data: { message: 'Profile verified' } });
}));

router.get('/reports', authenticate, requirePermission('admin.reports.read'), asyncHandler(async (req: AuthenticatedRequest, res: express.Response) => {
  const reports = await prisma.report.findMany({
    where: { status: (req.query.status as string) || 'pending' },
    include: { reporter: { select: { id: true, firstName: true, lastName: true } }, reported: { select: { id: true, firstName: true, lastName: true } } },
    orderBy: { createdAt: 'desc' }
  });
  return res.json({ success: true, data: reports });
}));

router.put('/reports/:id/resolve', authenticate, requirePermission('admin.reports.write'), asyncHandler(async (req: AuthenticatedRequest, res: express.Response) => {
  const { resolution, status } = req.body;
  const report = await prisma.report.update({
    where: { id: req.params.id },
    data: { status: status || 'resolved', resolution, resolvedBy: req.user!.id }
  });
  return res.json({ success: true, data: report });
}));

router.get('/kyc-requests', authenticate, requirePermission('admin.kyc.read'), asyncHandler(async (req: AuthenticatedRequest, res: express.Response) => {
  const requests = await prisma.kycRequest.findMany({
    where: { status: 'pending' },
    include: { user: { select: { id: true, firstName: true, lastName: true, email: true } } },
    orderBy: { createdAt: 'asc' }
  });
  return res.json({ success: true, data: requests });
}));

router.put('/kyc-requests/:id/approve', authenticate, requirePermission('admin.kyc.write'), asyncHandler(async (req: AuthenticatedRequest, res: express.Response) => {
  const { approved } = req.body;
  const kyc = await prisma.kycRequest.update({
    where: { id: req.params.id },
    data: { status: approved ? 'approved' : 'rejected', reviewedBy: req.user!.id, reviewedAt: new Date(), reviewNotes: req.body.notes }
  });
  return res.json({ success: true, data: kyc });
}));

router.get('/revenue', authenticate, requirePermission('admin.revenue.read'), asyncHandler(async (req: AuthenticatedRequest, res: express.Response) => {
  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 1);

  const monthlyRevenue = await prisma.payment.aggregate({
    where: { status: 'successful', createdAt: { gte: monthStart, lt: monthEnd } },
    _sum: { amount: true }
  });

  const yearlyRevenue = await prisma.payment.aggregate({
    where: { status: 'successful', createdAt: { gte: new Date(now.getFullYear(), 0, 1) } },
    _sum: { amount: true }
  });

  return res.json({ success: true, data: { monthlyRevenue: monthlyRevenue._sum.amount || 0, yearlyRevenue: yearlyRevenue._sum.amount || 0 } });
}));

router.delete('/chat/retention', authenticate, requirePermission('admin.users.write'), asyncHandler(async (req: AuthenticatedRequest, res: express.Response) => {
  const olderThanDays = parseInt(req.query.olderThanDays as string) || 365;
  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - olderThanDays);

  const result = await prisma.chatMessage.deleteMany({
    where: { createdAt: { lt: cutoff } }
  });

  return res.json({ success: true, data: { deleted: result.count } });
}));

export default router;
