import { Router } from 'express';
import {
  getEngineStatus,
  compileEngine,
  executeConcept,
  runCppTests,
  getSourceCode,
  getEngineFiles,
  syncSupabaseToCsv,
} from '../controllers/cppEngine.controller';
import { authenticate } from '../middleware/auth';

export const cppRouter = Router();

// Public/authenticated access
cppRouter.use(authenticate);

cppRouter.get('/status', getEngineStatus);
cppRouter.post('/compile', compileEngine);
cppRouter.post('/execute', executeConcept);
cppRouter.post('/tests', runCppTests);
cppRouter.get('/source-code', getSourceCode);
cppRouter.get('/files', getEngineFiles);
cppRouter.post('/sync-db', syncSupabaseToCsv);

