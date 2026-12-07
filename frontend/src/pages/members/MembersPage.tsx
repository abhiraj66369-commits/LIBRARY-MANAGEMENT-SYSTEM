import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Plus,
  Search,
  Download,
  Filter,
  Eye,
  Edit2,
  Trash2,
  UserCheck,
  UserX,
  Phone,
  Mail,
} from 'lucide-react';
import { membersService } from '../../services/members.service';
import type { Member } from '../../types';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { TableSkeleton } from '../../components/ui/LoadingSkeleton';
import { useDebounce } from '../../hooks/useDebounce';
import { useAuth } from '../../context/AuthContext';
import toast from 'react-hot-toast';

export const MembersPage: React.FC = () => {
  const navigate = useNavigate();
  const { isLibrarianOrAdmin } = useAuth();

  const [members, setMembers] = useState<Member[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);

  // Filters
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const debouncedSearch = useDebounce(search, 300);

  // Delete / Toggle Status state
  const [targetMember, setTargetMember] = useState<{ id: string; action: 'delete' | 'block' | 'unblock' } | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);

  const fetchMembers = async () => {
    setLoading(true);
    try {
      const res = await membersService.getAll({
        page,
        limit: 10,
        search: debouncedSearch,
        status: statusFilter || undefined,
      });
      setMembers(res.data);
      setTotalPages(res.pagination.totalPages);
      setTotalCount(res.pagination.total);
    } catch {
      toast.error('Failed to load members directory');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMembers();
  }, [page, debouncedSearch, statusFilter]);

  const handleConfirmAction = async () => {
    if (!targetMember) return;
    setIsProcessing(true);
    try {
      if (targetMember.action === 'delete') {
        await membersService.delete(targetMember.id);
        toast.success('Member removed successfully');
      } else if (targetMember.action === 'block') {
        await membersService.toggleStatus(targetMember.id, 'BLOCKED');
        toast.success('Member blocked successfully');
      } else if (targetMember.action === 'unblock') {
        await membersService.toggleStatus(targetMember.id, 'ACTIVE');
        toast.success('Member unblocked successfully');
      }
      setTargetMember(null);
      fetchMembers();
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Action failed');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleExportCsv = async () => {
    try {
      const blob = await membersService.exportCsv();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `members_directory_${new Date().toISOString().split('T')[0]}.csv`;
      a.click();
      toast.success('Members exported to CSV');
    } catch {
      toast.error('Failed to export members');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header and Actions */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
            Member Directory
          </h2>
          <p className="text-xs text-slate-500">
            {totalCount} registered patrons and cardholders
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-sm hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
          >
            <Download className="h-4 w-4" /> Export CSV
          </button>
          {isLibrarianOrAdmin && (
            <button
              onClick={() => navigate('/members/new')}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm hover:bg-indigo-500 transition shadow-indigo-600/20"
            >
              <Plus className="h-4 w-4" /> Add Member
            </button>
          )}
        </div>
      </div>

      {/* Filters Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-white p-4 shadow-sm border border-slate-100 dark:bg-slate-900 dark:border-slate-800">
        <div className="relative flex-1 min-w-[240px] max-w-md">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search by name, member ID, phone, or email..."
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
              <option value="ACTIVE">Active</option>
              <option value="BLOCKED">Blocked</option>
              <option value="EXPIRED">Expired</option>
              <option value="INACTIVE">Inactive</option>
            </select>
          </div>
        </div>
      </div>

      {/* Members Table */}
      <div className="rounded-2xl bg-white shadow-sm border border-slate-100 dark:bg-slate-900 dark:border-slate-800 overflow-hidden">
        {loading ? (
          <TableSkeleton rows={8} cols={6} />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-100 bg-slate-50/50 text-[11px] font-semibold uppercase text-slate-400 dark:border-slate-800 dark:bg-slate-800/40">
                <tr>
                  <th className="py-3 px-4">Member Info</th>
                  <th className="py-3 px-4">Member ID</th>
                  <th className="py-3 px-4">Contact</th>
                  <th className="py-3 px-4">Type / Tier</th>
                  <th className="py-3 px-4 text-center">Max Books</th>
                  <th className="py-3 px-4 text-center">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {members.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-12 text-center text-slate-400">
                      No members found matching your search.
                    </td>
                  </tr>
                ) : (
                  members.map((m) => (
                    <tr
                      key={m.id}
                      className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40 transition"
                    >
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3">
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-violet-600/10 text-violet-600 font-bold dark:bg-violet-950/50 dark:text-violet-400 text-xs">
                            {m.fullName.charAt(0)}
                          </div>
                          <div>
                            <p className="font-bold text-slate-900 dark:text-white">{m.fullName}</p>
                            <p className="text-[11px] text-slate-500">{m.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4 font-mono font-semibold text-indigo-600">{m.memberId}</td>
                      <td className="py-3 px-4 text-slate-600 dark:text-slate-300">
                        <p className="flex items-center gap-1.5 text-[11px]">
                          <Phone className="h-3 w-3 text-slate-400" /> {m.phone}
                        </p>
                      </td>
                      <td className="py-3 px-4">
                        <span className="font-semibold text-slate-700 dark:text-slate-200">
                          {m.memberType}
                        </span>
                        <span className="ml-1 text-[10px] text-slate-400">({m.membershipType})</span>
                      </td>
                      <td className="py-3 px-4 text-center font-semibold text-slate-700 dark:text-slate-300">
                        {m.maxBooks}
                      </td>
                      <td className="py-3 px-4 text-center">
                        <StatusBadge status={m.status} />
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => navigate(`/members/${m.id}`)}
                            title="View Profile"
                            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                          >
                            <Eye className="h-4 w-4" />
                          </button>
                          {isLibrarianOrAdmin && (
                            <>
                              <button
                                onClick={() => navigate(`/members/${m.id}/edit`)}
                                title="Edit Member"
                                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                              >
                                <Edit2 className="h-4 w-4" />
                              </button>
                              {m.status === 'ACTIVE' ? (
                                <button
                                  onClick={() => setTargetMember({ id: m.id, action: 'block' })}
                                  title="Block Member"
                                  className="rounded-lg p-1.5 text-slate-400 hover:bg-amber-50 hover:text-amber-600 dark:hover:bg-amber-950/40"
                                >
                                  <UserX className="h-4 w-4" />
                                </button>
                              ) : (
                                <button
                                  onClick={() => setTargetMember({ id: m.id, action: 'unblock' })}
                                  title="Unblock Member"
                                  className="rounded-lg p-1.5 text-slate-400 hover:bg-emerald-50 hover:text-emerald-600 dark:hover:bg-emerald-950/40"
                                >
                                  <UserCheck className="h-4 w-4" />
                                </button>
                              )}
                              <button
                                onClick={() => setTargetMember({ id: m.id, action: 'delete' })}
                                title="Delete Member"
                                className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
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

      {/* Confirmation Dialog */}
      <ConfirmDialog
        isOpen={!!targetMember}
        onClose={() => setTargetMember(null)}
        onConfirm={handleConfirmAction}
        title={
          targetMember?.action === 'delete'
            ? 'Delete Member'
            : targetMember?.action === 'block'
            ? 'Block Member'
            : 'Unblock Member'
        }
        message={
          targetMember?.action === 'delete'
            ? 'Are you sure you want to delete this member? If they have active loans or pending fines, the action will be rejected.'
            : targetMember?.action === 'block'
            ? 'Blocking will prevent this member from borrowing new books until reactivated.'
            : 'Reactivate this member and restore book borrowing privileges?'
        }
        confirmText={
          targetMember?.action === 'delete'
            ? 'Delete'
            : targetMember?.action === 'block'
            ? 'Block'
            : 'Unblock'
        }
        isDestructive={targetMember?.action === 'delete' || targetMember?.action === 'block'}
        loading={isProcessing}
      />
    </div>
  );
};
