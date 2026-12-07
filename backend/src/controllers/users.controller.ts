import { Response, NextFunction, Request } from 'express';
import { prisma } from '../lib/prisma';
import { AuthRequest } from '../middleware/auth';
import { AppError } from '../middleware/errorHandler';
import argon2 from 'argon2';

export async function getUsers(
  _req: AuthRequest, res: Response, next: NextFunction
): Promise<void> {
  try {
    const users = await prisma.user.findMany({
      select: { id: true, username: true, email: true, fullName: true, role: true, phone: true, isActive: true, lastLoginAt: true, createdAt: true },
      orderBy: { createdAt: 'desc' },
    });
    res.json(users);
  } catch (err) { next(err); }
}

export async function createUser(
  req: AuthRequest, res: Response, next: NextFunction
): Promise<void> {
  try {
    const { username, email, fullName, role, phone, password } = req.body;
    if (!password || password.length < 8) return next(new AppError(400, 'Password must be at least 8 characters'));

    const existing = await prisma.user.findFirst({ where: { OR: [{ username }, { email }] } });
    if (existing) return next(new AppError(409, 'Username or email already in use'));

    const passwordHash = await argon2.hash(password);
    const user = await prisma.user.create({
      data: { username, email, fullName, role: role || 'LIBRARIAN', phone, passwordHash },
      select: { id: true, username: true, email: true, fullName: true, role: true },
    });
    res.status(201).json(user);
  } catch (err) { next(err); }
}

export async function updateUser(
  req: AuthRequest, res: Response, next: NextFunction
): Promise<void> {
  try {
    const user = await prisma.user.findUnique({ where: { id: String(req.params.id) } });
    if (!user) return next(new AppError(404, 'User not found'));

    const { fullName, email, role, phone, isActive, password } = req.body;
    const updateData: any = { fullName, email, role, phone, isActive };
    if (password && password.length >= 8) {
      updateData.passwordHash = await argon2.hash(password);
    }

    const updated = await prisma.user.update({
      where: { id: user.id },
      data: updateData,
      select: { id: true, username: true, email: true, fullName: true, role: true, isActive: true },
    });
    res.json(updated);
  } catch (err) { next(err); }
}

export async function deleteUser(
  req: AuthRequest, res: Response, next: NextFunction
): Promise<void> {
  try {
    if (req.params.id === req.user!.id) return next(new AppError(400, 'Cannot delete your own account'));
    await prisma.user.update({ where: { id: String(req.params.id) }, data: { isActive: false } });
    res.json({ message: 'User deactivated' });
  } catch (err) { next(err); }
}
