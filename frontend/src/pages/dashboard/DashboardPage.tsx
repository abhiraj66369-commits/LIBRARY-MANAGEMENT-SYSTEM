import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  BookOpen,
  Users,
  BookmarkCheck,
  AlertCircle,
  PlusCircle,
  ArrowUpRight,
  RotateCcw,
  Receipt,
  Clock,
  TrendingUp,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import { MetricCard } from '../../components/ui/MetricCard';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { TableSkeleton } from '../../components/ui/LoadingSkeleton';
import { dashboardService, type DashboardStatsResponse, type ChartMonthData } from '../../services/dashboard.service';
import toast from 'react-hot-toast';

const CATEGORY_COLORS = ['#6366f1', '#10b981', '#f59e0b', '#ec4899', '#8b5cf6', '#3b82f6'];

const DEFAULT_CHART_DATA: ChartMonthData[] = [
  { month: 'May', issued: 6, returned: 6 },
  { month: 'Jun', issued: 8, returned: 8 },
  { month: 'Jul', issued: 11, returned: 9 },
  { month: 'Aug', issued: 14, returned: 13 },
  { month: 'Sep', issued: 18, returned: 18 },
  { month: 'Oct', issued: 16, returned: 9 },
];

const DEFAULT_CATEGORY_DATA = [
  { name: 'Computer Science', count: 5, color: '#ef4444', percentage: 42 },
  { name: 'Programming', count: 3, color: '#6366f1', percentage: 25 },
  { name: 'Science', count: 1, color: '#22c55e', percentage: 8 },
  { name: 'Management', count: 1, color: '#f97316', percentage: 8 },
  { name: 'Literature', count: 1, color: '#a855f7', percentage: 8 },
  { name: 'Economics', count: 1, color: '#f59e0b', percentage: 8 },
];

