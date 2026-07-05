import express from 'express';
import { authenticate } from '../middleware/auth';
import { asyncHandler } from '../utils/asyncHandler';
import prisma from '../prisma';

const router = express.Router();

router.get('/', authenticate, asyncHandler(async (req: any, res: express.Response) => {
  const page = parseInt(req.query.page as string) || 1;
  const limit = parseInt(req.query.limit as string) || 20;
  const skip = (page - 1) * limit;

  const [notifications, total] = await Promise.all([
    prisma.notification.findMany({ where: { userId: req.user!.id }, orderBy: { createdAt: 'desc' }, skip, take: limit }),
    prisma.notification.count({ where: { userId: req.user!.id } })
  ]);

  return res.json({ success: true, data: notifications, meta: { page, limit, total } });
}));

router.put('/:id/read', authenticate, asyncHandler(async (req: any, res: express.Response) => {
  const notification = await prisma.notification.update({
    where: { id: req.params.id, userId: req.user!.id },
    data: { read: true }
  });
  return res.json({ success: true, data: notification });
}));

router.put('/read-all', authenticate, asyncHandler(async (req: any, res: express.Response) => {
  await prisma.notification.updateMany({ where: { userId: req.user!.id, read: false }, data: { read: true } });
  return res.json({ success: true, data: { message: 'All notifications marked as read' } });
}));

export default router;
