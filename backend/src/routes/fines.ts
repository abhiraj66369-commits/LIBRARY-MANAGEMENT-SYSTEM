import { Router } from 'express';
import { body, query } from 'express-validator';
import {
  getFines, getFine, getFineStats, recordPayment, exportFines,
} from '../controllers/fines.controller';
import { authenticate, authorize } from '../middleware/auth';
import { validate } from '../middleware/validate';

export const finesRouter = Router();

finesRouter.use(authenticate);

// GET /api/fines/stats
finesRouter.get('/stats', getFineStats);

// GET /api/fines/export
finesRouter.get('/export', authorize('ADMIN', 'LIBRARIAN'), exportFines);

// GET /api/fines
finesRouter.get(
  '/',
  [
    query('page').optional().isInt({ min: 1 }),
    query('limit').optional().isInt({ min: 1, max: 100 }),
    query('status').optional().trim(),
    query('search').optional().trim(),
    query('from').optional().isISO8601(),
    query('to').optional().isISO8601(),
  ],
  validate,
  getFines
);

// GET /api/fines/:id
finesRouter.get('/:id', getFine);

// POST /api/fines/:id/pay
finesRouter.post(
  '/:id/pay',
  authorize('ADMIN', 'LIBRARIAN'),
  [
    body('amount').isDecimal({ decimal_digits: '0,2' }).withMessage('Valid amount required'),
  ],
  validate,
  recordPayment
);
