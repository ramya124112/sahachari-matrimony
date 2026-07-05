import express from 'express';
import { authenticate } from '../middleware/auth';
import { asyncHandler } from '../utils/asyncHandler';
import prisma from '../prisma';

const router = express.Router();

router.get('/', authenticate, asyncHandler(async (req: any, res: express.Response) => {
  const blocks = await prisma.block.findMany({ where: { blockerId: req.user!.id }, include: { blocked: { select: { id: true, firstName: true, lastName: true } } } });
  return res.json({ success: true, data: blocks });
}));

router.post('/', authenticate, asyncHandler(async (req: any, res: express.Response) => {
  const { blockedId, reason } = req.body;
  if (blockedId === req.user!.id) return res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Cannot block self' } });

  const block = await prisma.block.create({ data: { blockerId: req.user!.id, blockedId, reason } });
  return res.status(201).json({ success: true, data: block });
}));

router.delete('/:id', authenticate, asyncHandler(async (req: any, res: express.Response) => {
  await prisma.block.deleteMany({ where: { id: req.params.id, blockerId: req.user!.id } });
  return res.json({ success: true, data: { message: 'Unblocked' } });
}));

export default router;
