import { Response, NextFunction, Request } from 'express';
import { prisma } from '../lib/prisma';
import { AppError } from '../middleware/errorHandler';
import { AuthRequest } from '../middleware/auth';
import { auditLog } from '../utils/audit';
import { generateFineId } from '../utils/idGenerator';
import { AuditAction } from '@prisma/client';

function calculateOverdueDays(dueDate: Date, returnDate: Date): number {
  const due = new Date(dueDate);
  due.setHours(0, 0, 0, 0);
  const ret = new Date(returnDate);
  ret.setHours(0, 0, 0, 0);
  const diffMs = ret.getTime() - due.getTime();
  return Math.max(0, Math.floor(diffMs / (1000 * 60 * 60 * 24)));
}

// GET /api/returns/lookup
export async function getActiveIssueForReturn(
  req: Request, res: Response, next: NextFunction
): Promise<void> {
  try {
    const rawQuery = String(
      req.query.search || req.query.id || req.query.memberId || req.query.bookId || ''
    ).trim();

    if (!rawQuery) {
      return next(new AppError(400, 'Provide Member ID, Book ID, or Transaction ID to search'));
    }

    // Flexible multi-field search: matches Transaction ID, Member ID/Name, or Book ID/Title/ISBN
    const issues = await prisma.issueTransaction.findMany({
      where: {
        status: { in: ['ACTIVE', 'OVERDUE'] },
        OR: [
          { transactionId: { contains: rawQuery, mode: 'insensitive' } },
          { id: rawQuery },
          { member: { OR: [
            { id: rawQuery },
            { memberId: { contains: rawQuery, mode: 'insensitive' } },
            { fullName: { contains: rawQuery, mode: 'insensitive' } },
          ]}},
          { book: { OR: [
            { id: rawQuery },
            { bookId: { contains: rawQuery, mode: 'insensitive' } },
            { title: { contains: rawQuery, mode: 'insensitive' } },
            { isbn: { contains: rawQuery, mode: 'insensitive' } },
          ]}},
        ],
      },
      include: {
        member: { select: { fullName: true, memberId: true, email: true, phone: true } },
        book: { select: { title: true, bookId: true, isbn: true, author: true, coverUrl: true } },
        fine: { select: { id: true, fineId: true, amount: true, status: true } },
      },
      take: 10,
      orderBy: { createdAt: 'desc' },
    });

    // Attach real-time overdue and fine calculations
    const settings = await prisma.librarySettings.findFirst();
    const finePerDay = Number(settings?.finePerDay || 5);
    const today = new Date();

    const result = issues.map((issue) => {
      const daysLate = calculateOverdueDays(issue.dueDate, today);
      const estimatedFine = issue.fine?.amount ? Number(issue.fine.amount) : daysLate * finePerDay;
      return {
        ...issue,
        daysLate,
        estimatedFine,
        finePerDay,
      };
    });

    res.json(result);
  } catch (err) { next(err); }
}

// POST /api/returns
export async function returnBook(
  req: AuthRequest, res: Response, next: NextFunction
): Promise<void> {
  try {
    const { issueId, condition, returnRemarks } = req.body;

    const issue = await prisma.issueTransaction.findFirst({
      where: {
        OR: [{ id: issueId }, { transactionId: issueId }],
        status: { in: ['ACTIVE', 'OVERDUE'] },
      },
      include: { book: true, fine: true },
    });

    if (!issue) {
      return next(new AppError(404, 'Active issue not found. It may already be returned.'));
    }

    const returnDate = new Date();
    const settings = await prisma.librarySettings.findFirst();
    const finePerDay = Number(settings?.finePerDay || 5);
    const gracePeriodDays = settings?.gracePeriodDays || 0;

    const effectiveDueDate = new Date(issue.dueDate);
    effectiveDueDate.setDate(effectiveDueDate.getDate() + gracePeriodDays);

    const daysLate = calculateOverdueDays(effectiveDueDate, returnDate);
    const fineAmount = daysLate * finePerDay;

    // Handle existing vs new fine record safely without unique constraint collision
    let fine = issue.fine;
    if (fineAmount > 0) {
      if (fine) {
        fine = await prisma.fine.update({
          where: { id: fine.id },
          data: {
            amount: fineAmount,
            daysLate,
            finePerDay,
            updatedAt: new Date(),
          },
        });
      } else {
        const fineId = await generateFineId();
        fine = await prisma.fine.create({
          data: {
            fineId,
            transactionId: issue.id,
            amount: fineAmount,
            finePerDay,
            daysLate,
            status: 'PENDING',
          },
        });
      }
    }

    // Atomic: update issue transaction + increment book available copies
    await prisma.$transaction([
      prisma.issueTransaction.update({
        where: { id: issue.id },
        data: {
          status: 'RETURNED',
          returnDate,
          returnedById: req.user!.id,
          bookCondition: condition || 'GOOD',
          returnRemarks: returnRemarks || 'Returned in good condition',
        },
      }),
      prisma.book.update({
        where: { id: issue.bookId },
        data: { availableCopies: { increment: 1 } },
      }),
    ]);

    await auditLog({
      userId: req.user!.id,
      action: AuditAction.RETURN_BOOK,
      entity: 'IssueTransaction',
      entityId: issue.id,
      description: `Book "${issue.book.title}" returned (${issue.transactionId}). Fine: ₹${fineAmount}`,
      req,
    });

    res.json({
      message: 'Book returned successfully',
      daysLate,
      fineAmount,
      fine,
    });
  } catch (err) { next(err); }
}
