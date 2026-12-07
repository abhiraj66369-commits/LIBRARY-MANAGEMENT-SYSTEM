import { Router } from 'express';
import { body, query } from 'express-validator';
import {
  getAdmissionStats,
  getAdmittedStudents,
  getStudentDetail,
  admitStudent,
  updateStudentAdmission,
  toggleStudentStatus,
  deleteStudentRecord,
} from '../controllers/admission.controller';
import { authenticate, authorize } from '../middleware/auth';
import { upload } from '../middleware/upload';
import { validate } from '../middleware/validate';

export const admissionRouter = Router();

admissionRouter.use(authenticate);

// GET /api/admissions/stats
admissionRouter.get('/stats', authorize('ADMIN', 'LIBRARIAN'), getAdmissionStats);

// GET /api/admissions
admissionRouter.get(
  '/',
  authorize('ADMIN', 'LIBRARIAN'),
  [
    query('page').optional().isInt({ min: 1 }),
    query('limit').optional().isInt({ min: 1, max: 100 }),
    query('search').optional().trim(),
    query('status').optional().trim(),
    query('course').optional().trim(),
    query('semester').optional().trim(),
  ],
  validate,
  getAdmittedStudents
);

// GET /api/admissions/:id
admissionRouter.get('/:id', authorize('ADMIN', 'LIBRARIAN'), getStudentDetail);

// POST /api/admissions
admissionRouter.post(
  '/',
  authorize('ADMIN', 'LIBRARIAN'),
  upload.single('photo'),
  [
    body('fullName').trim().notEmpty().withMessage('Student full name is required.'),
    body('admissionNumber').trim().notEmpty().withMessage('Admission number is required.'),
    body('email').isEmail().withMessage('A valid email address is required.'),
    body('phone').trim().notEmpty().withMessage('Mobile contact number is required.'),
    body('fatherName').trim().notEmpty().withMessage("Father's name is required."),
    body('course').trim().notEmpty().withMessage('Course / Department is required.'),
    body('semester').trim().notEmpty().withMessage('Semester / Class is required.'),
    body('academicYear').trim().notEmpty().withMessage('Academic year is required.'),
  ],
  validate,
  admitStudent
);

// PUT /api/admissions/:id
admissionRouter.put(
  '/:id',
  authorize('ADMIN', 'LIBRARIAN'),
  upload.single('photo'),
  [
    body('email').optional().isEmail().withMessage('Valid email required.'),
    body('phone').optional().trim().notEmpty().withMessage('Phone cannot be empty.'),
  ],
  validate,
  updateStudentAdmission
);

// PATCH /api/admissions/:id/toggle-status
admissionRouter.patch(
  '/:id/toggle-status',
  authorize('ADMIN', 'LIBRARIAN'),
  toggleStudentStatus
);

// DELETE /api/admissions/:id (Admin only)
admissionRouter.delete(
  '/:id',
  authorize('ADMIN'),
  deleteStudentRecord
);

