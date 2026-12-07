import api from './api';
import type { Fine, PaginationResponse } from '../types';

export interface FineStatsResponse {
  totalFines: number;
  collectedFines: number;
  pendingFines: number;
  pendingCount: number;
  membersWithFine: number;
  overdueBooks: number;
}

export interface FineFilters {
  page?: number;
  limit?: number;
  status?: string;
  search?: string;
  from?: string;
  to?: string;
}

export const finesService = {
  async getStats(): Promise<FineStatsResponse> {
    const res = await api.get('/fines/stats');
    return res.data;
  },

  async getAll(params?: FineFilters): Promise<PaginationResponse<Fine>> {
    const res = await api.get('/fines', { params });
    return res.data;
  },

  async getById(id: string): Promise<Fine> {
    const res = await api.get(`/fines/${id}`);
    return res.data;
  },

  async recordPayment(fineId: string, data: { amount: number; notes?: string }): Promise<{
    fine: Fine;
    payment: any;
    receiptNo: string;
  }> {
    const res = await api.post(`/fines/${fineId}/pay`, data);
    return res.data;
  },

  async exportCsv(): Promise<Blob> {
    const res = await api.get('/fines/export', { responseType: 'blob' });
    return res.data;
  },
};
