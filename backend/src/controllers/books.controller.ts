import { Response, NextFunction } from 'express';
import { prisma } from '../lib/prisma';
import { AppError } from '../middleware/errorHandler';
import { AuthRequest } from '../middleware/auth';
import { auditLog } from '../utils/audit';
import { AuditAction } from '@prisma/client';
import { generateBookId } from '../utils/idGenerator';
import path from 'path';
import fs from 'fs';

// GET /api/books/stats
export async function getBookStats(
  _req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const [totalBooks, totalCopies, issuedCopies, categories] = await Promise.all([
      prisma.book.count({ where: { isArchived: false } }),
      prisma.book.aggregate({
        where: { isArchived: false },
        _sum: { totalCopies: true },
      }),
      prisma.book.aggregate({
        where: { isArchived: false },
        _sum: { totalCopies: true, availableCopies: true },
      }),
      prisma.category.count(),
    ]);

    const totalCopiesCount = totalCopies._sum.totalCopies || 0;
    const availableCopies = issuedCopies._sum.availableCopies || 0;

    res.json({
      totalBooks,
      totalCopies: totalCopiesCount,
      availableCopies,
      issuedCopies: totalCopiesCount - availableCopies,
      categories,
    });
  } catch (err) {
    next(err);
  }
}

// GET /api/books/categories
export async function getCategories(
  _req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const categories = await prisma.category.findMany({
      orderBy: { name: 'asc' },
      include: {
        _count: {
          select: { books: true },
        },
      },
    });
    res.json(categories);
  } catch (err) {
    next(err);
  }
}

// GET /api/books
export async function getBooks(
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 10));
    const skip = (page - 1) * limit;
    const search = String(req.query.search || '').trim();
    const categoryId = req.query.categoryId as string | undefined;
    const available = req.query.available;
    const sortBy = (req.query.sortBy as string) || 'createdAt';
    const sortOrder = (req.query.sortOrder as 'asc' | 'desc') || 'desc';

    const where: any = { isArchived: false };

    if (search) {
      where.OR = [
        { title: { contains: search, mode: 'insensitive' } },
        { author: { contains: search, mode: 'insensitive' } },
        { isbn: { contains: search, mode: 'insensitive' } },
        { bookId: { contains: search, mode: 'insensitive' } },
      ];
    }

    if (categoryId) where.categoryId = categoryId;

    if (available === 'true') {
      where.availableCopies = { gt: 0 };
    } else if (available === 'false') {
      where.availableCopies = 0;
    }

    const allowedSortFields = ['title', 'author', 'createdAt', 'bookId', 'availableCopies'];
    const orderField = allowedSortFields.includes(sortBy) ? sortBy : 'createdAt';

    const [books, total] = await Promise.all([
      prisma.book.findMany({
        where,
        skip,
        take: limit,
        orderBy: { [orderField]: sortOrder },
        include: { category: { select: { id: true, name: true, color: true } } },
      }),
      prisma.book.count({ where }),
    ]);

    res.json({
      data: books,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (err) {
    next(err);
  }
}

// GET /api/books/:id
export async function getBook(
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const book = await prisma.book.findFirst({
      where: {
        OR: [{ id: String(req.params.id) }, { bookId: String(req.params.id) }],
        isArchived: false,
      },
      include: {
        category: true,
        issueTransactions: {
          where: { status: 'ACTIVE' },
          include: { member: { select: { fullName: true, memberId: true } } },
          take: 5,
        },
      },
    });

    if (!book) return next(new AppError(404, 'Book not found'));
    res.json(book);
  } catch (err) {
    next(err);
  }
}

// POST /api/books
export async function createBook(
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const {
      title, author, categoryId, isbn, publisher, edition,
      publicationYear, language, totalCopies, rackNumber, price, description,
    } = req.body;

    // Duplicate ISBN check
    const existing = await prisma.book.findUnique({ where: { isbn } });
    if (existing) {
      return next(new AppError(409, `A book with ISBN "${isbn}" already exists`));
    }

    // Validate category exists
    const category = await prisma.category.findUnique({ where: { id: categoryId } });
    if (!category) return next(new AppError(400, 'Category not found'));

    const bookId = await generateBookId();
    const copies = parseInt(totalCopies, 10);

    const coverUrl = req.file
      ? `/uploads/${req.file.filename}`
      : null;

    const book = await prisma.book.create({
      data: {
        bookId,
        title,
        author,
        categoryId,
        isbn,
        publisher,
        edition,
        publicationYear: publicationYear ? parseInt(publicationYear, 10) : null,
        language: language || 'ENGLISH',
        totalCopies: copies,
        availableCopies: copies,
        rackNumber,
        price: price ? parseFloat(price) : null,
        description,
        coverUrl,
      },
      include: { category: true },
    });

    await auditLog({
      userId: req.user!.id,
      action: AuditAction.CREATE,
      entity: 'Book',
      entityId: book.id,
      description: `Book "${book.title}" (${book.bookId}) created`,
      req,
    });

    res.status(201).json(book);
  } catch (err) {
    next(err);
  }
}

