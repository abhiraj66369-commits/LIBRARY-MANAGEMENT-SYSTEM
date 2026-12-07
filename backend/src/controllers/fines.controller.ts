import { Response, NextFunction } from 'express';
import { prisma } from '../lib/prisma';
import { AppError } from '../middleware/errorHandler';
import { AuthRequest } from '../middleware/auth';
import { auditLog } from '../utils/audit';
import { generateReceiptNo } from '../utils/idGenerator';
import { AuditAction } from '@prisma/client';

export async function getFineStats(
  _req: AuthRequest, res: Response, next: NextFunction
): Promise<void> {
  try {
    const [totalFinesAgg, collectedAgg, pendingCount, membersWithFine, overdueBooks] = await Promise.all([
      prisma.fine.aggregate({ _sum: { amount: true } }),
      prisma.fine.aggregate({ where: { status: 'PAID' }, _sum: { amount: true } }),
      prisma.fine.count({ where: { status: 'PENDING' } }),
      prisma.fine.groupBy({ by: ['transactionId'], where: { status: 'PENDING' } }).then((r) => r.length),
      prisma.issueTransaction.count({ where: { status: 'ACTIVE', dueDate: { lt: new Date() } } }),
    ]);

    const totalFines = Number(totalFinesAgg._sum.amount || 0);
    const collectedFines = Number(collectedAgg._sum.amount || 0);
    const pendingFines = totalFines - collectedFines;

    res.json({ totalFines, collectedFines, pendingFines, pendingCount, membersWithFine, overdueBooks });
  } catch (err) { next(err); }
}

export async function getFines(
  req: AuthRequest, res: Response, next: NextFunction
): Promise<void> {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(100, Number(req.query.limit) || 10);
    const skip = (page - 1) * limit;
    const status = req.query.status as string | undefined;
    const search = String(req.query.search || '').trim();
    const from = req.query.from as string | undefined;
    const to = req.query.to as string | undefined;

    const where: any = {};
    if (status && status !== 'ALL') where.status = status;
    if (from || to) {
      where.createdAt = {};
      if (from) where.createdAt.gte = new Date(from);
      if (to) where.createdAt.lte = new Date(to);
    }
    if (search) {
      where.OR = [
        { fineId: { contains: search, mode: 'insensitive' } },
        { transaction: { member: { fullName: { contains: search, mode: 'insensitive' } } } },
        { transaction: { book: { title: { contains: search, mode: 'insensitive' } } } },
      ];
    }

    const [fines, total] = await Promise.all([
      prisma.fine.findMany({
        where, skip, take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          transaction: {
            include: {
              member: { select: { fullName: true, memberId: true } },
              book: { select: { title: true, bookId: true } },
            },
          },
          payments: { orderBy: { paymentDate: 'desc' } },
        },
      }),
      prisma.fine.count({ where }),
    ]);

    res.json({ data: fines, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } });
  } catch (err) { next(err); }
}

export async function getFine(
  req: AuthRequest, res: Response, next: NextFunction
): Promise<void> {
  try {
    const fine = await prisma.fine.findFirst({
      where: { OR: [{ id: String(req.params.id) }, { fineId: String(req.params.id) }] },
      include: {
        transaction: {
          include: {
            member: true,
            book: { include: { category: true } },
          },
        },
        payments: { orderBy: { paymentDate: 'desc' } },
      },
    });
    if (!fine) return next(new AppError(404, 'Fine not found'));
    res.json(fine);
  } catch (err) { next(err); }
}

export async function recordPayment(
  req: AuthRequest, res: Response, next: NextFunction
): Promise<void> {
  try {
    const { amount, notes } = req.body;

    const fine = await prisma.fine.findFirst({
      where: { OR: [{ id: String(req.params.id) }, { fineId: String(req.params.id) }] },
    });
    if (!fine) return next(new AppError(404, 'Fine not found'));
    if (fine.status === 'PAID') return next(new AppError(400, 'This fine has already been paid'));
    if (fine.status === 'WAIVED') return next(new AppError(400, 'This fine has been waived'));

    const payAmount = parseFloat(amount);
    const remainingAmount = Number(fine.amount) - Number(fine.paidAmount);

    if (payAmount <= 0) return next(new AppError(400, 'Payment amount must be positive'));
    if (payAmount > remainingAmount) {
      return next(new AppError(400, `Payment (₹${payAmount}) exceeds remaining amount (₹${remainingAmount.toFixed(2)})`));
    }

    const newPaid = Number(fine.paidAmount) + payAmount;
    const newStatus = newPaid >= Number(fine.amount) ? 'PAID' : 'PARTIAL';
    const receiptNo = await generateReceiptNo();

    const [updatedFine, payment] = await prisma.$transaction([
      prisma.fine.update({
        where: { id: fine.id },
        data: { paidAmount: newPaid, status: newStatus },
      }),
      prisma.finePayment.create({
        data: {
          fineId: fine.id,
          amount: payAmount,
          receivedBy: req.user!.id,
          receiptNo,
          notes,
        },
      }),
    ]);

    await auditLog({ userId: req.user!.id, action: AuditAction.PAYMENT, entity: 'Fine', entityId: fine.id, description: `Payment ₹${payAmount} recorded for fine ${fine.fineId} (${receiptNo})`, req });
    res.json({ fine: updatedFine, payment, receiptNo });
  } catch (err) { next(err); }
}

export async function exportFines(
  _req: AuthRequest, res: Response, next: NextFunction
): Promise<void> {
  try {
    const fines = await prisma.fine.findMany({
      include: {
        transaction: {
          include: {
            member: { select: { fullName: true, memberId: true } },
            book: { select: { title: true, bookId: true } },
          },
        },
      },
      orderBy: { fineId: 'asc' },
    });

    const headers = ['Fine ID', 'Member', 'Book', 'Due Date', 'Fine/Day', 'Days Late', 'Total Fine', 'Paid', 'Status'];
    const rows = fines.map((f) => [
      f.fineId,
      f.transaction.member.fullName,
      f.transaction.book.title,
      f.transaction.dueDate.toISOString().split('T')[0],
      f.finePerDay.toString(),
      f.daysLate,
      f.amount.toString(),
      f.paidAmount.toString(),
      f.status,
    ]);

    const csv = [headers.join(','), ...rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(','))].join('\n');
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="fines.csv"');
    res.send(csv);
  } catch (err) { next(err); }
}
