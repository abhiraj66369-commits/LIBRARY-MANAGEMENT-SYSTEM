import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Search,
  BookOpen,
  User,
  Calendar,
  CheckCircle,
  AlertTriangle,
  ArrowRight,
  ShieldAlert,
} from 'lucide-react';
import { issueService } from '../../services/issue.service';
import { membersService } from '../../services/members.service';
import { booksService } from '../../services/books.service';
import { settingsService } from '../../services/settings.service';
import type { Member, Book } from '../../types';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { useDebounce } from '../../hooks/useDebounce';
import toast from 'react-hot-toast';

export const IssueBookPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const initialBookId = searchParams.get('bookId');
  const initialMemberId = searchParams.get('memberId');

  // Member Search State
  const [memberQuery, setMemberQuery] = useState('');
  const [memberResults, setMemberResults] = useState<Member[]>([]);
  const [selectedMember, setSelectedMember] = useState<Member | null>(null);
  const debouncedMemberQuery = useDebounce(memberQuery, 300);

  // Book Search State
  const [bookQuery, setBookQuery] = useState('');
  const [bookResults, setBookResults] = useState<Book[]>([]);
  const [selectedBook, setSelectedBook] = useState<Book | null>(null);
  const debouncedBookQuery = useDebounce(bookQuery, 300);

  // Issue Terms State
  const [loanDays, setLoanDays] = useState(14);
  const [dueDate, setDueDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 14);
    return d.toISOString().split('T')[0];
  });
  const [remarks, setRemarks] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Load defaults from settings
  useEffect(() => {
    async function loadSettings() {
      try {
        const s = await settingsService.getSettings();
        if (s.defaultLoanDays) {
          setLoanDays(s.defaultLoanDays);
          const d = new Date();
          d.setDate(d.getDate() + s.defaultLoanDays);
          setDueDate(d.toISOString().split('T')[0]);
        }
      } catch {
        // use 14 default
      }
    }
    loadSettings();
  }, []);

  // Pre-load if params exist
  useEffect(() => {
    if (initialBookId) {
      booksService.getById(initialBookId).then((b) => setSelectedBook(b)).catch(() => {});
    }
    if (initialMemberId) {
      membersService.getById(initialMemberId).then((m) => setSelectedMember(m)).catch(() => {});
    }
  }, [initialBookId, initialMemberId]);

  // Live member search
  useEffect(() => {
    if (debouncedMemberQuery.trim().length >= 2) {
      membersService.getAll({ search: debouncedMemberQuery, limit: 5 }).then((res) => {
        setMemberResults(res.data);
      });
    } else {
      setMemberResults([]);
    }
  }, [debouncedMemberQuery]);

  // Live book search
  useEffect(() => {
    if (debouncedBookQuery.trim().length >= 2) {
      booksService.getAll({ search: debouncedBookQuery, limit: 5 }).then((res) => {
        setBookResults(res.data);
      });
    } else {
      setBookResults([]);
    }
  }, [debouncedBookQuery]);

  const handleIssue = async () => {
    if (!selectedMember) {
      toast.error('Please select a member first');
      return;
    }
    if (!selectedBook) {
      toast.error('Please select a book to issue');
      return;
    }
    if (selectedMember.status !== 'ACTIVE') {
      toast.error(`Member is currently ${selectedMember.status}. Cannot issue books.`);
      return;
    }
    if (selectedBook.availableCopies <= 0) {
      toast.error('No copies of this book are currently available.');
      return;
    }

    setSubmitting(true);
    try {
      await issueService.issueBook({
        memberId: selectedMember.id,
        bookId: selectedBook.id,
        dueDate: new Date(dueDate).toISOString(),
        remarks,
      });
      toast.success(`Book "${selectedBook.title}" issued to ${selectedMember.fullName}`);
      navigate('/dashboard');
    } catch (err: any) {
      toast.error(err.response?.data?.message || err.response?.data?.error || 'Failed to issue book');
    } finally {
      setSubmitting(false);
    }
  };

  const isEligible = selectedMember?.status === 'ACTIVE' && (selectedBook?.availableCopies ?? 0) > 0;

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <h2 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
          Book Issue Circulation
        </h2>
        <p className="text-xs text-slate-500">
          Search member, select volume, and generate loan transaction
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Step 1 & 2 Inputs Column */}
        <div className="lg:col-span-2 space-y-6">
          {/* Step 1: Member Selection */}
          <div className="rounded-2xl bg-white p-5 shadow-sm border border-slate-100 dark:bg-slate-900 dark:border-slate-800 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-indigo-600 text-[11px] font-bold text-white">
                  1
                </span>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">Select Member</h3>
              </div>
              {selectedMember && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedMember(null);
                    setMemberQuery('');
                  }}
                  className="text-xs font-semibold text-indigo-600 hover:text-indigo-700"
                >
                  Change Member
                </button>
              )}
            </div>

            {!selectedMember ? (
              <div className="relative">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    placeholder="Search by Member Name, Member ID (e.g. M001), or Phone..."
                    value={memberQuery}
                    onChange={(e) => setMemberQuery(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/50 py-2.5 pl-9 pr-3 text-xs text-slate-900 focus:border-indigo-500 focus:bg-white dark:focus:bg-slate-800 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </div>

                {memberResults.length > 0 && (
                  <div className="mt-2 divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white shadow-lg dark:border-slate-800 dark:bg-slate-900 dark:divide-slate-800">
                    {memberResults.map((m) => (
                      <div
                        key={m.id}
                        onClick={() => {
                          setSelectedMember(m);
                          setMemberResults([]);
                          setMemberQuery('');
                        }}
                        className="flex items-center justify-between p-3 hover:bg-slate-50 cursor-pointer dark:hover:bg-slate-800 transition"
                      >
                        <div className="flex items-center gap-3">
                          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-violet-600/10 text-violet-600 font-bold text-xs dark:bg-violet-950/50">
                            {m.fullName.charAt(0)}
                          </div>
                          <div>
                            <p className="text-xs font-bold text-slate-900 dark:text-white">{m.fullName}</p>
                            <p className="text-[11px] text-slate-500">{m.memberId} • {m.phone}</p>
                          </div>
                        </div>
                        <StatusBadge status={m.status} />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <div className="flex items-center justify-between rounded-xl bg-slate-50 p-4 border border-slate-200 dark:bg-slate-800/50 dark:border-slate-800">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-600/10 text-violet-600 font-bold dark:bg-violet-950/50">
                    {selectedMember.fullName.charAt(0)}
                  </div>
                  <div>
                    <p className="text-xs font-bold text-slate-900 dark:text-white">{selectedMember.fullName}</p>
                    <p className="text-[11px] text-slate-500">
                      {selectedMember.memberId} • {selectedMember.email} • {selectedMember.phone}
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <StatusBadge status={selectedMember.status} />
                  <p className="mt-1 text-[11px] text-slate-400">Limit: {selectedMember.maxBooks} books</p>
                </div>
              </div>
            )}
          </div>

          {/* Step 2: Book Selection */}
          <div className="rounded-2xl bg-white p-5 shadow-sm border border-slate-100 dark:bg-slate-900 dark:border-slate-800 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-indigo-600 text-[11px] font-bold text-white">
                  2
                </span>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white">Select Book</h3>
              </div>
              {selectedBook && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedBook(null);
                    setBookQuery('');
                  }}
                  className="text-xs font-semibold text-indigo-600 hover:text-indigo-700"
                >
                  Change Book
                </button>
              )}
            </div>

            {!selectedBook ? (
              <div className="relative">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    placeholder="Search by Title, Book ID (e.g. B001), Author, or ISBN..."
                    value={bookQuery}
                    onChange={(e) => setBookQuery(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/50 py-2.5 pl-9 pr-3 text-xs text-slate-900 focus:border-indigo-500 focus:bg-white dark:focus:bg-slate-800 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                  />
                </div>

                {bookResults.length > 0 && (
                  <div className="mt-2 divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white shadow-lg dark:border-slate-800 dark:bg-slate-900 dark:divide-slate-800">
                    {bookResults.map((b) => (
                      <div
                        key={b.id}
                        onClick={() => {
                          setSelectedBook(b);
                          setBookResults([]);
                          setBookQuery('');
                        }}
                        className="flex items-center justify-between p-3 hover:bg-slate-50 cursor-pointer dark:hover:bg-slate-800 transition"
                      >
                        <div className="flex items-center gap-3">
                          <div className="flex h-10 w-8 items-center justify-center rounded bg-slate-100 text-indigo-600 dark:bg-slate-800">
                            {b.coverUrl ? (
                              <img src={b.coverUrl} alt={b.title} className="h-full w-full object-cover rounded" />
                            ) : (
                              <BookOpen className="h-4 w-4" />
                            )}
                          </div>
                          <div>
                            <p className="text-xs font-bold text-slate-900 dark:text-white">{b.title}</p>
                            <p className="text-[11px] text-slate-500">{b.bookId} • by {b.author}</p>
                          </div>
                        </div>
                        <span
                          className={`text-xs font-semibold px-2 py-0.5 rounded ${
                            b.availableCopies > 0
                              ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/50'
                              : 'bg-rose-50 text-rose-600 dark:bg-rose-950/50'
                          }`}
                        >
                          {b.availableCopies} available
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <div className="flex items-center justify-between rounded-xl bg-slate-50 p-4 border border-slate-200 dark:bg-slate-800/50 dark:border-slate-800">
                <div className="flex items-center gap-3">
                  <div className="flex h-12 w-9 items-center justify-center rounded bg-slate-200 dark:bg-slate-800 overflow-hidden shadow-sm">
                    {selectedBook.coverUrl ? (
                      <img src={selectedBook.coverUrl} alt={selectedBook.title} className="h-full w-full object-cover" />
                    ) : (
                      <BookOpen className="h-5 w-5 text-indigo-600" />
                    )}
                  </div>
                  <div>
                    <p className="text-xs font-bold text-slate-900 dark:text-white">{selectedBook.title}</p>
                    <p className="text-[11px] text-slate-500">
                      {selectedBook.bookId} • by {selectedBook.author} • ISBN: {selectedBook.isbn}
                    </p>
                    <p className="text-[10px] text-slate-400 mt-0.5">Location: {selectedBook.rackNumber || 'General Shelf'}</p>
                  </div>
                </div>
                <div className="text-right">
                  <span className="text-xs font-bold text-emerald-600">
                    {selectedBook.availableCopies} / {selectedBook.totalCopies} Avail
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Step 3: Terms & Due Date */}
          <div className="rounded-2xl bg-white p-5 shadow-sm border border-slate-100 dark:bg-slate-900 dark:border-slate-800 space-y-4">
            <div className="flex items-center gap-2">
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-indigo-600 text-[11px] font-bold text-white">
                3
              </span>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">Loan Period & Remarks</h3>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Return Due Date
                </label>
                <input
                  type="date"
                  required
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50/50 py-2 px-3 text-xs text-slate-900 focus:border-indigo-500 focus:bg-white dark:focus:bg-slate-800 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Issue Remarks / Notes
                </label>
                <input
                  type="text"
                  placeholder="e.g. Clean condition, CD included"
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50/50 py-2 px-3 text-xs text-slate-900 focus:border-indigo-500 focus:bg-white dark:focus:bg-slate-800 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Right Summary Column */}
        <div className="space-y-4">
          <div className="rounded-2xl bg-white p-5 shadow-sm border border-slate-100 dark:bg-slate-900 dark:border-slate-800 space-y-4">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white border-b border-slate-100 dark:border-slate-800 pb-3">
              Circulation Summary
            </h3>

            <div className="space-y-3 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-400">Borrower:</span>
                <span className="font-semibold text-slate-800 dark:text-slate-200 text-right truncate max-w-[150px]">
                  {selectedMember ? selectedMember.fullName : 'Not selected'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Book:</span>
                <span className="font-semibold text-slate-800 dark:text-slate-200 text-right truncate max-w-[150px]">
                  {selectedBook ? selectedBook.title : 'Not selected'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Issue Date:</span>
                <span className="font-semibold text-slate-800 dark:text-slate-200">Today</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Due Date:</span>
                <span className="font-bold text-indigo-600">
                  {new Date(dueDate).toLocaleDateString()}
                </span>
              </div>
            </div>

            {/* Validation warnings */}
            {selectedMember && selectedMember.status !== 'ACTIVE' && (
              <div className="flex items-center gap-2 rounded-xl bg-rose-50 p-3 text-rose-700 text-xs dark:bg-rose-950/40 dark:text-rose-400">
                <ShieldAlert className="h-4 w-4 shrink-0" />
                <span>Member status is {selectedMember.status}. Cannot issue books.</span>
              </div>
            )}

            {selectedBook && selectedBook.availableCopies <= 0 && (
              <div className="flex items-center gap-2 rounded-xl bg-amber-50 p-3 text-amber-700 text-xs dark:bg-amber-950/40 dark:text-amber-400">
                <AlertTriangle className="h-4 w-4 shrink-0" />
                <span>Zero copies available for circulation.</span>
              </div>
            )}

            <button
              type="button"
              disabled={!selectedMember || !selectedBook || !isEligible || submitting}
              onClick={handleIssue}
              className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 py-3 text-xs font-bold text-white shadow-lg shadow-indigo-600/30 transition hover:bg-indigo-500 disabled:opacity-40"
            >
              <CheckCircle className="h-4 w-4" />
              {submitting ? 'Issuing Book...' : 'Confirm & Issue Book'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
