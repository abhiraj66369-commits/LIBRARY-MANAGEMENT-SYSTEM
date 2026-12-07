import { Response, NextFunction } from 'express';
import { prisma } from '../lib/prisma';
import { AppError } from '../middleware/errorHandler';
import { AuthRequest } from '../middleware/auth';
import { auditLog } from '../utils/audit';
import { generateMemberId } from '../utils/idGenerator';
import { AuditAction } from '@prisma/client';

export async function getMemberStats(
  _req: AuthRequest, res: Response, next: NextFunction
): Promise<void> {
  try {
    const [total, active, student, staff, blocked] = await Promise.all([
      prisma.member.count(),
      prisma.member.count({ where: { status: 'ACTIVE' } }),
      prisma.member.count({ where: { memberType: 'STUDENT' } }),
      prisma.member.count({ where: { memberType: 'STAFF' } }),
      prisma.member.count({ where: { status: 'BLOCKED' } }),
    ]);
    res.json({ total, active, student, staff, blocked });
  } catch (err) { next(err); }
}

export async function getMembers(
  req: AuthRequest, res: Response, next: NextFunction
): Promise<void> {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 10));
    const skip = (page - 1) * limit;
    const search = String(req.query.search || '').trim();
    const status = req.query.status as string | undefined;
    const memberType = req.query.memberType as string | undefined;
    const sortBy = (req.query.sortBy as string) || 'createdAt';
    const sortOrder = (req.query.sortOrder as 'asc' | 'desc') || 'desc';

    const where: any = {};
    if (search) {
      where.OR = [
        { fullName: { contains: search, mode: 'insensitive' } },
        { email: { contains: search, mode: 'insensitive' } },
        { phone: { contains: search, mode: 'insensitive' } },
        { memberId: { contains: search, mode: 'insensitive' } },
      ];
    }
    if (status) where.status = status;
    if (memberType) where.memberType = memberType;

    const allowed = ['fullName', 'email', 'createdAt', 'memberId', 'membershipDate'];
    const orderField = allowed.includes(sortBy) ? sortBy : 'createdAt';

    const [members, total] = await Promise.all([
      prisma.member.findMany({
        where, skip, take: limit,
        orderBy: { [orderField]: sortOrder },
        select: {
          id: true, memberId: true, fullName: true, email: true, phone: true,
          memberType: true, membershipType: true, membershipDate: true,
          status: true, photoUrl: true, createdAt: true,
        },
      }),
      prisma.member.count({ where }),
    ]);

    res.json({ data: members, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } });
  } catch (err) { next(err); }
}

export async function getMember(
  req: AuthRequest, res: Response, next: NextFunction
): Promise<void> {
  try {
    const member = await prisma.member.findFirst({
      where: { OR: [{ id: String(req.params.id) }, { memberId: String(req.params.id) }] },
      include: {
        issueTransactions: {
          orderBy: { createdAt: 'desc' },
          take: 10,
          include: { book: { select: { title: true, bookId: true, coverUrl: true } }, fine: true },
        },
      },
    });
    if (!member) return next(new AppError(404, 'Member not found'));
    res.json(member);
  } catch (err) { next(err); }
}

export async function createMember(
  req: AuthRequest, res: Response, next: NextFunction
): Promise<void> {
  try {
    const {
      fullName, email, phone, dateOfBirth, gender, address,
      memberType, membershipType, membershipDate, idProofType, idProofNumber, maxBooks,
    } = req.body;

    const existing = await prisma.member.findFirst({ where: { OR: [{ email }] } });
    if (existing) return next(new AppError(409, 'A member with that email already exists'));

    const memberId = await generateMemberId();
    const photoUrl = req.file ? `/uploads/${req.file.filename}` : null;

    // Calculate membership end date
    const startDate = membershipDate ? new Date(membershipDate) : new Date();
    let endDate = new Date(startDate);
    const type = membershipType || 'ANNUAL';
    if (type === 'ANNUAL') endDate.setFullYear(endDate.getFullYear() + 1);
    else if (type === 'SEMESTER') endDate.setMonth(endDate.getMonth() + 6);
    else if (type === 'MONTHLY') endDate.setMonth(endDate.getMonth() + 1);
    else endDate.setFullYear(endDate.getFullYear() + 100); // LIFETIME

    const member = await prisma.member.create({
      data: {
        memberId,
        fullName,
        email,
        phone,
        dateOfBirth: dateOfBirth ? new Date(dateOfBirth) : null,
        gender: gender || null,
        address,
        memberType: memberType || 'STUDENT',
        membershipType: type as any,
        membershipDate: startDate,
        membershipEnd: endDate,
        idProofType,
        idProofNumber,
        photoUrl,
        maxBooks: maxBooks ? parseInt(maxBooks, 10) : 3,
      },
    });

    await auditLog({ userId: req.user!.id, action: AuditAction.CREATE, entity: 'Member', entityId: member.id, description: `Member "${member.fullName}" (${member.memberId}) created`, req });
    res.status(201).json(member);
  } catch (err) { next(err); }
}

