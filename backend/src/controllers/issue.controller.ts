import { Response, NextFunction } from 'express';
import { prisma } from '../lib/prisma';
import { AppError } from '../middleware/errorHandler';
import { AuthRequest } from '../middleware/auth';
import { auditLog } from '../utils/audit';
import { generateTransactionId } from '../utils/idGenerator';
import { AuditAction } from '@prisma/client';

// GET /api/issues
export async function getIssues(
  req: AuthRequest, res: Response, next: NextFunction
): Promise<void> {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(100, Number(req.query.limit) || 10);
    const skip = (page - 1) * limit;
    const status = req.query.status as string | undefined;
    const search = String(req.query.search || '').trim();

    const where: any = {};
    if (status) where.status = status;
    if (search) {
      where.OR = [
        { transactionId: { contains: search, mode: 'insensitive' } },
        { member: { fullName: { contains: search, mode: 'insensitive' } } },
        { book: { title: { contains: search, mode: 'insensitive' } } },
      ];
    }

    const [issues, total] = await Promise.all([
      prisma.issueTransaction.findMany({
        where, skip, take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          member: { select: { fullName: true, memberId: true, photoUrl: true } },
          book: { select: { title: true, bookId: true, coverUrl: true } },
          fine: true,
        },
      }),
      prisma.issueTransaction.count({ where }),
    ]);

    res.json({ data: issues, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } });
  } catch (err) { next(err); }
}

// GET /api/issues/:id
export async function getIssue(
  req: AuthRequest, res: Response, next: NextFunction
): Promise<void> {
  try {
    const issue = await prisma.issueTransaction.findFirst({
      where: { OR: [{ id: String(req.params.id) }, { transactionId: String(req.params.id) }] },
      include: {
        member: true,
        book: { include: { category: true } },
        issuedBy: { select: { fullName: true, username: true } },
        returnedBy: { select: { fullName: true, username: true } },
        fine: { include: { payments: true } },
      },
    });
    if (!issue) return next(new AppError(404, 'Transaction not found'));
    res.json(issue);
  } catch (err) { next(err); }
}

// POST /api/issues
export async function issueBook(
  req: AuthRequest, res: Response, next: NextFunction
): Promise<void> {
  try {
    const { memberId, bookId, dueDate, renewalAllowed, notes } = req.body;

    // Load member (by ID or memberId string)
    const member = await prisma.member.findFirst({
      where: { OR: [{ id: memberId }, { memberId }] },
    });
    if (!member) return next(new AppError(404, 'Member not found'));
    if (member.status === 'BLOCKED') return next(new AppError(400, 'Member is blocked and cannot borrow books'));
    if (member.status === 'INACTIVE' || member.status === 'EXPIRED') return next(new AppError(400, 'Member membership is inactive or expired'));

    // Check borrowing limit
    const activeIssues = await prisma.issueTransaction.count({ where: { memberId: member.id, status: 'ACTIVE' } });
    if (activeIssues >= member.maxBooks) {
      return next(new AppError(400, `Member has reached the maximum borrowing limit (${member.maxBooks} books)`));
    }

    // Check for outstanding fines
    const pendingFines = await prisma.fine.count({ where: { transaction: { memberId: member.id }, status: 'PENDING' } });
    if (pendingFines > 0) {
      return next(new AppError(400, 'Member has outstanding fines. Please clear them before issuing new books'));
    }

    // Load book
    const book = await prisma.book.findFirst({
      where: { OR: [{ id: bookId }, { bookId }], isArchived: false },
    });
    if (!book) return next(new AppError(404, 'Book not found'));
    if (book.availableCopies <= 0) return next(new AppError(400, 'No copies available for this book'));

    // Check for duplicate active issue of same book to same member
    const dup = await prisma.issueTransaction.findFirst({
      where: { memberId: member.id, bookId: book.id, status: 'ACTIVE' },
    });
    if (dup) return next(new AppError(400, 'This member already has an active issue for this book'));

    const transactionId = await generateTransactionId();

    // Atomic transaction: create issue + decrement available copies
    const [issue] = await prisma.$transaction([
      prisma.issueTransaction.create({
        data: {
          transactionId,
          memberId: member.id,
          bookId: book.id,
          issuedById: req.user!.id,
          dueDate: new Date(dueDate),
          renewalAllowed: renewalAllowed !== false,
          notes,
        },
        include: {
          member: { select: { fullName: true, memberId: true } },
          book: { select: { title: true, bookId: true, isbn: true } },
        },
      }),
      prisma.book.update({
        where: { id: book.id },
        data: { availableCopies: { decrement: 1 } },
      }),
    ]);

    await auditLog({ userId: req.user!.id, action: AuditAction.ISSUE_BOOK, entity: 'IssueTransaction', entityId: issue.id, description: `Book "${book.title}" issued to "${member.fullName}" (${transactionId})`, req });
    res.status(201).json(issue);
  } catch (err) { next(err); }
}

// PATCH /api/issues/:id/renew
export async function renewIssue(
  req: AuthRequest, res: Response, next: NextFunction
): Promise<void> {
  try {
    const issue = await prisma.issueTransaction.findFirst({
      where: { OR: [{ id: String(req.params.id) }, { transactionId: String(req.params.id) }], status: 'ACTIVE' },
    });
    if (!issue) return next(new AppError(404, 'Active issue not found'));
    if (!issue.renewalAllowed) return next(new AppError(400, 'Renewal is not allowed for this issue'));

    const settings = await prisma.librarySettings.findFirst();
    const renewalDays = settings?.renewalDays || 7;
    const maxRenewals = settings?.maxRenewalCount || 2;

    if (issue.renewalCount >= maxRenewals) {
      return next(new AppError(400, `Maximum renewals (${maxRenewals}) reached`));
    }

    const newDueDate = new Date(issue.dueDate);
    newDueDate.setDate(newDueDate.getDate() + renewalDays);

    const updated = await prisma.issueTransaction.update({
      where: { id: issue.id },
      data: { dueDate: newDueDate, renewalCount: { increment: 1 } },
    });

    res.json(updated);
  } catch (err) { next(err); }
}
