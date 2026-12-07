import { prisma } from '../lib/prisma';

async function getLastId(prefix: string, field: string, model: any): Promise<string> {
  const last = await model.findFirst({
    orderBy: { [field]: 'desc' },
    select: { [field]: true },
  });

  if (!last || !last[field]) return `${prefix}001`;

  const num = parseInt(last[field].replace(prefix, ''), 10);
  const next = num + 1;
  return `${prefix}${String(next).padStart(3, '0')}`;
}

export async function generateBookId(): Promise<string> {
  return getLastId('B', 'bookId', prisma.book);
}

export async function generateMemberId(): Promise<string> {
  return getLastId('M', 'memberId', prisma.member);
}

export async function generateTransactionId(): Promise<string> {
  return getLastId('TXN', 'transactionId', prisma.issueTransaction);
}

export async function generateFineId(): Promise<string> {
  return getLastId('F', 'fineId', prisma.fine);
}

export async function generateReceiptNo(): Promise<string> {
  return getLastId('RCP', 'receiptNo', prisma.finePayment);
}
