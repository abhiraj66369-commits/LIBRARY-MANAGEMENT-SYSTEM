import React, { useState, useEffect } from 'react';
import {
  TrendingUp,
  BarChart2,
  PieChart as PieIcon,
  BookOpen,
  Users,
  Calendar,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import { dashboardService } from '../../services/dashboard.service';
import { reportsService } from '../../services/reports.service';
import { TableSkeleton } from '../../components/ui/LoadingSkeleton';

const COLORS = ['#6366f1', '#10b981', '#f59e0b', '#ec4899', '#8b5cf6', '#3b82f6'];

export const AnalyticsPage: React.FC = () => {
  const [chartData, setChartData] = useState<any[]>([]);
  const [categoryData, setCategoryData] = useState<any[]>([]);
  const [popularBooks, setPopularBooks] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadAnalytics() {
      setLoading(true);
      try {
        const [circRes, catRes, popRes] = await Promise.all([
          dashboardService.getChartData(),
          dashboardService.getCategoryDistribution(),
          reportsService.getReport('popular-books'),
        ]);
        setChartData(circRes);
        setCategoryData(catRes.categories || []);
        setPopularBooks(popRes.slice(0, 5));
      } catch {
        // error handling
      } finally {
        setLoading(false);
      }
    }
    loadAnalytics();
  }, []);

  if (loading) {
    return <TableSkeleton rows={6} cols={4} />;
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
          Circulation Analytics
        </h2>
        <p className="text-xs text-slate-500">
          In-depth borrow patterns, collection utilization, and reader retention metrics
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Circulation Volume Bar Chart */}
        <div className="rounded-2xl bg-white p-5 shadow-sm border border-slate-100 dark:bg-slate-900 dark:border-slate-800">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-1">
            Monthly Borrowing vs Returns
          </h3>
          <p className="text-xs text-slate-500 mb-4">Volume distribution across the past 7 months</p>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height={240}>
              <BarChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#334155" opacity={0.3} />
                <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} axisLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#1e293b',
                    borderColor: '#334155',
                    borderRadius: '8px',
                    color: '#fff',
                    fontSize: '12px',
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '10px' }} />
                <Bar dataKey="issued" name="Issued" fill="#6366f1" radius={[4, 4, 0, 0]} />
                <Bar dataKey="returned" name="Returned" fill="#10b981" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Category Share Donut */}
        <div className="rounded-2xl bg-white p-5 shadow-sm border border-slate-100 dark:bg-slate-900 dark:border-slate-800">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-1">
            Genre & Subject Distribution
          </h3>
          <p className="text-xs text-slate-500 mb-4">Stock composition across academic departments</p>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height={240}>
              <PieChart>
                <Pie
                  data={categoryData}
                  cx="50%"
                  cy="50%"
                  innerRadius={55}
                  outerRadius={85}
                  paddingAngle={5}
                  dataKey="count"
                >
                  {categoryData.map((_, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: '11px' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Top 5 Most Borrowed Books */}
      <div className="rounded-2xl bg-white p-5 shadow-sm border border-slate-100 dark:bg-slate-900 dark:border-slate-800">
        <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-1">
          Top 5 Most Circulated Titles
        </h3>
        <p className="text-xs text-slate-500 mb-4">High-demand volumes requiring inventory replication</p>

        <div className="space-y-3">
          {popularBooks.map((book, idx) => (
            <div
              key={idx}
              className="flex items-center justify-between p-3 rounded-xl border border-slate-100 bg-slate-50/50 dark:border-slate-800 dark:bg-slate-800/40"
            >
              <div className="flex items-center gap-3">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-600/10 text-indigo-600 font-bold text-xs">
                  #{idx + 1}
                </span>
                <div>
                  <p className="text-xs font-bold text-slate-900 dark:text-white">{book.title}</p>
                  <p className="text-[11px] text-slate-500">by {book.author}</p>
                </div>
              </div>
              <span className="text-xs font-bold text-indigo-600 bg-indigo-50 dark:bg-indigo-950/50 px-3 py-1 rounded-lg">
                {book.issueCount} total checkouts
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
