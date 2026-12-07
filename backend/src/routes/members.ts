import { Router } from 'express';
import { body, query, param } from 'express-validator';
import {
  getMembers, getMember, createMember, updateMember, deleteMember,
  getMemberStats, exportMembers, blockMember, unblockMember,
} from '../controllers/members.controller';
import { authenticate, authorize } from '../middleware/auth';
import { upload } from '../middleware/upload';
import { validate } from '../middleware/validate';

export const membersRouter = Router();

membersRouter.use(authenticate);

// GET /api/members/stats
membersRouter.get('/stats', getMemberStats);

// GET /api/members/export
membersRouter.get('/export', authorize('ADMIN', 'LIBRARIAN'), exportMembers);

// GET /api/members
membersRouter.get(
  '/',
  [
    query('page').optional().isInt({ min: 1 }),
    query('limit').optional().isInt({ min: 1, max: 100 }),
    query('search').optional().trim(),
    query('status').optional().trim(),
    query('memberType').optional().trim(),
    query('sortBy').optional().trim(),
    query('sortOrder').optional().isIn(['asc', 'desc']),
  ],
  validate,
  getMembers
);

// GET /api/members/:id
membersRouter.get('/:id', getMember);

// POST /api/members
membersRouter.post(
  '/',
  authorize('ADMIN', 'LIBRARIAN'),
  upload.single('photo'),
  [
    body('fullName').trim().notEmpty().withMessage('Full name is required'),
    body('email').isEmail().withMessage('Valid email required'),
    body('phone').trim().notEmpty().withMessage('Phone is required'),
    body('memberType').notEmpty().withMessage('Member type is required'),
  ],
  validate,
  createMember
);

// PUT /api/members/:id
membersRouter.put(
  '/:id',
  authorize('ADMIN', 'LIBRARIAN'),
  upload.single('photo'),
  [
    body('email').optional().isEmail(),
    body('phone').optional().trim().notEmpty(),
  ],
  validate,
  updateMember
);

// PATCH /api/members/:id/block
membersRouter.patch('/:id/block', authorize('ADMIN', 'LIBRARIAN'), blockMember);

// PATCH /api/members/:id/unblock
membersRouter.patch('/:id/unblock', authorize('ADMIN', 'LIBRARIAN'), unblockMember);

// DELETE /api/members/:id
membersRouter.delete('/:id', authorize('ADMIN'), deleteMember);
