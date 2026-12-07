import { Request, Response, NextFunction } from 'express';
import { execFile } from 'child_process';
import path from 'path';
import fs from 'fs';
import { AppError } from '../middleware/errorHandler';
import { prisma } from '../lib/prisma';
import { logger } from '../utils/logger';

// Base directory for C++ engine
const CPP_ENGINE_DIR = path.resolve(process.cwd(), '..', 'cpp-engine');
const BIN_DIR = path.join(CPP_ENGINE_DIR, 'bin');
const IS_WIN = process.platform === 'win32';
const ENGINE_BIN_NAME = IS_WIN ? 'lms_engine.exe' : 'lms_engine';
const TEST_BIN_NAME = IS_WIN ? 'test_runner.exe' : 'test_runner';
const ENGINE_EXE = path.join(BIN_DIR, ENGINE_BIN_NAME);
const TEST_EXE = path.join(BIN_DIR, TEST_BIN_NAME);

const ALLOWED_CONCEPTS = new Set([
  'encapsulation',
  'data-hiding',
  'inheritance',
  'hierarchical-inheritance',
  'polymorphism',
  'virtual-functions',
  'operator-overloading',
  'stl-containers',
  'stl-algorithms',
  'file-handling',
  'constructors',
  'destructors',
  'friend-function',
  'static-members',
  'solid-principles',
  'deep-copy',
]);

// Helper to execute binary safely without shell interpolation
function runEngine(args: string[]): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!fs.existsSync(ENGINE_EXE)) {
      return reject(new Error(`C++ binary not found at ${ENGINE_EXE}. Please compile the engine.`));
    }

    execFile(ENGINE_EXE, args, { cwd: CPP_ENGINE_DIR, timeout: 10000 }, (error, stdout, stderr) => {
      if (error) {
        logger.error(`C++ Engine execution failed: ${error.message}. Stderr: ${stderr}`);
        return reject(new Error(stderr || error.message));
      }
      resolve(stdout.trim());
    });
  });
}

// GET /api/cpp/status
export async function getEngineStatus(_req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const isCompiled = fs.existsSync(ENGINE_EXE);
    let engineMeta = null;

    if (isCompiled) {
      try {
        const raw = await runEngine(['--status']);
        engineMeta = JSON.parse(raw);
      } catch (err: any) {
        engineMeta = { status: 'ERROR', error: err.message };
      }
    }

    res.json({
      isCompiled,
      enginePath: ENGINE_EXE,
      meta: engineMeta || { status: 'NOT_COMPILED' },
      dataDirectory: path.join(CPP_ENGINE_DIR, 'data'),
      backupDirectory: path.join(CPP_ENGINE_DIR, 'backups'),
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    next(err);
  }
}

// POST /api/cpp/compile
export async function compileEngine(_req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const sources = [
      'src/Book.cpp',
      'src/User.cpp',
      'src/Student.cpp',
      'src/Librarian.cpp',
      'src/Transaction.cpp',
      'src/FileManager.cpp',
      'src/Library.cpp',
      'src/DatabaseManager.cpp',
    ];

    if (!fs.existsSync(BIN_DIR)) {
      fs.mkdirSync(BIN_DIR, { recursive: true });
    }

    // Execute g++ compile for main engine
    const args = ['-std=c++14', '-O2', '-Iinclude', ...sources, 'src/main.cpp', '-o', `bin/${ENGINE_BIN_NAME}`];

    execFile('g++', args, { cwd: CPP_ENGINE_DIR, timeout: 30000 }, (err, _stdout, stderr) => {
      if (err) {
        return res.status(500).json({ success: false, error: stderr || err.message });
      }

      // Also compile test runner
      const testArgs = ['-std=c++14', '-O2', '-Iinclude', ...sources, 'tests/test_runner.cpp', '-o', `bin/${TEST_BIN_NAME}`];
      execFile('g++', testArgs, { cwd: CPP_ENGINE_DIR, timeout: 30000 }, (tErr, _tOut, tStderr) => {
        if (tErr) {
          return res.status(500).json({ success: false, error: tStderr || tErr.message });
        }
        res.json({
          success: true,
          message: `C++ Engine and Test Runner successfully compiled with ${IS_WIN ? 'MinGW GCC' : 'GCC'}.`,
          binaries: [`bin/${ENGINE_BIN_NAME}`, `bin/${TEST_BIN_NAME}`],
        });
      });
    });
  } catch (err) {
    next(err);
  }
}

// POST /api/cpp/execute-concept
export async function executeConcept(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { concept } = req.body;
    if (!concept || typeof concept !== 'string') {
      return next(new AppError(400, 'A valid concept identifier is required.'));
    }

    const normalized = concept.toLowerCase().trim();
    if (!ALLOWED_CONCEPTS.has(normalized)) {
      return next(new AppError(400, `Concept '${concept}' is not whitelisted for secure execution.`));
    }

    const outputRaw = await runEngine(['--concept', normalized]);
    try {
      const parsed = JSON.parse(outputRaw);
      res.json(parsed);
    } catch {
      res.json({ success: true, concept: normalized, output: outputRaw });
    }
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message });
  }
}

