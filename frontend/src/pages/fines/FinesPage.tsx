import React, { useState, useEffect } from 'react';
import {
  Download,
  Search,
  Filter,
  Receipt,
  DollarSign,
  AlertCircle,
  CheckCircle,
  Users,
  Eye,
  CreditCard,
} from 'lucide-react';
import { finesService, type FineStatsResponse } from '../../services/fines.service';
import type { Fine } from '../../types';
import { MetricCard } from '../../components/ui/MetricCard';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { Modal } from '../../components/ui/Modal';
import { TableSkeleton } from '../../components/ui/LoadingSkeleton';
import { useDebounce } from '../../hooks/useDebounce';
import { useAuth } from '../../context/AuthContext';
import toast from 'react-hot-toast';

export const FinesPage: React.FC = () => {
  const { isLibrarianOrAdmin } = useAuth();
  const [stats, setStats] = useState<FineStatsResponse | null>(null);
  const [fines, setFines] = useState<Fine[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);

  // Filters
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const debouncedSearch = useDebounce(search, 300);

  // Payment Modal State
  const [selectedFine, setSelectedFine] = useState<Fine | null>(null);
  const [paymentAmount, setPaymentAmount] = useState('');
  const [paymentNotes, setPaymentNotes] = useState('');
  const [isSubmittingPayment, setIsSubmittingPayment] = useState(false);
  const [receiptResult, setReceiptResult] = useState<{ receiptNo: string; amount: number } | null>(null);

  const fetchFinesData = async () => {
    setLoading(true);
    try {
      const [statsRes, finesRes] = await Promise.all([
        finesService.getStats(),
        finesService.getAll({
          page,
          limit: 10,
          search: debouncedSearch,
          status: statusFilter || undefined,
        }),
      ]);
      setStats(statsRes);
      setFines(finesRes.data);
      setTotalPages(finesRes.pagination.totalPages);
    } catch {
      toast.error('Failed to load fine records');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFinesData();
  }, [page, debouncedSearch, statusFilter]);

  const handleOpenPayment = (fine: Fine) => {
    setSelectedFine(fine);
    const balance = Number(fine.amount) - Number(fine.paidAmount);
    setPaymentAmount(balance.toFixed(2));
    setPaymentNotes('');
    setReceiptResult(null);
  };

  const handleProcessPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFine) return;
    const amt = parseFloat(paymentAmount);
    const balance = Number(selectedFine.amount) - Number(selectedFine.paidAmount);

    if (isNaN(amt) || amt <= 0) {
      toast.error('Please enter a valid payment amount');
      return;
    }
    if (amt > balance) {
      toast.error(`Payment cannot exceed outstanding balance of ₹${balance.toFixed(2)}`);
      return;
    }

    setIsSubmittingPayment(true);
    try {
      const res = await finesService.recordPayment(selectedFine.id, {
        amount: amt,
        notes: paymentNotes,
      });
      toast.success(`Payment of ₹${amt} recorded successfully!`);
      setReceiptResult({ receiptNo: res.receiptNo, amount: amt });
      fetchFinesData();
    } catch (err: any) {
      toast.error(err.response?.data?.message || err.response?.data?.error || 'Payment failed');
    } finally {
      setIsSubmittingPayment(false);
    }
  };

  const handleExportCsv = async () => {
    try {
      const blob = await finesService.exportCsv();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `fine_reconciliation_${new Date().toISOString().split('T')[0]}.csv`;
      a.click();
      toast.success('Fines exported to CSV');
    } catch {
      toast.error('Failed to export fines');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header and Actions */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
            Fine Management
          </h2>
          <p className="text-xs text-slate-500">
            Track overdue penalties, record cash/online collections, and issue receipts
          </p>
        </div>
        <button
          onClick={handleExportCsv}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-sm hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
        >
          <Download className="h-4 w-4" /> Export Report
        </button>
      </div>

      {/* Metric Cards matching Reference Spec */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard
          title="Total Penalties"
          value={`₹${stats?.totalFines ?? 0}`}
          subtitle="Cumulative accrued fines"
          icon={Receipt}
          iconColor="text-indigo-600 dark:text-indigo-400"
          iconBg="bg-indigo-50 dark:bg-indigo-950/50"
        />
        <MetricCard
          title="Collected Fines"
          value={`₹${stats?.collectedFines ?? 0}`}
          subtitle="Reconciled collections"
          icon={CheckCircle}
          iconColor="text-emerald-600 dark:text-emerald-400"
          iconBg="bg-emerald-50 dark:bg-emerald-950/50"
        />
        <MetricCard
          title="Pending Dues"
          value={`₹${stats?.pendingFines ?? 0}`}
          subtitle={`${stats?.pendingCount ?? 0} unpaid notices`}
          icon={AlertCircle}
          iconColor="text-rose-600 dark:text-rose-400"
          iconBg="bg-rose-50 dark:bg-rose-950/50"
        />
        <MetricCard
          title="Members with Fines"
          value={stats?.membersWithFine ?? 0}
          subtitle={`${stats?.overdueBooks ?? 0} overdue loans in queue`}
          icon={Users}
          iconColor="text-amber-600 dark:text-amber-400"
          iconBg="bg-amber-50 dark:bg-amber-950/50"
        />
      </div>

      {/* Filter and Search Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-white p-4 shadow-sm border border-slate-100 dark:bg-slate-900 dark:border-slate-800">
        <div className="relative flex-1 min-w-[240px] max-w-md">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search by Fine ID, Member Name, or Book Title..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            className="w-full rounded-xl border border-slate-200 bg-slate-50/50 py-2 pl-9 pr-3 text-xs text-slate-800 placeholder-slate-400 focus:border-indigo-500 focus:bg-white dark:focus:bg-slate-800 focus:outline-none dark:border-slate-800 dark:bg-slate-800 dark:text-white"
          />
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <Filter className="h-4 w-4 text-slate-400" />
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              className="rounded-xl border border-slate-200 bg-slate-50/50 py-2 px-3 text-xs font-medium text-slate-700 focus:border-indigo-500 focus:outline-none dark:border-slate-800 dark:bg-slate-800 dark:text-slate-200"
            >
              <option value="">All Statuses</option>
              <option value="PENDING">Pending</option>
              <option value="PARTIAL">Partial</option>
              <option value="PAID">Paid</option>
              <option value="WAIVED">Waived</option>
            </select>
          </div>
        </div>
      </div>

      {/* Fines Table */}
      <div className="rounded-2xl bg-white shadow-sm border border-slate-100 dark:bg-slate-900 dark:border-slate-800 overflow-hidden">
        {loading ? (
          <TableSkeleton rows={8} cols={7} />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-100 bg-slate-50/50 text-[11px] font-semibold uppercase text-slate-400 dark:border-slate-800 dark:bg-slate-800/40">
                <tr>
                  <th className="py-3 px-4">Fine ID</th>
                  <th className="py-3 px-4">Member</th>
                  <th className="py-3 px-4">Book Title</th>
                  <th className="py-3 px-4 text-center">Due Date</th>
                  <th className="py-3 px-4 text-center">Days Late</th>
                  <th className="py-3 px-4 text-right">Total Fine</th>
                  <th className="py-3 px-4 text-right">Paid</th>
                  <th className="py-3 px-4 text-center">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {fines.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="py-12 text-center text-slate-400">
                      No fine records found.
                    </td>
                  </tr>
                ) : (
                  fines.map((f) => {
                    const balance = Number(f.amount) - Number(f.paidAmount);
                    return (
                      <tr
                        key={f.id}
                        className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40 transition"
                      >
                        <td className="py-3 px-4 font-mono font-bold text-indigo-600">{f.fineId}</td>
                        <td className="py-3 px-4">
                          <p className="font-bold text-slate-900 dark:text-white">
                            {f.transaction?.member?.fullName}
                          </p>
                          <p className="text-[11px] text-slate-500">
                            {f.transaction?.member?.memberId}
                          </p>
                        </td>
                        <td className="py-3 px-4 text-slate-700 dark:text-slate-300 max-w-[180px] truncate">
                          {f.transaction?.book?.title}
                        </td>
                        <td className="py-3 px-4 text-center text-slate-500">
                          {f.transaction?.dueDate
                            ? new Date(f.transaction.dueDate).toLocaleDateString()
                            : 'N/A'}
                        </td>
                        <td className="py-3 px-4 text-center font-bold text-rose-600">
                          {f.daysLate} d
                        </td>
                        <td className="py-3 px-4 text-right font-bold text-slate-900 dark:text-white">
                          ₹{Number(f.amount).toFixed(2)}
                        </td>
                        <td className="py-3 px-4 text-right font-semibold text-emerald-600">
                          ₹{Number(f.paidAmount).toFixed(2)}
                        </td>
                        <td className="py-3 px-4 text-center">
                          <StatusBadge status={f.status} />
                        </td>
                        <td className="py-3 px-4 text-right">
                          {isLibrarianOrAdmin && f.status !== 'PAID' && f.status !== 'WAIVED' ? (
                            <button
                              onClick={() => handleOpenPayment(f)}
                              className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-2.5 py-1 text-[11px] font-bold text-white shadow-sm hover:bg-indigo-500 transition shadow-indigo-600/20"
                            >
                              <CreditCard className="h-3 w-3" /> Collect
                            </button>
                          ) : (
                            <span className="text-[11px] text-slate-400 font-medium">Settled</span>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination Bar */}
        <div className="flex items-center justify-between border-t border-slate-100 p-4 dark:border-slate-800">
          <p className="text-xs text-slate-500">
            Page <span className="font-semibold text-slate-700 dark:text-slate-300">{page}</span> of{' '}
            <span className="font-semibold text-slate-700 dark:text-slate-300">{totalPages || 1}</span>
          </p>
          <div className="flex gap-2">
            <button
              disabled={page <= 1}
              onClick={() => setPage(page - 1)}
              className="rounded-lg border border-slate-200 bg-white px-3 py-1 text-xs font-semibold text-slate-700 disabled:opacity-40 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
            >
              Previous
            </button>
            <button
              disabled={page >= totalPages}
              onClick={() => setPage(page + 1)}
              className="rounded-lg border border-slate-200 bg-white px-3 py-1 text-xs font-semibold text-slate-700 disabled:opacity-40 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
            >
              Next
            </button>
          </div>
        </div>
      </div>

      {/* Payment / Receipt Modal */}
      <Modal
        isOpen={!!selectedFine}
        onClose={() => setSelectedFine(null)}
        title={receiptResult ? 'Payment Receipt' : 'Collect Fine Payment'}
        maxWidth="md"
      >
        {receiptResult ? (
          <div className="space-y-4 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-400">
              <CheckCircle className="h-6 w-6" />
            </div>
            <div>
              <p className="text-xs font-semibold text-slate-500">Receipt Generated</p>
              <h4 className="font-mono text-lg font-bold text-slate-900 dark:text-white">
                {receiptResult.receiptNo}
              </h4>
              <p className="text-2xl font-black text-emerald-600 mt-2">
                ₹{receiptResult.amount.toFixed(2)}
              </p>
            </div>
            <div className="rounded-xl bg-slate-50 p-3 text-xs text-slate-600 dark:bg-slate-800 dark:text-slate-300">
              <p>Member: {selectedFine?.transaction?.member?.fullName}</p>
              <p>Book: {selectedFine?.transaction?.book?.title}</p>
              <p className="text-[11px] text-slate-400 mt-1">Date: {new Date().toLocaleString()}</p>
            </div>
            <button
              onClick={() => setSelectedFine(null)}
              className="w-full rounded-xl bg-indigo-600 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-indigo-500"
            >
              Done
            </button>
          </div>
        ) : (
          selectedFine && (
            <form onSubmit={handleProcessPayment} className="space-y-4">
              <div className="rounded-xl bg-slate-50 p-3 text-xs space-y-1.5 dark:bg-slate-800">
                <div className="flex justify-between">
                  <span className="text-slate-400">Fine Reference:</span>
                  <span className="font-mono font-bold text-indigo-600">{selectedFine.fineId}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Member:</span>
                  <span className="font-bold text-slate-800 dark:text-slate-200">
                    {selectedFine.transaction?.member?.fullName}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Book:</span>
                  <span className="text-slate-800 dark:text-slate-200 truncate max-w-[200px]">
                    {selectedFine.transaction?.book?.title}
                  </span>
                </div>
                <div className="flex justify-between pt-1 border-t border-slate-200 dark:border-slate-700">
                  <span className="text-slate-400">Total Accrued:</span>
                  <span className="font-bold">₹{Number(selectedFine.amount).toFixed(2)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Already Paid:</span>
                  <span className="text-emerald-600 font-semibold">
                    ₹{Number(selectedFine.paidAmount).toFixed(2)}
                  </span>
                </div>
                <div className="flex justify-between text-sm font-bold pt-1 border-t border-slate-200 dark:border-slate-700">
                  <span>Balance Due:</span>
                  <span className="text-rose-600">
                    ₹{(Number(selectedFine.amount) - Number(selectedFine.paidAmount)).toFixed(2)}
                  </span>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Payment Amount to Collect (₹)
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="1"
                  required
                  value={paymentAmount}
                  onChange={(e) => setPaymentAmount(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50/50 py-2 px-3 text-xs text-slate-900 focus:border-indigo-500 focus:bg-white dark:focus:bg-slate-800 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Payment Notes / Reference
                </label>
                <input
                  type="text"
                  placeholder="e.g. Cash collected at counter, UPI #98283"
                  value={paymentNotes}
                  onChange={(e) => setPaymentNotes(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50/50 py-2 px-3 text-xs text-slate-900 focus:border-indigo-500 focus:bg-white dark:focus:bg-slate-800 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>

              <div className="flex justify-end gap-3 pt-3">
                <button
                  type="button"
                  onClick={() => setSelectedFine(null)}
                  className="rounded-xl px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 dark:text-slate-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingPayment}
                  className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white shadow-sm hover:bg-indigo-500 disabled:opacity-50"
                >
                  {isSubmittingPayment ? 'Processing...' : 'Confirm Payment & Receipt'}
                </button>
              </div>
            </form>
          )
        )}
      </Modal>
    </div>
  );
};
