import api from './api';
import type { BookCondition, IssueTransaction } from '../types';

export interface ReturnLookupResult extends IssueTransaction {
  daysLate: number;
  estimatedFine: number;
  finePerDay: number;
}

export interface ReturnPayload {
  issueId: string;
  condition: BookCondition;
  returnRemarks?: string;
}

export interface ReturnResponse {
  message: string;
  daysLate: number;
  fineAmount: number;
  fine?: any;
}

export const returnService = {
  async lookup(params: { memberId?: string; bookId?: string }): Promise<ReturnLookupResult[]> {
    const res = await api.get('/returns/lookup', { params });
    return res.data;
  },

  async returnBook(payload: ReturnPayload): Promise<ReturnResponse> {
    const res = await api.post('/returns', payload);
    return res.data;
  },
};
