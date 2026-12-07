import { Router } from 'express';
import { getReports } from '../controllers/reports.controller';
import { authenticate, authorize } from '../middleware/auth';

export const reportsRouter = Router();
reportsRouter.use(authenticate, authorize('ADMIN', 'LIBRARIAN'));

reportsRouter.get('/:type', getReports);