// PUT /api/books/:id
export async function updateBook(
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const existing = await prisma.book.findUnique({
      where: { id: String(req.params.id) },
    });
    if (!existing || existing.isArchived) {
      return next(new AppError(404, 'Book not found'));
    }

    const {
      title, author, categoryId, isbn, publisher, edition,
      publicationYear, language, totalCopies, rackNumber, price, description,
    } = req.body;

    // ISBN uniqueness check (excluding self)
    if (isbn && isbn !== existing.isbn) {
      const dup = await prisma.book.findUnique({ where: { isbn } });
      if (dup) return next(new AppError(409, `ISBN "${isbn}" is already in use`));
    }

    // Prevent available copies going negative
    let newTotalCopies = existing.totalCopies;
    let newAvailableCopies = existing.availableCopies;

    if (totalCopies !== undefined) {
      const newTotal = parseInt(totalCopies, 10);
      const issuedCopies = existing.totalCopies - existing.availableCopies;

      if (newTotal < issuedCopies) {
        return next(
          new AppError(
            400,
            `Cannot reduce copies to ${newTotal}. ${issuedCopies} copies are currently issued.`
          )
        );
      }

      newTotalCopies = newTotal;
      newAvailableCopies = newTotal - issuedCopies;
    }

    const coverUrl = req.file
      ? `/uploads/${req.file.filename}`
      : existing.coverUrl;

    // Delete old cover if replaced
    if (req.file && existing.coverUrl) {
      const oldPath = path.join(process.cwd(), existing.coverUrl);
      if (fs.existsSync(oldPath)) fs.unlinkSync(oldPath);
    }

    const book = await prisma.book.update({
      where: { id: existing.id },
      data: {
        title: title || existing.title,
        author: author || existing.author,
        categoryId: categoryId || existing.categoryId,
        isbn: isbn || existing.isbn,
        publisher: publisher ?? existing.publisher,
        edition: edition ?? existing.edition,
        publicationYear: publicationYear ? parseInt(publicationYear, 10) : existing.publicationYear,
        language: language || existing.language,
        totalCopies: newTotalCopies,
        availableCopies: newAvailableCopies,
        rackNumber: rackNumber ?? existing.rackNumber,
        price: price !== undefined ? parseFloat(price) : existing.price as any,
        description: description ?? existing.description,
        coverUrl,
      },
      include: { category: true },
    });

    await auditLog({
      userId: req.user!.id,
      action: AuditAction.UPDATE,
      entity: 'Book',
      entityId: book.id,
      description: `Book "${book.title}" (${book.bookId}) updated`,
      req,
    });

    res.json(book);
  } catch (err) {
    next(err);
  }
}

// DELETE /api/books/:id
export async function deleteBook(
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const book = await prisma.book.findUnique({ where: { id: String(req.params.id) } });
    if (!book || book.isArchived) return next(new AppError(404, 'Book not found'));

    // Check for active issues
    const activeIssues = await prisma.issueTransaction.count({
      where: { bookId: book.id, status: 'ACTIVE' },
    });

    if (activeIssues > 0) {
      return next(
        new AppError(
          400,
          `Cannot delete this book — ${activeIssues} active issue(s) exist. Return or resolve them first.`
        )
      );
    }

    // Soft-archive instead of hard delete
    await prisma.book.update({
      where: { id: book.id },
      data: { isArchived: true },
    });

    await auditLog({
      userId: req.user!.id,
      action: AuditAction.DELETE,
      entity: 'Book',
      entityId: book.id,
      description: `Book "${book.title}" (${book.bookId}) archived`,
      req,
    });

    res.json({ message: 'Book archived successfully' });
  } catch (err) {
    next(err);
  }
}

// GET /api/books/export
export async function exportBooks(
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const books = await prisma.book.findMany({
      where: { isArchived: false },
      include: { category: { select: { name: true } } },
      orderBy: { bookId: 'asc' },
    });

    const headers = [
      'Book ID', 'Title', 'Author', 'Category', 'ISBN',
      'Publisher', 'Edition', 'Year', 'Language', 'Total Copies',
      'Available Copies', 'Rack Number', 'Price',
    ];

    const rows = books.map((b) => [
      b.bookId, b.title, b.author, b.category.name, b.isbn,
      b.publisher || '', b.edition || '', b.publicationYear || '',
      b.language, b.totalCopies, b.availableCopies, b.rackNumber || '',
      b.price ? b.price.toString() : '',
    ]);

    const csv = [
      headers.join(','),
      ...rows.map((row) =>
        row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(',')
      ),
    ].join('\n');

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="books.csv"');
    res.send(csv);
  } catch (err) {
    next(err);
  }
}
