import api from './api';
import type { ApiResponse, IssueTransaction, PaginationResponse } from '../types';

export interface IssueBookPayload {
  bookId: string;
  memberId: string;
  dueDate: string;
  remarks?: string;
}

export const issueService = {
  async issueBook(payload: IssueBookPayload): Promise<IssueTransaction> {
    const res = await api.post<IssueTransaction>('/issues', payload);
    return res.data;
  },

  async getAll(params?: {
    page?: number;
    limit?: number;
    status?: string;
    memberId?: string;
    bookId?: string;
    search?: string;
  }): Promise<PaginationResponse<IssueTransaction>> {
    const res = await api.get<PaginationResponse<IssueTransaction>>('/issues', { params });
    return res.data;
  },

  async getById(id: string): Promise<IssueTransaction> {
    const res = await api.get<IssueTransaction>(`/issues/${id}`);
    return res.data;
  },

  async renew(id: string, additionalDays?: number): Promise<IssueTransaction> {
    const res = await api.patch<IssueTransaction>(`/issues/${id}/renew`, { additionalDays });
    return res.data;
  },
};
