import express from 'express';
import { authenticate } from '../middleware/auth';
import { asyncHandler } from '../utils/asyncHandler';
import prisma from '../prisma';
import { AuthenticatedRequest } from '../types';

const router = express.Router();

router.get('/me', authenticate, asyncHandler(async (req: AuthenticatedRequest, res: express.Response) => {
  const reports = await prisma.report.findMany({
    where: { reporterId: req.user!.id },
    include: { reported: { select: { id: true, firstName: true, lastName: true } } },
    orderBy: { createdAt: 'desc' }
  });
  return res.json({ success: true, data: reports });
}));

router.post('/', authenticate, asyncHandler(async (req: AuthenticatedRequest, res: express.Response) => {
  const report = await prisma.report.create({
    data: { reporterId: req.user!.id, reportedId: req.body.reportedId, category: req.body.category, description: req.body.description }
  });
  return res.status(201).json({ success: true, data: report });
}));

router.get('/', authenticate, asyncHandler(async (req: AuthenticatedRequest, res: express.Response) => {
  const status = req.query.status as string || 'pending';
  const reports = await prisma.report.findMany({
    where: { status },
    include: { reporter: { select: { id: true, firstName: true, lastName: true } }, reported: { select: { id: true, firstName: true, lastName: true } } },
    orderBy: { createdAt: 'desc' }
  });
  return res.json({ success: true, data: reports });
}));

router.put('/:id/resolve', authenticate, asyncHandler(async (req: AuthenticatedRequest, res: express.Response) => {
  const { resolution, status } = req.body;
  const report = await prisma.report.update({
    where: { id: req.params.id },
    data: { status: status || 'resolved', resolution, resolvedBy: req.user!.id }
  });
  return res.json({ success: true, data: report });
}));

export default router;
