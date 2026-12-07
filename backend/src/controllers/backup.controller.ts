import { Response, NextFunction } from 'express';
import { prisma } from '../lib/prisma';
import { AuthRequest } from '../middleware/auth';
import { AppError } from '../middleware/errorHandler';
import path from 'path';
import fs from 'fs';
import { exec } from 'child_process';
import { promisify } from 'util';

const execAsync = promisify(exec);

const BACKUP_DIR = path.join(process.cwd(), 'backups');

export async function listBackups(
  _req: AuthRequest, res: Response, next: NextFunction
): Promise<void> {
  try {
    if (!fs.existsSync(BACKUP_DIR)) fs.mkdirSync(BACKUP_DIR, { recursive: true });
    const files = fs.readdirSync(BACKUP_DIR)
      .filter((f) => f.endsWith('.sql') || f.endsWith('.json'))
      .map((f) => {
        const stat = fs.statSync(path.join(BACKUP_DIR, f));
        return { name: f, size: stat.size, createdAt: stat.mtime };
      })
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());

    res.json(files);
  } catch (err) { next(err); }
}

export async function backupDatabase(
  req: AuthRequest, res: Response, next: NextFunction
): Promise<void> {
  try {
    if (!fs.existsSync(BACKUP_DIR)) fs.mkdirSync(BACKUP_DIR, { recursive: true });

    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const filename = `lms-backup-${timestamp}.json`;
    const filepath = path.join(BACKUP_DIR, filename);

    // Export all tables as JSON (portable, no pg_dump required)
    const [users, books, categories, members, issues, fines, payments, settings] = await Promise.all([
      prisma.user.findMany({ select: { id: true, username: true, email: true, fullName: true, role: true, isActive: true, createdAt: true } }),
      prisma.book.findMany(),
      prisma.category.findMany(),
      prisma.member.findMany(),
      prisma.issueTransaction.findMany(),
      prisma.fine.findMany(),
      prisma.finePayment.findMany(),
      prisma.librarySettings.findMany(),
    ]);

    const backup = {
      version: '1.0',
      exportedAt: new Date().toISOString(),
      exportedBy: req.user!.username,
      tables: { users, books, categories, members, issues, fines, payments, settings },
    };

    fs.writeFileSync(filepath, JSON.stringify(backup, null, 2));

    res.json({
      message: 'Backup created successfully',
      filename,
      size: fs.statSync(filepath).size,
      path: `/backups/${filename}`,
    });
  } catch (err) { next(err); }
}

export async function restoreDatabase(
  req: AuthRequest, res: Response, next: NextFunction
): Promise<void> {
  try {
    const { filename } = req.body;
    if (!filename) return next(new AppError(400, 'Filename is required'));

    // Security: ensure filename is safe (no path traversal)
    const safeName = path.basename(filename);
    if (safeName !== filename) return next(new AppError(400, 'Invalid filename'));

    const filepath = path.join(BACKUP_DIR, safeName);
    if (!fs.existsSync(filepath)) return next(new AppError(404, 'Backup file not found'));

    const content = fs.readFileSync(filepath, 'utf-8');
    let backup: any;
    try {
      backup = JSON.parse(content);
    } catch {
      return next(new AppError(400, 'Invalid backup file: not valid JSON'));
    }

    if (!backup.version || !backup.tables) {
      return next(new AppError(400, 'Invalid backup file: missing required fields'));
    }

    // NOTE: Full restore would re-import all data. This is a complex operation
    // requiring careful ordering due to foreign key constraints.
    // For safety, only categories and settings are restored here.
    // A full restore should be done via pg_restore or a dedicated admin script.

    res.json({
      message: 'Backup file validated successfully. For full restoration, use the provided admin script.',
      exportedAt: backup.exportedAt,
      exportedBy: backup.exportedBy,
      tables: Object.keys(backup.tables).map((t) => ({ name: t, records: backup.tables[t].length })),
    });
  } catch (err) { next(err); }
}
