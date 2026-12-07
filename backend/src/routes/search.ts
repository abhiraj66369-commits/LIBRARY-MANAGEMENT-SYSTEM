import { Router } from 'express';
import { globalSearch } from '../controllers/search.controller';
import { authenticate } from '../middleware/auth';

export const searchRouter = Router();
searchRouter.use(authenticate);
searchRouter.get('/', globalSearch);
