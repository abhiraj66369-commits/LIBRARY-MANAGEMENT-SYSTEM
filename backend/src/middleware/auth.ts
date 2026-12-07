import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { prisma } from '../lib/prisma';
import { AppError } from './errorHandler';
import { Role } from '@prisma/client';

export interface AuthRequest extends Request {
  user?: {
    id: string;
    role: Role;
    username: string;
    email: string;
  };
}

export function authenticate(
  req: AuthRequest,
  _res: Response,
  next: NextFunction
): void {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return next(new AppError(401, 'Authentication required'));
  }

  const token = authHeader.slice(7);

  try {
    const secret = process.env.JWT_SECRET;
    if (!secret) throw new Error('JWT_SECRET not configured');

    const payload = jwt.verify(token, secret) as any;
    req.user = {
      id: payload.id || payload.userId,
      role: payload.role,
      username: payload.username,
      email: payload.email,
    };
    next();
  } catch {
    next(new AppError(401, 'Invalid or expired token'));
  }
}

export function authorize(...roles: Role[]) {
  return async (
    req: AuthRequest,
    _res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      if (!req.user || !req.user.id) {
        return next(new AppError(401, 'Authentication required'));
      }

      // Verify user still active in DB
      const user = await prisma.user.findUnique({
        where: { id: req.user.id },
        select: { isActive: true, role: true },
      });

      if (!user || !user.isActive) {
        return next(new AppError(401, 'Account is inactive'));
      }

      if (roles.length > 0 && !roles.includes(user.role)) {
        return next(new AppError(403, 'Insufficient permissions'));
      }

      next();
    } catch (err) {
      next(err);
    }
  };
}
