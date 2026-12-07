import { Router } from 'express';
import {
  getDashboardStats,
  getIssueReturnChart,
  getCategoryDistribution,
  getRecentTransactions,
  getTopBooks,
  getOverdueBooks,
} from '../controllers/dashboard.controller';
import { authenticate } from '../middleware/auth';

export const dashboardRouter = Router();
dashboardRouter.use(authenticate);

// Primary & alias routes for dashboard analytics
dashboardRouter.get('/stats', getDashboardStats);
dashboardRouter.get('/issue-return-chart', getIssueReturnChart);
dashboardRouter.get('/charts/issue-return', getIssueReturnChart);
dashboardRouter.get('/category-distribution', getCategoryDistribution);
dashboardRouter.get('/charts/categories', getCategoryDistribution);
dashboardRouter.get('/recent-transactions', getRecentTransactions);
dashboardRouter.get('/top-books', getTopBooks);
dashboardRouter.get('/overdue-books', getOverdueBooks);
dashboardRouter.get('/overdue', getOverdueBooks);
