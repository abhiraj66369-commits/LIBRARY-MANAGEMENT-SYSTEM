import { Response, NextFunction } from 'express';
import { prisma } from '../lib/prisma';
import { AuthRequest } from '../middleware/auth';

export async function getDashboardStats(
  _req: AuthRequest, res: Response, next: NextFunction
): Promise<void> {
  try {
    const today = new Date();
    const startOfDay = new Date(today); startOfDay.setHours(0,0,0,0);
    const startOfWeek = new Date(today); startOfWeek.setDate(today.getDate() - 7);

    const [
      totalBooks,
      totalMembers,
      booksIssued,
      booksReturned,
      pendingFinesAgg,
      newBooksThisWeek,
      newMembersThisWeek,
      issuedToday,
      returnedToday,
    ] = await Promise.all([
      prisma.book.count({ where: { isArchived: false } }),
      prisma.member.count(),
      prisma.issueTransaction.count({ where: { status: { in: ['ACTIVE', 'OVERDUE'] } } }),
      prisma.issueTransaction.count({ where: { status: 'RETURNED' } }),
      prisma.fine.aggregate({ where: { status: 'PENDING' }, _sum: { amount: true } }),
      prisma.book.count({ where: { createdAt: { gte: startOfWeek }, isArchived: false } }),
      prisma.member.count({ where: { createdAt: { gte: startOfWeek } } }),
      prisma.issueTransaction.count({ where: { issueDate: { gte: startOfDay } } }),
      prisma.issueTransaction.count({ where: { returnDate: { gte: startOfDay }, status: 'RETURNED' } }),
    ]);

    res.json({
      totalBooks,
      totalMembers,
      booksIssued,
      booksReturned,
      pendingFines: Number(pendingFinesAgg._sum.amount || 0),
      newBooksThisWeek,
      newMembersThisWeek,
      issuedToday,
      returnedToday,
    });
  } catch (err) { next(err); }
}

export async function getIssueReturnChart(
  _req: AuthRequest, res: Response, next: NextFunction
): Promise<void> {
  try {
    // Last 7 months data
    const months = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(1); // avoid end-of-month skips
      d.setMonth(d.getMonth() - i);
      months.push({
        year: d.getFullYear(),
        month: d.getMonth() + 1,
        label: d.toLocaleString('en-US', { month: 'short' }),
      });
    }

    const data = await Promise.all(
      months.map(async ({ year, month, label }) => {
        const start = new Date(year, month - 1, 1);
        const end = new Date(year, month, 1);
        const [issued, returned] = await Promise.all([
          prisma.issueTransaction.count({
            where: {
              OR: [
                { issueDate: { gte: start, lt: end } },
                { createdAt: { gte: start, lt: end } },
              ],
            },
          }),
          prisma.issueTransaction.count({
            where: {
              returnDate: { gte: start, lt: end },
              status: 'RETURNED',
            },
          }),
        ]);
        return { month: label, issued, returned };
      })
    );

    res.json(data);
  } catch (err) { next(err); }
}

export async function getCategoryDistribution(
  _req: AuthRequest, res: Response, next: NextFunction
): Promise<void> {
  try {
    const categories = await prisma.category.findMany({
      include: { _count: { select: { books: { where: { isArchived: false } } } } },
    });
    const total = categories.reduce((sum, c) => sum + c._count.books, 0);
    const result = categories
      .filter((c) => c._count.books > 0)
      .map((c) => ({
        name: c.name,
        count: c._count.books,
        color: c.color || '#6366f1',
        percentage: total > 0 ? Math.round((c._count.books / total) * 100) : 0,
      }))
      .sort((a, b) => b.count - a.count);

    res.json({ total, categories: result });
  } catch (err) { next(err); }
}

export async function getRecentTransactions(
  _req: AuthRequest, res: Response, next: NextFunction
): Promise<void> {
  try {
    const transactions = await prisma.issueTransaction.findMany({
      take: 10,
      orderBy: { createdAt: 'desc' },
      include: {
        member: { select: { fullName: true, memberId: true, photoUrl: true } },
        book: { select: { title: true, bookId: true } },
        fine: { select: { amount: true, status: true } },
      },
    });
    res.json(transactions);
  } catch (err) { next(err); }
}

export async function getTopBooks(
  _req: AuthRequest, res: Response, next: NextFunction
): Promise<void> {
  try {
    const topBooks = await prisma.issueTransaction.groupBy({
      by: ['bookId'],
      _count: { bookId: true },
      orderBy: { _count: { bookId: 'desc' } },
      take: 5,
    });

    const booksWithDetails = await Promise.all(
      topBooks.map(async (t) => {
        const book = await prisma.book.findUnique({
          where: { id: t.bookId },
          select: { title: true, bookId: true, coverUrl: true, author: true },
        });
        return { ...book, issueCount: t._count.bookId };
      })
    );

    res.json(booksWithDetails.filter((b) => b && b.title));
  } catch (err) { next(err); }
}

export async function getOverdueBooks(
  _req: AuthRequest, res: Response, next: NextFunction
): Promise<void> {
  try {
    const today = new Date();
    const overdueIssues = await prisma.issueTransaction.findMany({
      where: {
        status: { in: ['ACTIVE', 'OVERDUE'] },
        dueDate: { lt: today },
      },
      take: 10,
      orderBy: { dueDate: 'asc' },
      include: {
        member: { select: { fullName: true, memberId: true } },
        book: { select: { title: true, bookId: true } },
        fine: { select: { amount: true, status: true } },
      },
    });

    const settings = await prisma.librarySettings.findFirst();
    const finePerDay = Number(settings?.finePerDay || 5);

    const result = overdueIssues.map((issue) => {
      const daysLate = Math.max(1, Math.floor((today.getTime() - issue.dueDate.getTime()) / (1000 * 60 * 60 * 24)));
      const estimatedFine = issue.fine?.amount ? Number(issue.fine.amount) : daysLate * finePerDay;
      return { ...issue, daysLate, estimatedFine };
    });

    res.json(result);
  } catch (err) { next(err); }
}
