import { Response, NextFunction } from 'express';
import { prisma } from '../lib/prisma';
import { AppError } from '../middleware/errorHandler';
import { AuthRequest } from '../middleware/auth';
import { auditLog } from '../utils/audit';
import { generateMemberId } from '../utils/idGenerator';
import { AuditAction, MemberStatus } from '@prisma/client';

// GET /api/admissions/stats
export async function getAdmissionStats(
  _req: AuthRequest, res: Response, next: NextFunction
): Promise<void> {
  try {
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const [totalStudents, activeStudents, inactiveStudents, recentAdmissions] = await Promise.all([
      prisma.member.count({ where: { memberType: 'STUDENT' } }),
      prisma.member.count({ where: { memberType: 'STUDENT', status: MemberStatus.ACTIVE } }),
      prisma.member.count({ where: { memberType: 'STUDENT', status: { in: [MemberStatus.INACTIVE, MemberStatus.BLOCKED] } } }),
      prisma.member.count({
        where: {
          memberType: 'STUDENT',
          createdAt: { gte: thirtyDaysAgo },
        },
      }),
    ]);

    res.json({
      totalStudents,
      activeStudents,
      inactiveStudents,
      recentAdmissions,
    });
  } catch (err) {
    next(err);
  }
}

// GET /api/admissions
export async function getAdmittedStudents(
  req: AuthRequest, res: Response, next: NextFunction
): Promise<void> {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 10));
    const skip = (page - 1) * limit;
    const search = String(req.query.search || '').trim();
    const status = req.query.status as MemberStatus | undefined;
    const course = req.query.course as string | undefined;
    const semester = req.query.semester as string | undefined;
    const sortBy = (req.query.sortBy as string) || 'createdAt';
    const sortOrder = (req.query.sortOrder as 'asc' | 'desc') || 'desc';

    const where: any = {
      memberType: 'STUDENT',
    };

    if (search) {
      where.OR = [
        { fullName: { contains: search, mode: 'insensitive' } },
        { email: { contains: search, mode: 'insensitive' } },
        { phone: { contains: search, mode: 'insensitive' } },
        { admissionNumber: { contains: search, mode: 'insensitive' } },
        { rollNumber: { contains: search, mode: 'insensitive' } },
        { memberId: { contains: search, mode: 'insensitive' } },
      ];
    }

    if (status) where.status = status;
    if (course) where.course = { contains: course, mode: 'insensitive' };
    if (semester) where.semester = semester;

    const allowedSort = ['createdAt', 'fullName', 'admissionNumber', 'rollNumber', 'admissionDate'];
    const orderField = allowedSort.includes(sortBy) ? sortBy : 'createdAt';

    const [students, total] = await Promise.all([
      prisma.member.findMany({
        where,
        skip,
        take: limit,
        orderBy: { [orderField]: sortOrder },
        include: {
          _count: {
            select: { issueTransactions: { where: { status: 'ACTIVE' } } },
          },
        },
      }),
      prisma.member.count({ where }),
    ]);

    res.json({
      data: students,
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

// GET /api/admissions/:id
export async function getStudentDetail(
  req: AuthRequest, res: Response, next: NextFunction
): Promise<void> {
  try {
    const id = String(req.params.id);
    const student = await prisma.member.findFirst({
      where: {
        AND: [
          { memberType: 'STUDENT' },
          { OR: [{ id }, { memberId: id }, { admissionNumber: id }] },
        ],
      },
      include: {
        issueTransactions: {
          orderBy: { createdAt: 'desc' },
          take: 10,
          include: {
            book: { select: { title: true, bookId: true, coverUrl: true } },
            fine: true,
          },
        },
      },
    });

    if (!student) {
      return next(new AppError(404, 'Student record not found.'));
    }

    res.json(student);
  } catch (err) {
    next(err);
  }
}

// POST /api/admissions (Admin & Librarian)
export async function admitStudent(
  req: AuthRequest, res: Response, next: NextFunction
): Promise<void> {
  try {
    const {
      fullName,
      admissionNumber,
      rollNumber,
      email,
      phone,
      fatherName,
      course,
      semester,
      academicYear,
      address,
      admissionDate,
    } = req.body;

    // 1. Duplicate check on Admission Number
    if (admissionNumber) {
      const existingAdm = await prisma.member.findFirst({
        where: { admissionNumber: String(admissionNumber).trim() },
      });
      if (existingAdm) {
        return next(new AppError(409, `A student with Admission Number '${admissionNumber}' already exists.`));
      }
    }

    // 2. Duplicate check on Email
    const existingEmail = await prisma.member.findUnique({
      where: { email: String(email).trim().toLowerCase() },
    });
    if (existingEmail) {
      return next(new AppError(409, `A member/student with email '${email}' is already registered.`));
    }

    // 3. Generate unique library Member ID
    const memberId = await generateMemberId();
    const photoUrl = req.file ? `/uploads/${req.file.filename}` : null;

    const admDate = admissionDate ? new Date(admissionDate) : new Date();
    const expiryDate = new Date(admDate);
    expiryDate.setFullYear(expiryDate.getFullYear() + 4); // Standard 4-year degree duration

    // 4. Create student record
    const student = await prisma.member.create({
      data: {
        memberId,
        admissionNumber: String(admissionNumber).trim(),
        rollNumber: rollNumber ? String(rollNumber).trim() : null,
        fullName: String(fullName).trim(),
        email: String(email).trim().toLowerCase(),
        phone: String(phone).trim(),
        fatherName: fatherName ? String(fatherName).trim() : null,
        course: course ? String(course).trim() : 'General',
        semester: semester ? String(semester).trim() : 'Semester 1',
        academicYear: academicYear ? String(academicYear).trim() : '2026-2027',
        address: address ? String(address).trim() : null,
        photoUrl,
        memberType: 'STUDENT',
        membershipType: 'ANNUAL',
        membershipDate: admDate,
        membershipEnd: expiryDate,
        admissionDate: admDate,
        status: MemberStatus.ACTIVE,
        maxBooks: 3,
      },
    });

    await auditLog({
      userId: req.user!.id,
      action: AuditAction.CREATE,
      entity: 'StudentAdmission',
      entityId: student.id,
      description: `New student admitted: ${student.fullName} (Adm No: ${student.admissionNumber}, Member ID: ${student.memberId}) by ${req.user!.role}`,
      req,
    });

    res.status(201).json({
      success: true,
      message: 'Student admission successfully processed and enrolled in library system.',
      student,
    });
  } catch (err) {
    next(err);
  }
}

// PUT /api/admissions/:id
export async function updateStudentAdmission(
  req: AuthRequest, res: Response, next: NextFunction
): Promise<void> {
  try {
    const id = String(req.params.id);
    const existing = await prisma.member.findUnique({ where: { id } });
    if (!existing || existing.memberType !== 'STUDENT') {
      return next(new AppError(404, 'Student admission record not found.'));
    }

    const {
      fullName,
      admissionNumber,
      rollNumber,
      email,
      phone,
      fatherName,
      course,
      semester,
      academicYear,
      address,
      status,
    } = req.body;

    // Check duplicate admission number if modified
    if (admissionNumber && admissionNumber !== existing.admissionNumber) {
      const dup = await prisma.member.findFirst({
        where: { admissionNumber, NOT: { id } },
      });
      if (dup) {
        return next(new AppError(409, `Admission number '${admissionNumber}' is already in use by another student.`));
      }
    }

    // Check duplicate email if modified
    if (email && email !== existing.email) {
      const dupEmail = await prisma.member.findFirst({
        where: { email: email.toLowerCase(), NOT: { id } },
      });
      if (dupEmail) {
        return next(new AppError(409, `Email '${email}' is already in use.`));
      }
    }

    const photoUrl = req.file ? `/uploads/${req.file.filename}` : existing.photoUrl;

    const updated = await prisma.member.update({
      where: { id },
      data: {
        fullName: fullName || existing.fullName,
        admissionNumber: admissionNumber || existing.admissionNumber,
        rollNumber: rollNumber ?? existing.rollNumber,
        email: email ? email.toLowerCase() : existing.email,
        phone: phone || existing.phone,
        fatherName: fatherName ?? existing.fatherName,
        course: course ?? existing.course,
        semester: semester ?? existing.semester,
        academicYear: academicYear ?? existing.academicYear,
        address: address ?? existing.address,
        status: status || existing.status,
        photoUrl,
      },
    });

    await auditLog({
      userId: req.user!.id,
      action: AuditAction.UPDATE,
      entity: 'StudentAdmission',
      entityId: updated.id,
      description: `Student admission record updated for ${updated.fullName}`,
      req,
    });

    res.json({
      success: true,
      message: 'Student record updated successfully.',
      student: updated,
    });
  } catch (err) {
    next(err);
  }
}

// PATCH /api/admissions/:id/toggle-status
export async function toggleStudentStatus(
  req: AuthRequest, res: Response, next: NextFunction
): Promise<void> {
  try {
    const id = String(req.params.id);
    const existing = await prisma.member.findUnique({ where: { id } });
    if (!existing || existing.memberType !== 'STUDENT') {
      return next(new AppError(404, 'Student not found.'));
    }

    const newStatus = existing.status === MemberStatus.ACTIVE ? MemberStatus.INACTIVE : MemberStatus.ACTIVE;

    const updated = await prisma.member.update({
      where: { id },
      data: { status: newStatus },
    });

    await auditLog({
      userId: req.user!.id,
      action: AuditAction.UPDATE,
      entity: 'StudentAdmission',
      entityId: id,
      description: `Student ${existing.fullName} status updated to ${newStatus}`,
      req,
    });

    res.json({
      success: true,
      message: `Student status changed to ${newStatus}. Historical loans and returns remain intact.`,
      status: newStatus,
    });
  } catch (err) {
    next(err);
  }
}

// DELETE /api/admissions/:id (Admin Only)
export async function deleteStudentRecord(
  req: AuthRequest, res: Response, next: NextFunction
): Promise<void> {
  try {
    const id = String(req.params.id);
    const existing = await prisma.member.findUnique({ where: { id } });
    if (!existing) {
      return next(new AppError(404, 'Student not found.'));
    }

    const activeLoans = await prisma.issueTransaction.count({
      where: { memberId: id, status: 'ACTIVE' },
    });

    if (activeLoans > 0) {
      return next(
        new AppError(400, `Cannot delete student record: Student has ${activeLoans} active book loan(s). Please return books first or deactivate the student.`)
      );
    }

    await prisma.member.delete({ where: { id } });

    await auditLog({
      userId: req.user!.id,
      action: AuditAction.DELETE,
      entity: 'StudentAdmission',
      entityId: id,
      description: `Student ${existing.fullName} deleted by Administrator`,
      req,
    });

    res.json({
      success: true,
      message: `Student record deleted successfully.`,
    });
  } catch (err) {
    next(err);
  }
}

