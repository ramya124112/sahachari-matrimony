import express from 'express';
import { authenticate } from '../middleware/auth';
import { asyncHandler } from '../utils/asyncHandler';
import { chatLimiter } from '../middleware/rateLimiter';
import prisma from '../prisma';
import { AuthenticatedRequest } from '../types';
import { sendNotification } from '../services/notifications';

const router = express.Router();

async function findChatId(userId: string, receiverId: string): Promise<string> {
  const chats = await prisma.chat.findMany({
    where: { members: { some: { userId } } },
    include: { members: { where: { userId: { not: userId } }, take: 1 } }
  });
  for (const chat of chats) {
    const otherMember = chat.members[0];
    if (otherMember?.userId === receiverId) return chat.id;
  }

  const chat = await prisma.chat.create({ data: {} });
  await prisma.chatMember.createMany({ data: [{ chatId: chat.id, userId }, { chatId: chat.id, userId: receiverId }] });
  return chat.id;
}

router.get('/conversations', authenticate, asyncHandler(async (req: AuthenticatedRequest, res: express.Response) => {
  const memberships = await prisma.chatMember.findMany({
    where: { userId: req.user!.id },
    include: { chat: { include: { members: { include: { user: { select: { id: true, firstName: true, lastName: true } } } } } } }
  });

  const chats = memberships.map((m) => m.chat);
  return res.json({ success: true, data: chats });
}));

router.get('/conversations/:chatId/messages', authenticate, asyncHandler(async (req: AuthenticatedRequest, res: express.Response) => {
  const membership = await prisma.chatMember.findFirst({ where: { chatId: req.params.chatId, userId: req.user!.id } });
  if (!membership) return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Chat not found' } });

  const messages = await prisma.chatMessage.findMany({
    where: { chatId: req.params.chatId },
    include: { sender: { select: { id: true, firstName: true, lastName: true } } },
    orderBy: { createdAt: 'asc' }
  });
  return res.json({ success: true, data: messages });
}));

router.post('/messages', authenticate, chatLimiter, asyncHandler(async (req: AuthenticatedRequest, res: express.Response) => {
   const { receiverId, content } = req.body;
   if (!receiverId || !content) {
     return res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'receiverId and content required' } });
   }
   if (receiverId === req.user!.id) {
     return res.status(400).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Cannot message self' } });
   }

   const chatId = await findChatId(req.user!.id, receiverId);
   const message = await prisma.chatMessage.create({
     data: { chatId, senderId: req.user!.id, content },
     include: { sender: { select: { id: true, firstName: true, lastName: true } } }
   });

   await sendNotification(receiverId, 'new_message', 'New Message', `You have a new message from ${message.sender.firstName}.`);

   return res.status(201).json({ success: true, data: { ...message, chatId } });
 }));

router.post('/conversations/:chatId/messages', authenticate, chatLimiter, asyncHandler(async (req: AuthenticatedRequest, res: express.Response) => {
  const membership = await prisma.chatMember.findFirst({ where: { chatId: req.params.chatId, userId: req.user!.id } });
  if (!membership) return res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: 'Chat not found' } });

  const message = await prisma.chatMessage.create({
    data: { chatId: req.params.chatId, senderId: req.user!.id, content: req.body.content },
    include: { sender: { select: { id: true, firstName: true, lastName: true } } }
  });

  const recipient = await prisma.chatMember.findFirst({
    where: { chatId: req.params.chatId, userId: { not: req.user!.id } },
    include: { user: { select: { firstName: true } } }
  });

  if (recipient) {
    await sendNotification(recipient.userId, 'new_message', 'New Message', `You have a new message from ${message.sender.firstName}.`);
  }

  return res.status(201).json({ success: true, data: message });
}));

router.put('/messages/:id/read', authenticate, asyncHandler(async (req: AuthenticatedRequest, res: express.Response) => {
  const message = await prisma.chatMessage.update({
    where: { id: req.params.id },
    data: { read: true, readAt: new Date() },
    include: { sender: { select: { id: true, firstName: true, lastName: true } } }
  });
  return res.json({ success: true, data: message });
}));

export default router;
