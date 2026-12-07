import { Router } from 'express';
import { body, query, param } from 'express-validator';
import {
  getBooks,
  getBook,
  createBook,
  updateBook,
  deleteBook,
  getBookStats,
  exportBooks,
  getCategories,
} from '../controllers/books.controller';
import { authenticate, authorize } from '../middleware/auth';
import { upload } from '../middleware/upload';
import { validate } from '../middleware/validate';

export const booksRouter = Router();

booksRouter.use(authenticate);

// GET /api/books/stats
booksRouter.get('/stats', getBookStats);

// GET /api/books/categories
booksRouter.get('/categories', getCategories);

// GET /api/books/export
booksRouter.get('/export', authorize('ADMIN', 'LIBRARIAN'), exportBooks);

// GET /api/books
booksRouter.get(
  '/',
  [
    query('page').optional().isInt({ min: 1 }),
    query('limit').optional().isInt({ min: 1, max: 100 }),
    query('search').optional().trim(),
    query('categoryId').optional().trim(),
    query('available').optional().isBoolean(),
    query('sortBy').optional().trim(),
    query('sortOrder').optional().isIn(['asc', 'desc']),
  ],
  validate,
  getBooks
);

// GET /api/books/:id
booksRouter.get('/:id', param('id').notEmpty(), validate, getBook);

// POST /api/books
booksRouter.post(
  '/',
  authorize('ADMIN', 'LIBRARIAN'),
  upload.single('cover'),
  [
    body('title').trim().notEmpty().withMessage('Title is required'),
    body('author').trim().notEmpty().withMessage('Author is required'),
    body('categoryId').notEmpty().withMessage('Category is required'),
    body('isbn').trim().notEmpty().withMessage('ISBN is required'),
    body('totalCopies').isInt({ min: 1 }).withMessage('Total copies must be at least 1'),
    body('publicationYear')
      .optional()
      .isInt({ min: 1000, max: new Date().getFullYear() + 1 })
      .withMessage('Invalid publication year'),
    body('price').optional().isDecimal().withMessage('Invalid price'),
  ],
  validate,
  createBook
);

// PUT /api/books/:id
booksRouter.put(
  '/:id',
  authorize('ADMIN', 'LIBRARIAN'),
  upload.single('cover'),
  [
    body('title').optional().trim().notEmpty(),
    body('totalCopies').optional().isInt({ min: 1 }),
    body('price').optional().isDecimal(),
  ],
  validate,
  updateBook
);

// DELETE /api/books/:id
booksRouter.delete('/:id', authorize('ADMIN'), deleteBook);
