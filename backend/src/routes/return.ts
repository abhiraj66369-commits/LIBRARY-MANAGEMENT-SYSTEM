import { Router } from 'express';
import { body } from 'express-validator';
import { returnBook, getActiveIssueForReturn } from '../controllers/return.controller';
import { authenticate, authorize } from '../middleware/auth';
import { validate } from '../middleware/validate';

export const returnRouter = Router();

returnRouter.use(authenticate);

// GET /api/returns/lookup?memberId=&bookId=
returnRouter.get('/lookup', getActiveIssueForReturn);

// POST /api/returns
returnRouter.post(
  '/',
  authorize('ADMIN', 'LIBRARIAN'),
  [
    body('issueId').notEmpty().withMessage('Issue transaction ID is required'),
    body('condition').isIn(['GOOD', 'AVERAGE', 'POOR', 'DAMAGED']).withMessage('Valid condition required'),
  ],
  validate,
  returnBook
);
