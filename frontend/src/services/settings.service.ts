import api from './api';
import type { LibrarySettings } from '../types';

export const settingsService = {
  async getSettings(): Promise<LibrarySettings> {
    const res = await api.get('/settings');
    return res.data;
  },

  async updateSettings(data: Partial<LibrarySettings>): Promise<LibrarySettings> {
    const res = await api.put('/settings', data);
    return res.data;
  },
};
