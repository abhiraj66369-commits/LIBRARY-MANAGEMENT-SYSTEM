import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Search,
  RotateCcw,
  BookOpen,
  User,
  AlertTriangle,
  CheckCircle,
  Receipt,
  Calendar,
} from 'lucide-react';
import { returnService, type ReturnLookupResult } from '../../services/return.service';
import type { BookCondition } from '../../types';
import toast from 'react-hot-toast';

export const ReturnBookPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const initialId = searchParams.get('id');

  const [searchQuery, setSearchQuery] = useState(initialId || '');
  const [loading, setLoading] = useState(false);
  const [loans, setLoans] = useState<ReturnLookupResult[]>([]);
  const [selectedLoan, setSelectedLoan] = useState<ReturnLookupResult | null>(null);

  // Return submission state
  const [condition, setCondition] = useState<BookCondition>('GOOD');
  const [remarks, setRemarks] = useState('');
  const [returning, setReturning] = useState(false);
  const [returnResult, setReturnResult] = useState<any | null>(null);

  const handleSearch = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!searchQuery.trim()) {
      toast.error('Enter Member ID or Book ID to search');
      return;
    }
    setLoading(true);
    setReturnResult(null);
    setSelectedLoan(null);
    try {
      const results = await returnService.lookup({
        memberId: searchQuery,
        bookId: searchQuery,
      });
      setLoans(results);
      if (results.length === 1) {
        setSelectedLoan(results[0]);
      } else if (results.length === 0) {
        toast.error('No active loan found matching this search');
      }
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Failed to lookup active loans');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (initialId) {
      handleSearch();
    }
  }, [initialId]);

  const handleReturn = async () => {
    if (!selectedLoan) return;
    setReturning(true);
    try {
      const res = await returnService.returnBook({
        issueId: selectedLoan.id,
        condition,
        returnRemarks: remarks,
      });
      setReturnResult(res);
      toast.success('Book returned to inventory successfully');
    } catch (err: any) {
      toast.error(err.response?.data?.message || err.response?.data?.error || 'Failed to process return');
    } finally {
      setReturning(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h2 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
          Book Return Processing
        </h2>
        <p className="text-xs text-slate-500">
          Scan book accession number or search borrower to record returned volume and calculate overdue fines
        </p>
      </div>

      {/* Search Input Box */}
      <form onSubmit={handleSearch} className="rounded-2xl bg-white p-5 shadow-sm border border-slate-100 dark:bg-slate-900 dark:border-slate-800">
        <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-2">
          Lookup Active Issue Transaction
        </label>
        <div className="flex gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Enter Member ID (e.g. M001) or Book ID (e.g. B001)..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50/50 py-2.5 pl-9 pr-3 text-xs text-slate-900 focus:border-indigo-500 focus:bg-white dark:focus:bg-slate-800 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-5 py-2.5 text-xs font-semibold text-white shadow-sm hover:bg-indigo-500 transition shadow-indigo-600/20 disabled:opacity-50"
          >
            {loading ? 'Searching...' : 'Find Loan'}
          </button>
        </div>
      </form>

      {/* Multiple Loans Picker */}
      {loans.length > 1 && !selectedLoan && (
        <div className="rounded-2xl bg-white p-5 shadow-sm border border-slate-100 dark:bg-slate-900 dark:border-slate-800 space-y-3">
          <h3 className="text-xs font-bold uppercase text-slate-400">
            Multiple Active Loans Found ({loans.length})
          </h3>
          <div className="space-y-2">
            {loans.map((loan) => (
              <div
                key={loan.id}
                onClick={() => setSelectedLoan(loan)}
                className="flex items-center justify-between rounded-xl border border-slate-200 p-3 hover:border-indigo-500 cursor-pointer transition dark:border-slate-800 dark:hover:border-indigo-500"
              >
                <div>
                  <p className="text-xs font-bold text-slate-900 dark:text-white">{loan.book?.title}</p>
                  <p className="text-[11px] text-slate-500">
                    Txn: {loan.transactionId} • Member: {loan.member?.fullName}
                  </p>
                </div>
                <div className="text-right text-xs">
                  <p className="text-slate-400">Due: {new Date(loan.dueDate).toLocaleDateString()}</p>
                  {loan.daysLate > 0 && (
                    <span className="font-bold text-rose-600">{loan.daysLate} days late</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Selected Loan Details & Return Form */}
      {selectedLoan && !returnResult && (
        <div className="rounded-2xl bg-white p-6 shadow-sm border border-slate-100 dark:bg-slate-900 dark:border-slate-800 space-y-6">
          <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800">
            <div>
              <span className="font-mono text-xs font-bold text-indigo-600">
                Transaction: {selectedLoan.transactionId}
              </span>
              <h3 className="text-base font-bold text-slate-900 dark:text-white mt-1">
                {selectedLoan.book?.title}
              </h3>
              <p className="text-xs text-slate-500">
                Issued to: <span className="font-semibold text-slate-700 dark:text-slate-300">{selectedLoan.member?.fullName}</span> ({selectedLoan.member?.memberId})
              </p>
            </div>
            {loans.length > 1 && (
              <button
                type="button"
                onClick={() => setSelectedLoan(null)}
                className="text-xs font-semibold text-indigo-600 hover:text-indigo-700"
              >
                Select Different Loan
              </button>
            )}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
            <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/50">
              <p className="text-slate-400">Issue Date</p>
              <p className="font-bold text-slate-800 dark:text-slate-200 mt-1">
                {new Date(selectedLoan.issueDate).toLocaleDateString()}
              </p>
            </div>
            <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/50">
              <p className="text-slate-400">Due Date</p>
              <p className="font-bold text-slate-800 dark:text-slate-200 mt-1">
                {new Date(selectedLoan.dueDate).toLocaleDateString()}
              </p>
            </div>
            <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/50">
              <p className="text-slate-400">Overdue Days</p>
              <p className={`font-bold mt-1 ${selectedLoan.daysLate > 0 ? 'text-rose-600' : 'text-emerald-600'}`}>
                {selectedLoan.daysLate} days
              </p>
            </div>
            <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/50">
              <p className="text-slate-400">Fine Rate / Accrued</p>
              <p className={`font-bold mt-1 ${selectedLoan.estimatedFine > 0 ? 'text-rose-600' : 'text-slate-700 dark:text-slate-300'}`}>
                ₹{selectedLoan.estimatedFine} (₹{selectedLoan.finePerDay}/day)
              </p>
            </div>
          </div>

          {selectedLoan.daysLate > 0 ? (
            <div className="flex items-center gap-2.5 rounded-xl bg-amber-50 p-3.5 text-amber-800 text-xs dark:bg-amber-950/40 dark:text-amber-300">
              <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" />
              <span>
                This book is overdue by <strong>{selectedLoan.daysLate} days</strong>. An automatic fine of{' '}
                <strong>₹{selectedLoan.estimatedFine}</strong> will be logged to the member's account.
              </span>
            </div>
          ) : (
            <div className="flex items-center gap-2.5 rounded-xl bg-emerald-50 p-3.5 text-emerald-800 text-xs dark:bg-emerald-950/40 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-900/50">
              <CheckCircle className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
              <span>
                Book is being returned on-time (or early). <strong>Zero Fine (₹0)</strong> will be charged.
              </span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Book Return Condition
              </label>
              <select
                value={condition}
                onChange={(e) => setCondition(e.target.value as BookCondition)}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50/50 py-2 px-3 text-xs text-slate-900 focus:border-indigo-500 focus:bg-white dark:focus:bg-slate-800 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              >
                <option value="GOOD">Good / Like New</option>
                <option value="AVERAGE">Average / Normal Wear</option>
                <option value="POOR">Poor / Heavy Wear</option>
                <option value="DAMAGED">Damaged / Needs Binding</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Return Remarks (Optional)
              </label>
              <input
                type="text"
                placeholder="e.g. Spine intact, no markings"
                value={remarks}
                onChange={(e) => setRemarks(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50/50 py-2 px-3 text-xs text-slate-900 focus:border-indigo-500 focus:bg-white dark:focus:bg-slate-800 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={() => setSelectedLoan(null)}
              className="rounded-xl px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 dark:text-slate-300"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={returning}
              onClick={handleReturn}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-5 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-emerald-500 transition shadow-emerald-600/30 disabled:opacity-50"
            >
              <CheckCircle className="h-4 w-4" />
              {returning ? 'Processing Return...' : 'Confirm Book Return'}
            </button>
          </div>
        </div>
      )}

      {/* Return Success Screen */}
      {returnResult && (
        <div className="rounded-2xl bg-white p-8 text-center shadow-sm border border-slate-100 dark:bg-slate-900 dark:border-slate-800 space-y-4">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-400">
            <CheckCircle className="h-8 w-8" />
          </div>
          <h3 className="text-lg font-bold text-slate-900 dark:text-white">
            Return Completed Successfully
          </h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            The book has been added back to available library stock.
          </p>

          {returnResult.fineAmount > 0 ? (
            <div className="mx-auto max-w-xs rounded-xl bg-amber-50 p-4 border border-amber-200 dark:bg-amber-950/40 dark:border-amber-900/40">
              <p className="text-xs text-amber-700 dark:text-amber-300 font-semibold">Fine Generated</p>
              <p className="text-2xl font-black text-amber-600 mt-1">₹{returnResult.fineAmount}</p>
              <p className="text-[11px] text-amber-600 mt-0.5">Overdue by {returnResult.daysLate} days</p>
              <button
                onClick={() => navigate('/fines')}
                className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-amber-600 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-amber-500 shadow-sm"
              >
                <Receipt className="h-3.5 w-3.5" /> Collect Fine Now
              </button>
            </div>
          ) : (
            <div className="mx-auto max-w-xs rounded-xl bg-emerald-50 p-3 border border-emerald-200 dark:bg-emerald-950/40 dark:border-emerald-900/40">
              <p className="text-xs font-bold text-emerald-700 dark:text-emerald-300">
                ✓ Returned On-Time (Early)
              </p>
              <p className="text-[11px] text-emerald-600 dark:text-emerald-400 mt-0.5">
                No penalty applied. Total Fine: ₹0
              </p>
            </div>
          )}

          <div className="pt-4 flex justify-center gap-3">
            <button
              onClick={() => {
                setReturnResult(null);
                setSelectedLoan(null);
                setSearchQuery('');
              }}
              className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-indigo-500"
            >
              Return Another Book
            </button>
            <button
              onClick={() => navigate('/dashboard')}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              Back to Dashboard
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
