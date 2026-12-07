import { Request, Response, NextFunction } from 'express';
import argon2 from 'argon2';
import jwt from 'jsonwebtoken';
import { prisma } from '../lib/prisma';
import { AppError } from '../middleware/errorHandler';
import { AuthRequest } from '../middleware/auth';
import { auditLog } from '../utils/audit';
import { AuditAction } from '@prisma/client';

function signAccessToken(payload: {
  id: string;
  role: string;
  username: string;
  email: string;
}): string {
  const secret = process.env.JWT_SECRET;
  if (!secret) throw new Error('JWT_SECRET not configured');
  return jwt.sign(payload, secret, {
    expiresIn: process.env.JWT_EXPIRES_IN || '24h',
  } as jwt.SignOptions);
}

function signRefreshToken(id: string): string {
  const secret = process.env.JWT_REFRESH_SECRET;
  if (!secret) throw new Error('JWT_REFRESH_SECRET not configured');
  return jwt.sign({ id }, secret, {
    expiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d',
  } as jwt.SignOptions);
}

// POST /api/auth/login
export async function login(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { username, password } = req.body;

    const user = await prisma.user.findFirst({
      where: {
        OR: [{ username }, { email: username }],
        isActive: true,
      },
    });

    if (!user) {
      // Use identical error message to prevent user enumeration
      return next(new AppError(401, 'Invalid username or password'));
    }

    const passwordValid = await argon2.verify(user.passwordHash, password);
    if (!passwordValid) {
      return next(new AppError(401, 'Invalid username or password'));
    }

    // Update last login
    await prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    });

    const tokenPayload = {
      id: user.id,
      role: user.role,
      username: user.username,
      email: user.email,
    };

    const accessToken = signAccessToken(tokenPayload);
    const refreshToken = signRefreshToken(user.id);

    await auditLog({
      userId: user.id,
      action: AuditAction.LOGIN,
      entity: 'User',
      entityId: user.id,
      description: `User ${user.username} logged in`,
      req,
    });

    res.json({
      accessToken,
      refreshToken,
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        fullName: user.fullName,
        role: user.role,
        avatarUrl: user.avatarUrl,
      },
    });
  } catch (err) {
    next(err);
  }
}

// POST /api/auth/logout
export async function logout(
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    await auditLog({
      userId: req.user!.id,
      action: AuditAction.LOGOUT,
      entity: 'User',
      entityId: req.user!.id,
      description: `User ${req.user!.username} logged out`,
      req,
    });
    res.json({ message: 'Logged out successfully' });
  } catch (err) {
    next(err);
  }
}

// POST /api/auth/refresh
export async function refreshToken(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { refreshToken } = req.body;
    if (!refreshToken) return next(new AppError(400, 'Refresh token required'));

    const secret = process.env.JWT_REFRESH_SECRET;
    if (!secret) throw new Error('JWT_REFRESH_SECRET not configured');

    const payload = jwt.verify(refreshToken, secret) as { id: string };

    const user = await prisma.user.findUnique({
      where: { id: payload.id, isActive: true },
    });

    if (!user) return next(new AppError(401, 'User not found or inactive'));

    const newAccessToken = signAccessToken({
      id: user.id,
      role: user.role,
      username: user.username,
      email: user.email,
    });

    res.json({ accessToken: newAccessToken });
  } catch {
    next(new AppError(401, 'Invalid refresh token'));
  }
}

// GET /api/auth/me
export async function me(
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const user = await prisma.user.findUnique({
      where: { id: req.user!.id },
      select: {
        id: true,
        username: true,
        email: true,
        fullName: true,
        role: true,
        phone: true,
        avatarUrl: true,
        lastLoginAt: true,
        createdAt: true,
      },
    });

    if (!user) return next(new AppError(404, 'User not found'));
    res.json(user);
  } catch (err) {
    next(err);
  }
}

// PUT /api/auth/profile
export async function updateProfile(
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { fullName, email, phone, avatarUrl, currentPassword, newPassword } = req.body;
    const user = await prisma.user.findUnique({ where: { id: req.user!.id } });
    if (!user) return next(new AppError(404, 'User not found'));

    let newHash: string | undefined = undefined;
    if (newPassword) {
      if (!currentPassword) {
        return next(new AppError(400, 'Current password is required to set a new password'));
      }
      const valid = await argon2.verify(user.passwordHash, currentPassword);
      if (!valid) {
        return next(new AppError(400, 'Current password is incorrect'));
      }
      newHash = await argon2.hash(newPassword);
    }

    const updated = await prisma.user.update({
      where: { id: user.id },
      data: {
        fullName: fullName ?? user.fullName,
        email: email ?? user.email,
        phone: phone !== undefined ? phone : user.phone,
        avatarUrl: avatarUrl !== undefined ? avatarUrl : user.avatarUrl,
        ...(newHash ? { passwordHash: newHash } : {}),
      },
      select: {
        id: true,
        username: true,
        email: true,
        fullName: true,
        role: true,
        phone: true,
        avatarUrl: true,
        lastLoginAt: true,
        createdAt: true,
      },
    });

    res.json(updated);
  } catch (err) {
    next(err);
  }
}

// PUT /api/auth/change-password
export async function changePassword(
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const { currentPassword, newPassword } = req.body;

    const user = await prisma.user.findUnique({ where: { id: req.user!.id } });
    if (!user) return next(new AppError(404, 'User not found'));

    const valid = await argon2.verify(user.passwordHash, currentPassword);
    if (!valid) return next(new AppError(400, 'Current password is incorrect'));

    const hash = await argon2.hash(newPassword);
    await prisma.user.update({
      where: { id: user.id },
      data: { passwordHash: hash },
    });

    res.json({ message: 'Password changed successfully' });
  } catch (err) {
    next(err);
  }
}

// POST /api/auth/forgot-password
export async function forgotPassword(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    // In production, send email. For now, return a safe message.
    // Never reveal whether the email exists.
    res.json({
      message:
        'If an account with that email exists, a reset link has been sent.',
    });
  } catch (err) {
    next(err);
  }
}

// POST /api/auth/reset-password
export async function resetPassword(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    // Placeholder for token-based reset in production
    next(new AppError(501, 'Password reset via email is not configured in this environment. Please contact an administrator.'));
  } catch (err) {
    next(err);
  }
}