export async function updateMember(
  req: AuthRequest, res: Response, next: NextFunction
): Promise<void> {
  try {
    const existing = await prisma.member.findUnique({ where: { id: String(req.params.id) } });
    if (!existing) return next(new AppError(404, 'Member not found'));

    const { fullName, email, phone, dateOfBirth, gender, address, memberType, membershipType, status, idProofType, idProofNumber, maxBooks } = req.body;

    if (email && email !== existing.email) {
      const dup = await prisma.member.findUnique({ where: { email } });
      if (dup) return next(new AppError(409, 'Email already in use'));
    }

    const photoUrl = req.file ? `/uploads/${req.file.filename}` : existing.photoUrl;

    const member = await prisma.member.update({
      where: { id: existing.id },
      data: {
        fullName: fullName || existing.fullName,
        email: email || existing.email,
        phone: phone || existing.phone,
        dateOfBirth: dateOfBirth ? new Date(dateOfBirth) : existing.dateOfBirth,
        gender: gender || existing.gender,
        address: address ?? existing.address,
        memberType: memberType || existing.memberType,
        membershipType: membershipType || existing.membershipType,
        status: status || existing.status,
        idProofType: idProofType ?? existing.idProofType,
        idProofNumber: idProofNumber ?? existing.idProofNumber,
        photoUrl,
        maxBooks: maxBooks ? parseInt(maxBooks, 10) : existing.maxBooks,
      },
    });

    await auditLog({ userId: req.user!.id, action: AuditAction.UPDATE, entity: 'Member', entityId: member.id, description: `Member "${member.fullName}" updated`, req });
    res.json(member);
  } catch (err) { next(err); }
}

export async function blockMember(
  req: AuthRequest, res: Response, next: NextFunction
): Promise<void> {
  try {
    const member = await prisma.member.findUnique({ where: { id: String(req.params.id) } });
    if (!member) return next(new AppError(404, 'Member not found'));
    await prisma.member.update({ where: { id: member.id }, data: { status: 'BLOCKED' } });
    res.json({ message: 'Member blocked' });
  } catch (err) { next(err); }
}

export async function unblockMember(
  req: AuthRequest, res: Response, next: NextFunction
): Promise<void> {
  try {
    const member = await prisma.member.findUnique({ where: { id: String(req.params.id) } });
    if (!member) return next(new AppError(404, 'Member not found'));
    await prisma.member.update({ where: { id: member.id }, data: { status: 'ACTIVE' } });
    res.json({ message: 'Member unblocked' });
  } catch (err) { next(err); }
}

export async function deleteMember(
  req: AuthRequest, res: Response, next: NextFunction
): Promise<void> {
  try {
    const member = await prisma.member.findUnique({ where: { id: String(req.params.id) } });
    if (!member) return next(new AppError(404, 'Member not found'));

    const activeIssues = await prisma.issueTransaction.count({ where: { memberId: member.id, status: 'ACTIVE' } });
    if (activeIssues > 0) return next(new AppError(400, `Cannot delete member with ${activeIssues} active issue(s)`));

    await prisma.member.delete({ where: { id: member.id } });
    await auditLog({ userId: req.user!.id, action: AuditAction.DELETE, entity: 'Member', entityId: member.id, description: `Member "${member.fullName}" deleted`, req });
    res.json({ message: 'Member deleted' });
  } catch (err) { next(err); }
}

export async function exportMembers(
  _req: AuthRequest, res: Response, next: NextFunction
): Promise<void> {
  try {
    const members = await prisma.member.findMany({ orderBy: { memberId: 'asc' } });
    const headers = ['Member ID', 'Full Name', 'Email', 'Phone', 'Member Type', 'Status', 'Membership Date'];
    const rows = members.map((m) => [m.memberId, m.fullName, m.email, m.phone, m.memberType, m.status, m.membershipDate.toISOString().split('T')[0]]);
    const csv = [headers.join(','), ...rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(','))].join('\n');
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="members.csv"');
    res.send(csv);
  } catch (err) { next(err); }
}
