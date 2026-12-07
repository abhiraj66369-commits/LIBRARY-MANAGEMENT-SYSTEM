import { Router } from 'express';
import { getSettings, updateSettings } from '../controllers/settings.controller';
import { authenticate, authorize } from '../middleware/auth';

export const settingsRouter = Router();
settingsRouter.use(authenticate);

settingsRouter.get('/', getSettings);
settingsRouter.put('/', authorize('ADMIN'), updateSettings);
