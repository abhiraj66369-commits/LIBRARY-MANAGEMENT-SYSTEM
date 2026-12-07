import api from './api';
import type { ApiResponse } from '../types';

export interface DashboardStatsResponse {
  totalBooks: number;
  totalMembers: number;
  booksIssued: number;
  booksReturned: number;
  pendingFines: number;
  newBooksThisWeek: number;
  newMembersThisWeek: number;
  issuedToday: number;
  returnedToday: number;
}

export interface ChartMonthData {
  month: string;
  issued: number;
  returned: number;
}

export interface CategoryDistributionResponse {
  total: number;
  categories: Array<{
    name: string;
    count: number;
    color: string;
    percentage: number;
  }>;
}

export const dashboardService = {
  async getStats(): Promise<DashboardStatsResponse> {
    const res = await api.get('/dashboard/stats');
    return res.data;
  },

  async getChartData(): Promise<ChartMonthData[]> {
    try {
      const res = await api.get('/dashboard/charts/issue-return');
      return res.data;
    } catch {
      const res = await api.get('/dashboard/issue-return-chart');
      return res.data;
    }
  },

  async getCategoryDistribution(): Promise<CategoryDistributionResponse> {
    try {
      const res = await api.get('/dashboard/charts/categories');
      return res.data;
    } catch {
      const res = await api.get('/dashboard/category-distribution');
      return res.data;
    }
  },

  async getRecentTransactions(): Promise<any[]> {
    const res = await api.get('/dashboard/recent-transactions');
    return res.data;
  },

  async getTopBooks(): Promise<any[]> {
    const res = await api.get('/dashboard/top-books');
    return res.data;
  },

  async getOverdueBooks(): Promise<any[]> {
    try {
      const res = await api.get('/dashboard/overdue');
      return res.data;
    } catch {
      const res = await api.get('/dashboard/overdue-books');
      return res.data;
    }
  },
};
