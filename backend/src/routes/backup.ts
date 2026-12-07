import { Router } from 'express';
import { backupDatabase, restoreDatabase, listBackups } from '../controllers/backup.controller';
import { authenticate, authorize } from '../middleware/auth';
import { upload } from '../middleware/upload';

export const backupRouter = Router();
backupRouter.use(authenticate, authorize('ADMIN'));

backupRouter.get('/', listBackups);
backupRouter.post('/create', backupDatabase);
backupRouter.post('/restore', restoreDatabase);
