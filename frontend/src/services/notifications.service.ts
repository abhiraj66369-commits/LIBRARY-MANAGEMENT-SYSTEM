import api from './api';
import type { NotificationItem } from '../types';

export const notificationsService = {
  async getAll(): Promise<NotificationItem[]> {
    const res = await api.get('/notifications');
    return res.data;
  },

  async markAsRead(id: string): Promise<void> {
    await api.patch(`/notifications/${id}/read`);
  },

  async markAllAsRead(): Promise<void> {
    await api.patch('/notifications/mark-all-read');
  },
};
