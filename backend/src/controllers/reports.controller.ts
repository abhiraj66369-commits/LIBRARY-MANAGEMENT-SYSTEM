import { Response, NextFunction } from 'express';
import { prisma } from '../lib/prisma';
import { AuthRequest } from '../middleware/auth';

export async function getReports(
  req: AuthRequest, res: Response, next: NextFunction
): Promise<void> {
  try {
    const { type } = req.params;
    const from = req.query.from ? new Date(req.query.from as string) : undefined;
    const to = req.query.to ? new Date(req.query.to as string) : undefined;
    const dateFilter = from || to ? { gte: from, lte: to } : undefined;

    switch (type) {
      case 'books-inventory': {
        const books = await prisma.book.findMany({
          where: { isArchived: false },
          include: { category: { select: { name: true } } },
          orderBy: { bookId: 'asc' },
        });
        res.json(books);
        break;
      }
      case 'issue-return': {
        const transactions = await prisma.issueTransaction.findMany({
          where: dateFilter ? { createdAt: dateFilter } : {},
          include: {
            member: { select: { fullName: true, memberId: true } },
            book: { select: { title: true, bookId: true } },
            fine: true,
          },
          orderBy: { createdAt: 'desc' },
        });
        res.json(transactions);
        break;
      }
      case 'overdue': {
        const overdue = await prisma.issueTransaction.findMany({
          where: { status: 'ACTIVE', dueDate: { lt: new Date() } },
          include: {
            member: { select: { fullName: true, memberId: true, email: true, phone: true } },
            book: { select: { title: true, bookId: true } },
          },
          orderBy: { dueDate: 'asc' },
        });
        res.json(overdue);
        break;
      }
      case 'fine-collection': {
        const fines = await prisma.fine.findMany({
          where: dateFilter ? { createdAt: dateFilter } : {},
          include: {
            transaction: {
              include: {
                member: { select: { fullName: true, memberId: true } },
                book: { select: { title: true } },
              },
            },
            payments: true,
          },
          orderBy: { createdAt: 'desc' },
        });
        res.json(fines);
        break;
      }
      case 'popular-books': {
        const popular = await prisma.issueTransaction.groupBy({
          by: ['bookId'],
          _count: { bookId: true },
          orderBy: { _count: { bookId: 'desc' } },
          take: 20,
        });
        const result = await Promise.all(
          popular.map(async (t) => {
            const book = await prisma.book.findUnique({
              where: { id: t.bookId },
              select: { title: true, bookId: true, author: true },
            });
            return { ...book, issueCount: t._count.bookId };
          })
        );
        res.json(result);
        break;
      }
      case 'member-activity': {
        const members = await prisma.member.findMany({
          include: {
            _count: { select: { issueTransactions: true } },
            issueTransactions: {
              where: { status: 'ACTIVE' },
              select: { id: true },
            },
          },
          orderBy: { createdAt: 'desc' },
        });
        res.json(members);
        break;
      }
      default:
        res.status(400).json({ error: 'Invalid report type' });
    }
  } catch (err) { next(err); }
}
