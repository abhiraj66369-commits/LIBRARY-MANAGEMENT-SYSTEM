import { Router } from 'express';
import { body } from 'express-validator';
import { issueBook, getIssues, getIssue, renewIssue } from '../controllers/issue.controller';
import { authenticate, authorize } from '../middleware/auth';
import { validate } from '../middleware/validate';

export const issueRouter = Router();

issueRouter.use(authenticate);

// GET /api/issues
issueRouter.get('/', getIssues);

// GET /api/issues/:id
issueRouter.get('/:id', getIssue);

// POST /api/issues
issueRouter.post(
  '/',
  authorize('ADMIN', 'LIBRARIAN'),
  [
    body('memberId').notEmpty().withMessage('Member ID is required'),
    body('bookId').notEmpty().withMessage('Book ID is required'),
    body('dueDate').isISO8601().withMessage('Valid due date required'),
  ],
  validate,
  issueBook
);

// PATCH /api/issues/:id/renew
issueRouter.patch('/:id/renew', authorize('ADMIN', 'LIBRARIAN'), renewIssue);
