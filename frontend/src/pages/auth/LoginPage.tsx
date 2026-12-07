import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Library, Lock, User, ArrowRight, ShieldCheck, BookCheck, Clock } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import toast from 'react-hot-toast';

export const LoginPage: React.FC = () => {
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!identifier || !password) {
      toast.error('Please enter username/email and password');
      return;
    }
    setLoading(true);
    try {
      await login({ identifier, password });
      toast.success('Welcome back!');
      navigate('/dashboard');
    } catch (err: any) {
      toast.error(err.response?.data?.message || err.response?.data?.error || 'Login failed. Check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  const fillQuickCredentials = (user: string, pass: string) => {
    setIdentifier(user);
    setPassword(pass);
  };

  return (
    <div className="flex min-h-screen w-full">
      {/* Left Showcase Banner */}
      <div className="relative hidden w-1/2 flex-col justify-between bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 p-12 text-white lg:flex border-r border-slate-800">
        <div>
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-600 shadow-lg shadow-indigo-500/30">
              <Library className="h-6 w-6 text-white" />
            </div>
            <span className="text-2xl font-bold tracking-tight">LMS Pro</span>
          </div>
          <div className="mt-16 max-w-md">
            <h2 className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
              Next-generation library management.
            </h2>
            <p className="mt-4 text-sm text-slate-300 leading-relaxed">
              Streamline book cataloging, circulation workflows, member registrations, fine tracking, and analytics with precision and speed.
            </p>
          </div>
        </div>

        {/* Feature Pills */}
        <div className="space-y-4">
          <div className="flex items-center gap-3 rounded-xl bg-white/5 p-3.5 backdrop-blur-md border border-white/10">
            <div className="rounded-lg bg-indigo-500/20 p-2 text-indigo-400">
              <BookCheck className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-semibold text-white">Automated Issue & Returns</p>
              <p className="text-[11px] text-slate-400">Barcode-ready accession lookup & instant receipts</p>
            </div>
          </div>

          <div className="flex items-center gap-3 rounded-xl bg-white/5 p-3.5 backdrop-blur-md border border-white/10">
            <div className="rounded-lg bg-emerald-500/20 p-2 text-emerald-400">
              <Clock className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-semibold text-white">Smart Fine Engine</p>
              <p className="text-[11px] text-slate-400">Configurable grace periods & partial payments</p>
            </div>
          </div>

          <div className="flex items-center gap-3 rounded-xl bg-white/5 p-3.5 backdrop-blur-md border border-white/10">
            <div className="rounded-lg bg-violet-500/20 p-2 text-violet-400">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs font-semibold text-white">Role-Based Access Control</p>
              <p className="text-[11px] text-slate-400">Secure admin, librarian, and member permissions</p>
            </div>
          </div>
        </div>

        <p className="text-xs text-slate-500">© 2026 LMS Pro. Production Ready Enterprise System.</p>
      </div>

      {/* Right Login Form */}
      <div className="flex w-full items-center justify-center p-6 sm:p-12 lg:w-1/2 bg-slate-900">
        <div className="w-full max-w-md space-y-8">
          <div>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600 text-white lg:hidden mb-4">
              <Library className="h-5 w-5" />
            </div>
            <h2 className="text-2xl font-bold tracking-tight text-white">Welcome back</h2>
            <p className="mt-1 text-xs text-slate-400">Sign in to manage your library catalog and transactions</p>
          </div>

          <form onSubmit={handleSubmit} className="mt-8 space-y-5">
            <div>
              <label className="block text-xs font-semibold text-slate-300">Username or Email</label>
              <div className="relative mt-1.5">
                <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-slate-500">
                  <User className="h-4 w-4" />
                </div>
                <input
                  type="text"
                  required
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder="admin or admin@lms.local"
                  className="w-full rounded-xl border border-slate-700 bg-slate-800/80 py-2.5 pl-9 pr-3 text-sm text-white placeholder-slate-500 transition focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between">
                <label className="block text-xs font-semibold text-slate-300">Password</label>
                <button
                  type="button"
                  onClick={() => toast.info('Contact system administrator to reset credentials.')}
                  className="text-xs font-medium text-indigo-400 hover:text-indigo-300"
                >
                  Forgot password?
                </button>
              </div>
              <div className="relative mt-1.5">
                <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-slate-500">
                  <Lock className="h-4 w-4" />
                </div>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  className="w-full rounded-xl border border-slate-700 bg-slate-800/80 py-2.5 pl-9 pr-3 text-sm text-white placeholder-slate-500 transition focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-600/30 transition hover:bg-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 focus:ring-offset-slate-900 disabled:opacity-50"
            >
              {loading ? (
                <span>Signing in...</span>
              ) : (
                <>
                  <span>Sign In</span>
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </button>
          </form>

          {/* Quick Demo Credentials */}
          <div className="mt-8 rounded-2xl border border-slate-800 bg-slate-800/40 p-4">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              Quick Test Credentials
            </p>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => fillQuickCredentials('admin', 'Admin@123')}
                className="rounded-lg border border-slate-700 bg-slate-800/80 p-2 text-left hover:border-indigo-500/50 hover:bg-slate-700/50 transition"
              >
                <p className="text-xs font-semibold text-white">Administrator</p>
                <p className="text-[10px] text-slate-400">admin / Admin@123</p>
              </button>
              <button
                type="button"
                onClick={() => fillQuickCredentials('librarian', 'Lib@123456')}
                className="rounded-lg border border-slate-700 bg-slate-800/80 p-2 text-left hover:border-indigo-500/50 hover:bg-slate-700/50 transition"
              >
                <p className="text-xs font-semibold text-white">Librarian</p>
                <p className="text-[10px] text-slate-400">librarian / Lib@123456</p>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
