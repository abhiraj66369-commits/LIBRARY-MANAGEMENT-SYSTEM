import React, { useState, useEffect } from 'react';
import {
  FileSpreadsheet,
  Download,
  Calendar,
  BookOpen,
  Users,
  RotateCcw,
  Receipt,
  TrendingUp,
} from 'lucide-react';
import { reportsService, type ReportType } from '../../services/reports.service';
import { TableSkeleton } from '../../components/ui/LoadingSkeleton';
import toast from 'react-hot-toast';

export const ReportsPage: React.FC = () => {
  const [reportType, setReportType] = useState<ReportType>('books-inventory');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [reportData, setReportData] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  const fetchReport = async () => {
    setLoading(true);
    try {
      const data = await reportsService.getReport(reportType, {
        from: fromDate || undefined,
        to: toDate || undefined,
      });
      setReportData(data);
    } catch {
      toast.error('Failed to load report data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReport();
  }, [reportType]);

  const exportReportCsv = () => {
    if (!reportData || reportData.length === 0) {
      toast.error('No data to export');
      return;
    }
    const headers = Object.keys(reportData[0]).filter((k) => typeof reportData[0][k] !== 'object');
    const rows = reportData.map((item) =>
      headers.map((h) => `"${String(item[h] ?? '').replace(/"/g, '""')}"`).join(',')
    );
    const csvContent = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${reportType}_report_${new Date().toISOString().split('T')[0]}.csv`;
    link.click();
    toast.success('Report downloaded as CSV');
  };

  const reportTabs = [
    { type: 'books-inventory', label: 'Books Inventory', icon: BookOpen },
    { type: 'issue-return', label: 'Circulation Log', icon: RotateCcw },
    { type: 'overdue', label: 'Overdue Loans', icon: Calendar },
    { type: 'fine-collection', label: 'Fine Collections', icon: Receipt },
    { type: 'popular-books', label: 'Most Borrowed', icon: TrendingUp },
    { type: 'member-activity', label: 'Patron Activity', icon: Users },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
            Library Reports & Audit Logs
          </h2>
          <p className="text-xs text-slate-500">
            Generate and export operational records and financial statements
          </p>
        </div>
        <button
          onClick={exportReportCsv}
          className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm hover:bg-indigo-500 transition shadow-indigo-600/20"
        >
          <Download className="h-4 w-4" /> Export CSV
        </button>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 dark:border-slate-800 pb-2">
        {reportTabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = reportType === tab.type;
          return (
            <button
              key={tab.type}
              onClick={() => setReportType(tab.type as ReportType)}
              className={`flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                isActive
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'bg-white text-slate-600 hover:bg-slate-100 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800'
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Date Filter Bar */}
      <div className="flex flex-wrap items-center gap-4 rounded-2xl bg-white p-4 shadow-sm border border-slate-100 dark:bg-slate-900 dark:border-slate-800 text-xs">
        <div className="flex items-center gap-2">
          <span className="text-slate-500">From:</span>
          <input
            type="date"
            value={fromDate}
            onChange={(e) => setFromDate(e.target.value)}
            className="rounded-xl border border-slate-200 bg-slate-50/50 py-1.5 px-3 text-xs focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          />
        </div>
        <div className="flex items-center gap-2">
          <span className="text-slate-500">To:</span>
          <input
            type="date"
            value={toDate}
            onChange={(e) => setToDate(e.target.value)}
            className="rounded-xl border border-slate-200 bg-slate-50/50 py-1.5 px-3 text-xs focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
          />
        </div>
        <button
          onClick={fetchReport}
          className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-1.5 font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
        >
          Apply Filter
        </button>
      </div>

      {/* Report Data Preview Table */}
      <div className="rounded-2xl bg-white shadow-sm border border-slate-100 dark:bg-slate-900 dark:border-slate-800 overflow-hidden">
        {loading ? (
          <TableSkeleton rows={8} cols={5} />
        ) : reportData.length === 0 ? (
          <div className="p-12 text-center text-xs text-slate-400">
            No records found for this report and date range.
          </div>
        ) : (
          <div className="overflow-x-auto max-h-[500px]">
            <table className="w-full text-left text-xs">
              <thead className="sticky top-0 bg-slate-50 text-[11px] font-semibold uppercase text-slate-400 dark:bg-slate-800/80">
                <tr>
                  {Object.keys(reportData[0])
                    .filter((k) => typeof reportData[0][k] !== 'object')
                    .map((header) => (
                      <th key={header} className="py-3 px-4 capitalize">
                        {header}
                      </th>
                    ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {reportData.map((row, idx) => (
                  <tr key={idx} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40">
                    {Object.keys(row)
                      .filter((k) => typeof row[k] !== 'object')
                      .map((k) => (
                        <td key={k} className="py-3 px-4 text-slate-700 dark:text-slate-300">
                          {String(row[k] ?? '-')}
                        </td>
                      ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
