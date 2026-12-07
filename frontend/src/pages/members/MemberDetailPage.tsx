import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Edit2,
  Mail,
  Phone,
  Calendar,
  BookOpen,
  Receipt,
  User,
  ShieldCheck,
  CreditCard,
} from 'lucide-react';
import { membersService } from '../../services/members.service';
import type { Member } from '../../types';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { useAuth } from '../../context/AuthContext';
import toast from 'react-hot-toast';

export const MemberDetailPage: React.FC = () => {
  const navigate = useNavigate();
  const { id } = useParams<{ id: string }>();
  const { isLibrarianOrAdmin } = useAuth();
  const [member, setMember] = useState<Member | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadMember() {
      if (!id) return;
      try {
        const data = await membersService.getById(id);
        setMember(data);
      } catch {
        toast.error('Failed to load member profile');
      } finally {
        setLoading(false);
      }
    }
    loadMember();
  }, [id]);

  if (loading) {
    return <div className="p-8 text-center text-xs text-slate-400">Loading member profile...</div>;
  }

  if (!member) {
    return (
      <div className="p-8 text-center">
        <p className="text-sm text-slate-500">Member not found.</p>
        <button
          onClick={() => navigate('/members')}
          className="mt-3 text-xs font-semibold text-indigo-600"
        >
          Back to Member Directory
        </button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={() => navigate('/members')}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-900 dark:hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Members
        </button>
        {isLibrarianOrAdmin && (
          <div className="flex gap-2">
            <button
              onClick={() => navigate(`/issue-book?memberId=${member.id}`)}
              disabled={member.status !== 'ACTIVE'}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm hover:bg-indigo-500 disabled:opacity-40"
            >
              <BookOpen className="h-4 w-4" /> Issue Book to Member
            </button>
            <button
              onClick={() => navigate(`/members/${member.id}/edit`)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-sm hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <Edit2 className="h-4 w-4" /> Edit
            </button>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Profile Card */}
        <div className="rounded-2xl bg-white p-6 shadow-sm border border-slate-100 dark:bg-slate-900 dark:border-slate-800 flex flex-col items-center text-center">
          <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-violet-600/10 text-violet-600 font-bold dark:bg-violet-950/50 dark:text-violet-400 text-2xl shadow-inner">
            {member.fullName.charAt(0)}
          </div>
          <h2 className="mt-4 text-base font-bold text-slate-900 dark:text-white">{member.fullName}</h2>
          <span className="mt-1 font-mono text-xs font-semibold text-indigo-600">{member.memberId}</span>
          <div className="mt-3">
            <StatusBadge status={member.status} />
          </div>

          <div className="mt-6 w-full space-y-2 border-t border-slate-100 dark:border-slate-800 pt-4 text-left text-xs">
            <div className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
              <Mail className="h-3.5 w-3.5 text-slate-400" />
              <span className="truncate">{member.email}</span>
            </div>
            <div className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
              <Phone className="h-3.5 w-3.5 text-slate-400" />
              <span>{member.phone}</span>
            </div>
            <div className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
              <Calendar className="h-3.5 w-3.5 text-slate-400" />
              <span>Member since {new Date(member.createdAt).toLocaleDateString()}</span>
            </div>
          </div>
        </div>

        {/* Membership Details & Quota */}
        <div className="md:col-span-2 rounded-2xl bg-white p-6 shadow-sm border border-slate-100 dark:bg-slate-900 dark:border-slate-800 space-y-5">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">Membership Details</h3>
              <p className="text-xs text-slate-500">Tier benefits and borrowing allowance</p>
            </div>
            <span className="text-xs font-bold uppercase text-indigo-600 bg-indigo-50 dark:bg-indigo-950/50 px-2.5 py-1 rounded-lg">
              {member.memberType}
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 text-xs">
            <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/50">
              <p className="text-slate-400">Membership Plan</p>
              <p className="font-bold text-slate-800 dark:text-slate-200 mt-1">{member.membershipType}</p>
            </div>
            <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/50">
              <p className="text-slate-400">Max Allowed Books</p>
              <p className="font-bold text-slate-800 dark:text-slate-200 mt-1">{member.maxBooks} volumes</p>
            </div>
            <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-800/50">
              <p className="text-slate-400">ID Verification</p>
              <p className="font-bold text-slate-800 dark:text-slate-200 mt-1">
                {member.idProofType || 'Standard Card'}
              </p>
            </div>
          </div>

          <div className="pt-2 text-xs space-y-2">
            <p className="text-slate-400 font-semibold uppercase text-[10px]">Permanent Address</p>
            <p className="text-slate-700 dark:text-slate-300">
              {member.address || 'No residential address on file.'}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
