import { api } from './api';

export interface CppEngineStatus {
  isCompiled: boolean;
  enginePath: string;
  meta: {
    status: string;
    engineVersion?: string;
    compiler?: string;
    standard?: string;
    totalBooksCreated?: number;
    totalUsersCreated?: number;
    totalStudentsEnrolled?: number;
    error?: string;
  };
  dataDirectory: string;
  backupDirectory: string;
  timestamp: string;
}

export interface SourceCodeResponse {
  file: string;
  absolutePath: string;
  totalLines: number;
  content: string;
  lines: Array<{
    lineNumber: number;
    text: string;
  }>;
}

export interface TestSuiteResult {
  success: boolean;
  output: string;
  passedAssertions: number;
  failedAssertions: number;
}

export interface ConceptExecutionResult {
  success: boolean;
  concept: string;
  output: string;
  error?: string;
}

export const cppService = {
  async getStatus(): Promise<CppEngineStatus> {
    const res = await api.get('/cpp/status');
    return res.data;
  },

  async compile(): Promise<{ success: boolean; message: string; binaries: string[] }> {
    const res = await api.post('/cpp/compile');
    return res.data;
  },

  async executeConcept(concept: string): Promise<ConceptExecutionResult> {
    const res = await api.post('/cpp/execute', { concept });
    return res.data;
  },

  async runTests(): Promise<TestSuiteResult> {
    const res = await api.post('/cpp/tests');
    return res.data;
  },

  async getSourceCode(file: string): Promise<SourceCodeResponse> {
    const res = await api.get('/cpp/source-code', { params: { file } });
    return res.data;
  },

  async getFiles(): Promise<{
    dataFiles: Array<{ name: string; sizeBytes: number; updatedAt: string }>;
    backups: Array<{ name: string; sizeBytes: number; updatedAt: string }>;
    logs: Array<{ name: string; sizeBytes: number; updatedAt: string }>;
  }> {
    const res = await api.get('/cpp/files');
    return res.data;
  },

  async syncDb(): Promise<{ success: boolean; message: string; counts: any; engineResult: any }> {
    const res = await api.post('/cpp/sync-db');
    return res.data;
  },
};

