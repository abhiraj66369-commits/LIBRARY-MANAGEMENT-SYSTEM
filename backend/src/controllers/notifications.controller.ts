import { Response, NextFunction } from 'express';
import { prisma } from '../lib/prisma';
import { AuthRequest } from '../middleware/auth';

export async function getNotifications(
  req: AuthRequest, res: Response, next: NextFunction
): Promise<void> {
  try {
    const notifications = await prisma.notification.findMany({
      where: { OR: [{ userId: req.user!.id }, { userId: null }] },
      orderBy: { createdAt: 'desc' },
      take: 20,
    });
    res.json(notifications);
  } catch (err) { next(err); }
}

export async function markRead(
  req: AuthRequest, res: Response, next: NextFunction
): Promise<void> {
  try {
    await prisma.notification.update({
      where: { id: String(req.params.id) },
      data: { isRead: true },
    });
    res.json({ message: 'Marked as read' });
  } catch (err) { next(err); }
}

export async function markAllRead(
  req: AuthRequest, res: Response, next: NextFunction
): Promise<void> {
  try {
    await prisma.notification.updateMany({
      where: { userId: req.user!.id, isRead: false },
      data: { isRead: true },
    });
    res.json({ message: 'All marked as read' });
  } catch (err) { next(err); }
}
