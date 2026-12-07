import { Response, NextFunction, Request } from 'express';
import { prisma } from '../lib/prisma';
import { AuthRequest } from '../middleware/auth';

export async function globalSearch(
  req: AuthRequest, res: Response, next: NextFunction
): Promise<void> {
  try {
    const q = String(req.query.q || '').trim();
    if (!q || q.length < 2) {
      res.json({ books: [], members: [], transactions: [] });
      return;
    }

    const [books, members, transactions] = await Promise.all([
      prisma.book.findMany({
        where: {
          isArchived: false,
          OR: [
            { title: { contains: q, mode: 'insensitive' } },
            { author: { contains: q, mode: 'insensitive' } },
            { isbn: { contains: q, mode: 'insensitive' } },
            { bookId: { contains: q, mode: 'insensitive' } },
          ],
        },
        take: 5,
        select: { id: true, bookId: true, title: true, author: true, coverUrl: true, availableCopies: true },
      }),
      prisma.member.findMany({
        where: {
          OR: [
            { fullName: { contains: q, mode: 'insensitive' } },
            { email: { contains: q, mode: 'insensitive' } },
            { memberId: { contains: q, mode: 'insensitive' } },
          ],
        },
        take: 5,
        select: { id: true, memberId: true, fullName: true, email: true, photoUrl: true, status: true },
      }),
      prisma.issueTransaction.findMany({
        where: { transactionId: { contains: q, mode: 'insensitive' } },
        take: 3,
        select: { id: true, transactionId: true, status: true, issueDate: true },
      }),
    ]);

    res.json({ books, members, transactions });
  } catch (err) { next(err); }
}
