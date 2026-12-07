import api from './api';

export const backupService = {
  async listBackups(): Promise<any[]> {
    const res = await api.get('/backup');
    return res.data;
  },

  async createBackup(): Promise<any> {
    const res = await api.post('/backup/create');
    return res.data;
  },

  async restoreBackup(data: any): Promise<any> {
    const res = await api.post('/backup/restore', data);
    return res.data;
  },
};
