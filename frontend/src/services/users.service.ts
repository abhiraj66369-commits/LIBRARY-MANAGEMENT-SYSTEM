import api from './api';
import type { User } from '../types';

export const usersService = {
  async getAll(): Promise<User[]> {
    const res = await api.get('/users');
    return res.data;
  },

  async create(data: Partial<User> & { password: string }): Promise<User> {
    const res = await api.post('/users', data);
    return res.data;
  },

  async update(id: string, data: Partial<User> & { password?: string }): Promise<User> {
    const res = await api.put(`/users/${id}`, data);
    return res.data;
  },

  async delete(id: string): Promise<void> {
    await api.delete(`/users/${id}`);
  },
};