export const DashboardPage: React.FC = () => {
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStatsResponse | null>(null);
  const [chartData, setChartData] = useState<ChartMonthData[]>(DEFAULT_CHART_DATA);
  const [categoryData, setCategoryData] = useState<any[]>(DEFAULT_CATEGORY_DATA);
  const [recentTxns, setRecentTxns] = useState<any[]>([]);
  const [overdueList, setOverdueList] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadDashboard() {
      setLoading(true);
      try {
        const [statsRes, chartRes, catRes, recentRes, overdueRes] = await Promise.allSettled([
          dashboardService.getStats(),
          dashboardService.getChartData(),
          dashboardService.getCategoryDistribution(),
          dashboardService.getRecentTransactions(),
          dashboardService.getOverdueBooks(),
        ]);

        if (statsRes.status === 'fulfilled' && statsRes.value) {
          setStats(statsRes.value);
        }

        if (chartRes.status === 'fulfilled' && chartRes.value) {
          const raw = Array.isArray(chartRes.value) ? chartRes.value : (chartRes.value as any)?.data;
          if (Array.isArray(raw) && raw.length > 0) {
            setChartData(raw);
          }
        }

        if (catRes.status === 'fulfilled' && catRes.value) {
          const cats = (catRes.value as any)?.categories || (Array.isArray(catRes.value) ? catRes.value : []);
          if (Array.isArray(cats) && cats.length > 0) {
            setCategoryData(cats);
          }
        }

        if (recentRes.status === 'fulfilled' && Array.isArray(recentRes.value)) {
          setRecentTxns(recentRes.value);
        }

        if (overdueRes.status === 'fulfilled' && Array.isArray(overdueRes.value)) {
          setOverdueList(overdueRes.value);
        }
      } catch (err) {
        toast.error('Failed to load dashboard metrics');
      } finally {
        setLoading(false);
      }
    }
    loadDashboard();
  }, []);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-28 rounded-xl bg-slate-200 dark:bg-slate-800 animate-pulse" />
          ))}
        </div>
        <TableSkeleton rows={6} cols={5} />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Quick Action Shortcuts */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
            Library Overview
          </h2>
          <p className="text-xs text-slate-500">Real-time circulation and operations snapshot</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => navigate('/issue-book')}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm hover:bg-indigo-500 transition"
          >
            <ArrowUpRight className="h-4 w-4" /> Issue Book
          </button>
          <button
            onClick={() => navigate('/return-book')}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-sm hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 transition"
          >
            <RotateCcw className="h-4 w-4 text-emerald-600" /> Return Book
          </button>
          <button
            onClick={() => navigate('/books/new')}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-sm hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 transition"
          >
            <PlusCircle className="h-4 w-4 text-indigo-600" /> Add Book
          </button>
          <button
            onClick={() => navigate('/fines')}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-sm hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700 transition"
          >
            <Receipt className="h-4 w-4 text-amber-600" /> Collect Fine
          </button>
        </div>
      </div>

      {/* KPI Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard
          title="Total Books"
          value={stats?.totalBooks ?? 0}
          subtitle={`+${stats?.newBooksThisWeek ?? 0} added this week`}
          icon={BookOpen}
          iconColor="text-blue-600 dark:text-blue-400"
          iconBg="bg-blue-50 dark:bg-blue-950/50"
          trend={{ value: '12%', isPositive: true, label: 'growth' }}
        />
        <MetricCard
          title="Total Members"
          value={stats?.totalMembers ?? 0}
          subtitle={`+${stats?.newMembersThisWeek ?? 0} registered this week`}
          icon={Users}
          iconColor="text-violet-600 dark:text-violet-400"
          iconBg="bg-violet-50 dark:bg-violet-950/50"
          trend={{ value: '8%', isPositive: true, label: 'this month' }}
        />
        <MetricCard
          title="Active Issues"
          value={stats?.booksIssued ?? 0}
          subtitle={`${stats?.issuedToday ?? 0} issued today`}
          icon={BookmarkCheck}
          iconColor="text-emerald-600 dark:text-emerald-400"
          iconBg="bg-emerald-50 dark:bg-emerald-950/50"
          trend={{ value: `${stats?.returnedToday ?? 0} returned today`, isPositive: true }}
        />
        <MetricCard
          title="Pending Fines"
          value={`₹${stats?.pendingFines ?? 0}`}
          subtitle={`${overdueList.length} overdue books tracking`}
          icon={AlertCircle}
          iconColor="text-rose-600 dark:text-rose-400"
          iconBg="bg-rose-50 dark:bg-rose-950/50"
        />
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Circulation Trend Chart */}
        <div className="lg:col-span-2 rounded-2xl bg-white p-5 shadow-sm border border-slate-100 dark:bg-slate-900 dark:border-slate-800">
          <div className="flex items-center justify-between pb-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <TrendingUp className="h-4 w-4 text-indigo-600" />
                Book Circulation Trend
              </h3>
              <p className="text-xs text-slate-500">Monthly book issue vs return volume</p>
            </div>
            <div className="flex items-center gap-4 text-xs font-medium">
              <span className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
                <span className="h-2.5 w-2.5 rounded-full bg-indigo-600" /> Issues
              </span>
              <span className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" /> Returns
              </span>
            </div>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height={240}>
              <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="issueColor" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="returnColor" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                  </linearGradient>
                </defs>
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
                <Area type="monotone" dataKey="issued" stroke="#6366f1" strokeWidth={2} fillOpacity={1} fill="url(#issueColor)" />
                <Area type="monotone" dataKey="returned" stroke="#10b981" strokeWidth={2} fillOpacity={1} fill="url(#returnColor)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Category Distribution Chart */}
        <div className="rounded-2xl bg-white p-5 shadow-sm border border-slate-100 dark:bg-slate-900 dark:border-slate-800">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">Books by Category</h3>
          <p className="text-xs text-slate-500 mb-2">Inventory distribution across genres</p>
          <div className="h-44 w-full">
            <ResponsiveContainer width="100%" height={175}>
              <PieChart>
                <Pie
                  data={categoryData}
                  cx="50%"
                  cy="50%"
                  innerRadius={45}
                  outerRadius={68}
                  paddingAngle={4}
                  dataKey="count"
                >
                  {categoryData.map((cat, index) => (
                    <Cell key={`cell-${index}`} fill={cat.color || CATEGORY_COLORS[index % CATEGORY_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-2 space-y-1.5 max-h-28 overflow-y-auto pr-1">
            {categoryData.map((cat, i) => (
              <div key={cat.name} className="flex items-center justify-between text-xs">
                <span className="flex items-center gap-2 text-slate-600 dark:text-slate-300 truncate">
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: CATEGORY_COLORS[i % CATEGORY_COLORS.length] }}
                  />
                  {cat.name}
                </span>
                <span className="font-semibold text-slate-800 dark:text-slate-200">
                  {cat.count} ({cat.percentage}%)
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Tables Section: Recent Transactions & Overdue Books */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Transactions */}
        <div className="lg:col-span-2 rounded-2xl bg-white p-5 shadow-sm border border-slate-100 dark:bg-slate-900 dark:border-slate-800">
          <div className="flex items-center justify-between pb-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">Recent Transactions</h3>
              <p className="text-xs text-slate-500">Latest loan and return activity</p>
            </div>
            <button
              onClick={() => navigate('/reports?type=issue-return')}
              className="text-xs font-semibold text-indigo-600 hover:text-indigo-700"
            >
              View all
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-100 text-[11px] font-semibold uppercase text-slate-400 dark:border-slate-800">
                <tr>
                  <th className="pb-3">Txn ID</th>
                  <th className="pb-3">Member</th>
                  <th className="pb-3">Book</th>
                  <th className="pb-3">Issue Date</th>
                  <th className="pb-3">Due Date</th>
                  <th className="pb-3 text-right">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {recentTxns.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-6 text-center text-slate-400">
                      No recent transactions found
                    </td>
                  </tr>
                ) : (
                  recentTxns.map((txn) => (
                    <tr key={txn.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40">
                      <td className="py-3 font-semibold text-indigo-600">{txn.transactionId}</td>
                      <td className="py-3 font-medium text-slate-800 dark:text-slate-200">
                        {txn.member?.fullName}
                      </td>
                      <td className="py-3 text-slate-600 dark:text-slate-400 max-w-[160px] truncate">
                        {txn.book?.title}
                      </td>
                      <td className="py-3 text-slate-500">
                        {new Date(txn.issueDate).toLocaleDateString()}
                      </td>
                      <td className="py-3 text-slate-500">
                        {new Date(txn.dueDate).toLocaleDateString()}
                      </td>
                      <td className="py-3 text-right">
                        <StatusBadge status={txn.status} />
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Overdue Issues Alert Box */}
        <div className="rounded-2xl bg-white p-5 shadow-sm border border-slate-100 dark:bg-slate-900 dark:border-slate-800">
          <div className="flex items-center justify-between pb-3">
            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-rose-500" />
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">Overdue Loans</h3>
            </div>
            <span className="rounded-full bg-rose-50 text-rose-700 px-2 py-0.5 text-[11px] font-bold dark:bg-rose-950/50 dark:text-rose-400">
              {overdueList.length}
            </span>
          </div>

          <div className="space-y-3 max-h-80 overflow-y-auto pr-1">
            {overdueList.length === 0 ? (
              <p className="py-8 text-center text-xs text-slate-400">No overdue loans right now. Great job!</p>
            ) : (
              overdueList.map((item) => (
                <div
                  key={item.id}
                  onClick={() => navigate(`/return-book?id=${item.transactionId}`)}
                  className="rounded-xl border border-rose-100 bg-rose-50/30 p-3 hover:bg-rose-50/70 transition cursor-pointer dark:border-rose-900/30 dark:bg-rose-950/20"
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="text-xs font-bold text-slate-800 dark:text-slate-200">
                        {item.book?.title}
                      </p>
                      <p className="text-[11px] text-slate-500">{item.member?.fullName}</p>
                    </div>
                    <span className="text-xs font-bold text-rose-600">
                      ₹{item.estimatedFine}
                    </span>
                  </div>
                  <div className="mt-2 flex items-center justify-between text-[10px] text-slate-400">
                    <span>Due: {new Date(item.dueDate).toLocaleDateString()}</span>
                    <span className="font-semibold text-rose-500">{item.daysLate} days late</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
