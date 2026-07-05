import express from 'express';
import { authenticate, authenticateOptional } from '../middleware/auth';
import { asyncHandler } from '../utils/asyncHandler';
import { searchLimiter } from '../middleware/rateLimiter';
import prisma from '../prisma';

const router = express.Router();

router.get('/profiles', authenticateOptional, searchLimiter, asyncHandler(async (req: any, res: express.Response) => {
  const page = parseInt(req.query.page as string) || 1;
  const limit = parseInt(req.query.limit as string) || 20;
  const skip = (page - 1) * limit;

  const where: any = { status: 'active' };
  if (req.query.religion) where.religion = req.query.religion;
  if (req.query.caste) where.caste = req.query.caste;
  if (req.query.state) where.state = req.query.state;
  if (req.query.maritalStatus) where.maritalStatus = req.query.maritalStatus;
  if (req.query.gender) where.user = { gender: req.query.gender };
  if (req.query.ageMin || req.query.ageMax) {
    const now = new Date();
    where.dob = {};
    if (req.query.ageMin) {
      where.dob.lte = new Date(now.getFullYear() - parseInt(req.query.ageMin as string), now.getMonth(), now.getDate());
    }
    if (req.query.ageMax) {
      where.dob.gte = new Date(now.getFullYear() - parseInt(req.query.ageMax as string), now.getMonth(), now.getDate());
    }
  }
  if (req.query.education) where.education = req.query.education;
  if (req.query.occupation) where.occupation = req.query.occupation;
  if (req.query.annualIncome) where.annualIncome = { gte: parseInt(req.query.annualIncome as string) };
  if (req.query.heightMin) where.heightCm = { gte: parseInt(req.query.heightMin as string) };
  if (req.query.heightMax) where.heightCm = { ...where.heightCm, lte: parseInt(req.query.heightMax as string) };
  if (req.query.motherTongue) where.motherTongue = req.query.motherTongue;
  if (req.query.secondaryLocation) where.secondaryLocation = { contains: req.query.secondaryLocation as string };
  if (req.query.lifestyle) where.lifestyle = { contains: req.query.lifestyle as string };

  const [profiles, total] = await Promise.all([
    prisma.userProfile.findMany({ where, include: { user: { select: { id: true, firstName: true, lastName: true, gender: true } } }, skip, take: limit }),
    prisma.userProfile.count({ where })
  ]);

  return res.json({ success: true, data: profiles, meta: { page, limit, total } });
}));

export default router;
