import express from 'express';
import { authenticate, authenticateOptional } from '../middleware/auth';
import { asyncHandler } from '../utils/asyncHandler';
import { ApiResponse, AuthenticatedRequest } from '../types';
import prisma from '../prisma';

const router = express.Router();

router.get('/me', authenticate, asyncHandler(async (req: AuthenticatedRequest, res: express.Response) => {
  const profile = await prisma.userProfile.findUnique({ where: { userId: req.user!.id } });
  if (!profile) return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Profile not found' } });
  return res.json({ success: true, data: profile });
}));

router.get('/:id', authenticateOptional, asyncHandler(async (req: AuthenticatedRequest, res: express.Response) => {
  const profile = await prisma.userProfile.findUnique({
    where: { id: req.params.id },
    include: {
      user: { select: { id: true, firstName: true, lastName: true, gender: true, isVerified: true } }
    }
  });
  if (!profile) return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Profile not found' } });
  return res.json({ success: true, data: profile });
}));

router.put('/me', authenticate, asyncHandler(async (req: AuthenticatedRequest, res: express.Response) => {
  const update = req.body;
  const profile = await prisma.userProfile.upsert({
    where: { userId: req.user!.id },
    create: { userId: req.user!.id, religion: update.religion || '', caste: update.caste || '', state: update.state || '', district: update.district || '', ...update },
    update,
  });
  return res.json({ success: true, data: profile });
}));

router.put('/me/visibility', authenticate, asyncHandler(async (req: AuthenticatedRequest, res: express.Response) => {
  const { visibility } = req.body;
  const profile = await prisma.userProfile.update({ where: { userId: req.user!.id }, data: { visibility } });
  return res.json({ success: true, data: profile });
}));

router.put('/me/status', authenticate, asyncHandler(async (req: AuthenticatedRequest, res: express.Response) => {
  const { status } = req.body;
  const profile = await prisma.userProfile.update({ where: { userId: req.user!.id }, data: { status } });
  return res.json({ success: true, data: profile });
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

router.get('/me/preferences', authenticate, asyncHandler(async (req: AuthenticatedRequest, res: express.Response) => {
  const prefs = await prisma.partnerPreference.findUnique({ where: { userId: req.user!.id } });
  return res.json({ success: true, data: prefs });
}));

router.put('/me/preferences', authenticate, asyncHandler(async (req: AuthenticatedRequest, res: express.Response) => {
  const prefs = await prisma.partnerPreference.upsert({
    where: { userId: req.user!.id },
    create: { userId: req.user!.id, ...req.body },
    update: req.body,
  });
  return res.json({ success: true, data: prefs });
}));

export default router;
