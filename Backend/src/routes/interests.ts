import express from 'express';
import { authenticate } from '../middleware/auth';
import { asyncHandler } from '../utils/asyncHandler';
import prisma from '../prisma';
import { sendNotification } from '../services/notifications';

const router = express.Router();

async function ensureChatExists(senderId: string, receiverId: string): Promise<string> {
  const chats = await prisma.chat.findMany({
    where: { members: { some: { userId: senderId } } },
    include: { members: { where: { userId: { not: senderId } }, take: 1 } }
  });
  for (const chat of chats) {
    const otherMember = chat.members[0];
    if (otherMember?.userId === receiverId) return chat.id;
  }

  const chat = await prisma.chat.create({ data: {} });
  await prisma.chatMember.createMany({ data: [{ chatId: chat.id, userId: senderId }, { chatId: chat.id, userId: receiverId }] });
  return chat.id;
}

router.post('/', authenticate, asyncHandler(async (req: any, res: express.Response) => {
  const { receiverId, message } = req.body;
  if (receiverId === req.user!.id) {
    return res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Cannot send interest to self' } });
  }

  const existing = await prisma.interest.findFirst({
    where: { AND: [{ senderId: req.user!.id }, { receiverId }] }
  });
  if (existing) {
    return res.status(409).json({ success: false, error: { code: 'CONFLICT', message: 'Interest already sent' } });
  }

  const interest = await prisma.interest.create({
    data: { senderId: req.user!.id, receiverId, message },
    include: { sender: { select: { id: true, firstName: true, lastName: true } }, receiver: { select: { id: true, firstName: true, lastName: true } } }
  });
  return res.status(201).json({ success: true, data: interest });
}));

router.put('/:id/accept', authenticate, asyncHandler(async (req: any, res: express.Response) => {
  const interest = await prisma.interest.findFirst({
    where: { AND: [{ id: req.params.id }, { receiverId: req.user!.id }] }
  });
  if (!interest) {
    return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Interest not found' } });
  }

  await prisma.interest.update({
    where: { id: interest.id },
    data: { status: 'accepted', respondedAt: new Date() }
  });

  await ensureChatExists(interest.senderId, interest.receiverId);

  await sendNotification(interest.senderId, 'interest_accepted', 'Interest Accepted', 'Your interest was accepted. You can now start chatting!');

  return res.json({ success: true, data: { message: 'Interest accepted' } });
}));

router.put('/:id/reject', authenticate, asyncHandler(async (req: any, res: express.Response) => {
  const interest = await prisma.interest.findFirst({
    where: { AND: [{ id: req.params.id }, { receiverId: req.user!.id }] }
  });
  if (!interest) {
    return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Interest not found' } });
  }

  await prisma.interest.update({
    where: { id: interest.id },
    data: { status: 'rejected', respondedAt: new Date() }
  });
  return res.json({ success: true, data: { message: 'Interest rejected' } });
}));

router.delete('/:id', authenticate, asyncHandler(async (req: any, res: express.Response) => {
  const interest = await prisma.interest.findFirst({
    where: { AND: [{ id: req.params.id }, { senderId: req.user!.id }] }
  });
  if (!interest) {
    return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Interest not found' } });
  }

  await prisma.interest.delete({ where: { id: interest.id } });
  return res.json({ success: true, data: { message: 'Interest withdrawn' } });
}));

router.get('/', authenticate, asyncHandler(async (req: any, res: express.Response) => {
  const received = await prisma.interest.findMany({
    where: { receiverId: req.user!.id },
    include: { sender: { select: { id: true, firstName: true, lastName: true } } }
  });
  const sent = await prisma.interest.findMany({
    where: { senderId: req.user!.id },
    include: { receiver: { select: { id: true, firstName: true, lastName: true } } }
  });
  return res.json({ success: true, data: { received, sent } });
}));

export default router;
