import api from './api';
import type { ApiResponse, Member, PaginationResponse } from '../types';

export interface MemberFilters {
  page?: number;
  limit?: number;
  search?: string;
  status?: string;
  tier?: string;
}

export const membersService = {
  async getAll(params?: MemberFilters): Promise<PaginationResponse<Member>> {
    const res = await api.get<PaginationResponse<Member>>('/members', { params });
    return res.data;
  },

  async getById(id: string): Promise<Member> {
    const res = await api.get<Member>(`/members/${id}`);
    return res.data;
  },

  async create(formData: FormData): Promise<Member> {
    const res = await api.post<Member>('/members', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return res.data;
  },

  async update(id: string, formData: FormData): Promise<Member> {
    const res = await api.put<Member>(`/members/${id}`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return res.data;
  },

  async toggleStatus(id: string, status: string): Promise<Member> {
    const res = await api.patch<Member>(`/members/${id}/status`, { status });
    return res.data;
  },

  async delete(id: string): Promise<void> {
    await api.delete(`/members/${id}`);
  },

  async exportCsv(): Promise<Blob> {
    const res = await api.get('/members/export/csv', { responseType: 'blob' });
    return res.data;
  },
};
