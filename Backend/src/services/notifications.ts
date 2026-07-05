import prisma from '../prisma';
import { sendEmail } from './email';

export async function sendNotification(userId: string, type: string, title: string, body: string): Promise<void> {
  const notification = await prisma.notification.create({
    data: { userId, type, title, body }
  });

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { email: true, firstName: true }
  });

  if (!user) return;

  const template = await prisma.notificationTemplate.findUnique({ where: { type } });
  if (!template) return;

  try {
    await sendEmail(user.email, title, body);
  } catch (e) {
    console.error(`Failed to send notification email for ${type}:`, e);
  }
}