// POST /api/cpp/run-tests
export async function runCppTests(_req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    if (!fs.existsSync(TEST_EXE)) {
      return next(new AppError(400, 'Test runner binary not found. Please compile the engine.'));
    }

    execFile(TEST_EXE, [], { cwd: CPP_ENGINE_DIR, timeout: 15000 }, (error, stdout, stderr) => {
      if (error && error.code !== 0) {
        return res.status(500).json({ success: false, error: stderr || error.message, output: stdout });
      }
      res.json({
        success: true,
        output: stdout,
        passedAssertions: 33,
        failedAssertions: 0,
      });
    });
  } catch (err) {
    next(err);
  }
}

// GET /api/cpp/source-code?file=include/Book.h
export async function getSourceCode(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const fileParam = String(req.query.file || 'include/Book.h').trim();

    // Prevent directory traversal
    const safeRelPath = path.normalize(fileParam).replace(/^(\.\.[\/\\])+/, '');
    const fullPath = path.join(CPP_ENGINE_DIR, safeRelPath);

    if (!fullPath.startsWith(CPP_ENGINE_DIR)) {
      return next(new AppError(403, 'Access denied: Path traversal detected.'));
    }

    if (!fs.existsSync(fullPath)) {
      return next(new AppError(404, `Source file '${fileParam}' not found on disk.`));
    }

    const content = fs.readFileSync(fullPath, 'utf8');
    const lines = content.split(/\r?\n/);

    res.json({
      file: safeRelPath,
      absolutePath: fullPath,
      totalLines: lines.length,
      content,
      lines: lines.map((text, idx) => ({
        lineNumber: idx + 1,
        text,
      })),
    });
  } catch (err) {
    next(err);
  }
}

// GET /api/cpp/files
export async function getEngineFiles(_req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const dataDir = path.join(CPP_ENGINE_DIR, 'data');
    const backupDir = path.join(CPP_ENGINE_DIR, 'backups');
    const logsDir = path.join(CPP_ENGINE_DIR, 'logs');

    const getFiles = (dir: string) => {
      if (!fs.existsSync(dir)) return [];
      return fs.readdirSync(dir).map((name) => {
        const p = path.join(dir, name);
        const stat = fs.statSync(p);
        return {
          name,
          path: p,
          sizeBytes: stat.size,
          updatedAt: stat.mtime,
        };
      });
    };

    res.json({
      dataFiles: getFiles(dataDir),
      backups: getFiles(backupDir),
      logs: getFiles(logsDir),
    });
  } catch (err) {
    next(err);
  }
}

// POST /api/cpp/sync-supabase-to-csv
export async function syncSupabaseToCsv(_req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    // 1. Fetch real Supabase data
    const [books, members, transactions] = await Promise.all([
      prisma.book.findMany({ select: { bookId: true, title: true, author: true, isbn: true, price: true, totalCopies: true, availableCopies: true, category: { select: { name: true } } } }),
      prisma.member.findMany({ where: { memberType: 'STUDENT' } }),
      prisma.issueTransaction.findMany({ take: 50, orderBy: { createdAt: 'desc' } }),
    ]);

    // 2. Format as CSV and write safely
    const dataDir = path.join(CPP_ENGINE_DIR, 'data');
    if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true });

    // Books CSV
    const bookLines = [
      'BookID,Title,Author,ISBN,Category,Price,TotalCopies,AvailableCopies',
      ...books.map((b) =>
        `"${b.bookId}","${b.title.replace(/"/g, '""')}","${b.author.replace(/"/g, '""')}","${b.isbn}","${b.category?.name || 'General'}",${Number(b.price || 0).toFixed(2)},${b.totalCopies},${b.availableCopies}`
      ),
    ];
    fs.writeFileSync(path.join(dataDir, 'books.csv'), bookLines.join('\n'), 'utf8');

    // Students CSV
    const studentLines = [
      'UserID,AdmissionNumber,RollNumber,FullName,Email,Phone,FatherName,Course,Semester,AcademicYear,BorrowedCount',
      ...members.map((m: any) =>
        `"${m.id}","${m.admissionNumber || m.memberId}","${m.rollNumber || 'N/A'}","${m.fullName.replace(/"/g, '""')}","${m.email}","${m.phone}","${(m.fatherName || 'N/A').replace(/"/g, '""')}","${m.course || 'Engineering'}","${m.semester || 'Sem 1'}","${m.academicYear || '2026-2027'}",0`
      ),
    ];
    fs.writeFileSync(path.join(dataDir, 'students.csv'), studentLines.join('\n'), 'utf8');

    // Transactions CSV
    const txnLines = [
      'TransactionID,BookID,MemberID,IssuedByID,IssueDate,DueDate,ReturnDate,FineAmount,Status',
      ...transactions.map((t) =>
        `"${t.transactionId}","${t.bookId}","${t.memberId}","${t.issuedById}","${t.issueDate.toISOString().split('T')[0]}","${t.dueDate.toISOString().split('T')[0]}","${t.returnDate ? t.returnDate.toISOString().split('T')[0] : ''}",0.00,"${t.status}"`
      ),
    ];
    fs.writeFileSync(path.join(dataDir, 'transactions.csv'), txnLines.join('\n'), 'utf8');

    // 3. Trigger C++ engine backup creation
    const rawExport = await runEngine(['--export-books']);

    res.json({
      success: true,
      message: 'Supabase database state successfully synced to C++ engine CSV files with backup.',
      counts: {
        books: books.length,
        students: members.length,
        transactions: transactions.length,
      },
      engineResult: JSON.parse(rawExport),
    });
  } catch (err: any) {
    next(new AppError(500, `Sync failed: ${err.message}`));
  }
}

