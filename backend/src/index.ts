import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import compression from 'compression';
import path from 'path';
import { rateLimit } from 'express-rate-limit';
import { authRouter } from './routes/auth';
import { booksRouter } from './routes/books';
import { membersRouter } from './routes/members';
import { issueRouter } from './routes/issue';
import { returnRouter } from './routes/return';
import { finesRouter } from './routes/fines';
import { dashboardRouter } from './routes/dashboard';
import { reportsRouter } from './routes/reports';
import { settingsRouter } from './routes/settings';
import { usersRouter } from './routes/users';
import { backupRouter } from './routes/backup';
import { searchRouter } from './routes/search';
import { notificationsRouter } from './routes/notifications';
import { cppRouter } from './routes/cpp';
import { admissionRouter } from './routes/admission';
import { errorHandler } from './middleware/errorHandler';
import { logger } from './utils/logger';

const app = express();
const PORT = process.env.PORT || 5000;

// Trust reverse proxy (Render / Vercel / Nginx) for rate limiting & IP headers
app.set('trust proxy', 1);

// ── Security headers ─────────────────────────────────────────────────────────
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
);

// ── CORS ─────────────────────────────────────────────────────────────────────
const allowedOrigins = (process.env.FRONTEND_URL || 'http://localhost:5173')
  .split(',')
  .map((o) => o.trim().replace(/\/+$/, ''))
  .filter(Boolean);

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin) return callback(null, true);
      const normalizedOrigin = origin.replace(/\/+$/, '');
      if (allowedOrigins.includes(normalizedOrigin) || allowedOrigins.includes('*')) {
        return callback(null, true);
      }
      return callback(new Error(`CORS blocked for origin: ${origin}`));
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);

// ── Body parsing ─────────────────────────────────────────────────────────────
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(compression());

// ── Logging ──────────────────────────────────────────────────────────────────
if (process.env.NODE_ENV !== 'test') {
  app.use(morgan('combined', { stream: { write: (msg) => logger.info(msg.trim()) } }));
}

// ── Static file serving (uploads) ────────────────────────────────────────────
app.use('/uploads', express.static(path.join(process.cwd(), 'uploads')));

// ── Global rate limiter ───────────────────────────────────────────────────────
const globalLimiter = rateLimit({
  windowMs: Number(process.env.RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000,
  max: Number(process.env.RATE_LIMIT_MAX) || 200,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many requests, please try again later.' },
});
app.use(globalLimiter);

// ── Health check ─────────────────────────────────────────────────────────────
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// ── API Routes ───────────────────────────────────────────────────────────────
app.use('/api/auth', authRouter);
app.use('/api/books', booksRouter);
app.use('/api/members', membersRouter);
app.use('/api/issues', issueRouter);
app.use('/api/returns', returnRouter);
app.use('/api/fines', finesRouter);
app.use('/api/dashboard', dashboardRouter);
app.use('/api/reports', reportsRouter);
app.use('/api/settings', settingsRouter);
app.use('/api/users', usersRouter);
app.use('/api/backup', backupRouter);
app.use('/api/search', searchRouter);
app.use('/api/notifications', notificationsRouter);
app.use('/api/cpp', cppRouter);
app.use('/api/admissions', admissionRouter);

// ── 404 handler ──────────────────────────────────────────────────────────────
app.use((_req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

// ── Global error handler ─────────────────────────────────────────────────────
app.use(errorHandler);

// ── Process crash protection ─────────────────────────────────────────────────
process.on('uncaughtException', (err: Error) => {
  logger.error('CRASH GUARD: Uncaught Exception caught:', { message: err.message, stack: err.stack });
});

process.on('unhandledRejection', (reason: any) => {
  logger.error('CRASH GUARD: Unhandled Rejection caught:', { reason });
});

// ── Start server ─────────────────────────────────────────────────────────────
if (process.env.NODE_ENV !== 'test') {
  app.listen(Number(PORT), '0.0.0.0', () => {
    logger.info(`LMS Backend running on port ${PORT} (0.0.0.0)`);
    logger.info(`Environment: ${process.env.NODE_ENV || 'development'}`);
  });
}

export { app };
