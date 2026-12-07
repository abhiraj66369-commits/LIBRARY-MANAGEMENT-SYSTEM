import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { body } from 'express-validator';
import {
  login,
  logout,
  refreshToken,
  me,
  updateProfile,
  changePassword,
  forgotPassword,
  resetPassword,
} from '../controllers/auth.controller';
import { authenticate } from '../middleware/auth';
import { validate } from '../middleware/validate';

export const authRouter = Router();

// Strict rate limit for auth endpoints
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: Number(process.env.AUTH_RATE_LIMIT_MAX) || 10,
  message: { error: 'Too many login attempts, please try again in 15 minutes.' },
  standardHeaders: true,
  legacyHeaders: false,
});

// POST /api/auth/login
authRouter.post(
  '/login',
  authLimiter,
  [
    body('username').trim().notEmpty().withMessage('Username is required'),
    body('password').notEmpty().withMessage('Password is required'),
  ],
  validate,
  login
);

// POST /api/auth/logout
authRouter.post('/logout', authenticate, logout);

// POST /api/auth/refresh
authRouter.post('/refresh', refreshToken);

// GET /api/auth/me & /api/auth/profile
authRouter.get('/me', authenticate, me);
authRouter.get('/profile', authenticate, me);
authRouter.put('/profile', authenticate, updateProfile);

// PUT /api/auth/change-password
authRouter.put(
  '/change-password',
  authenticate,
  [
    body('currentPassword').notEmpty().withMessage('Current password is required'),
    body('newPassword')
      .isLength({ min: 8 })
      .withMessage('New password must be at least 8 characters'),
  ],
  validate,
  changePassword
);

// POST /api/auth/forgot-password
authRouter.post(
  '/forgot-password',
  authLimiter,
  [body('email').isEmail().withMessage('Valid email required')],
  validate,
  forgotPassword
);

// POST /api/auth/reset-password
authRouter.post(
  '/reset-password',
  [
    body('token').notEmpty().withMessage('Reset token is required'),
    body('newPassword')
      .isLength({ min: 8 })
      .withMessage('Password must be at least 8 characters'),
  ],
  validate,
  resetPassword
);
