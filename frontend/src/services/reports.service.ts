import api from './api';

export type ReportType =
  | 'books-inventory'
  | 'issue-return'
  | 'overdue'
  | 'fine-collection'
  | 'popular-books'
  | 'member-activity';

export interface ReportFilter {
  from?: string;
  to?: string;
}

export const reportsService = {
  async getReport(type: ReportType, filters?: ReportFilter): Promise<any[]> {
    const res = await api.get(`/reports/${type}`, { params: filters });
    return res.data;
  },
};
