import React, { useState, useEffect } from 'react';
import { Save, Library, Sliders, Shield } from 'lucide-react';
import { settingsService } from '../../services/settings.service';
import type { LibrarySettings } from '../../types';
import { FormField } from '../../components/ui/FormField';
import { useAuth } from '../../context/AuthContext';
import toast from 'react-hot-toast';

export const SettingsPage: React.FC = () => {
  const { isAdmin } = useAuth();
  const [settings, setSettings] = useState<Partial<LibrarySettings>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    async function loadSettings() {
      try {
        const data = await settingsService.getSettings();
        setSettings(data);
      } catch {
        toast.error('Failed to load system settings');
      } finally {
        setLoading(false);
      }
    }
    loadSettings();
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdmin) {
      toast.error('Only administrators can modify system settings');
      return;
    }
    setSaving(true);
    try {
      const updated = await settingsService.updateSettings(settings);
      setSettings(updated);
      toast.success('Library settings updated successfully');
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Failed to update settings');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <div className="p-8 text-center text-xs text-slate-400">Loading settings...</div>;
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h2 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
          System Configuration
        </h2>
        <p className="text-xs text-slate-500">
          Configure circulation policies, fines per day, grace periods, and library contact details
        </p>
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        {/* Circulation & Fine Rules */}
        <div className="rounded-2xl bg-white p-6 shadow-sm border border-slate-100 dark:bg-slate-900 dark:border-slate-800 space-y-4">
          <div className="flex items-center gap-2 pb-2 border-b border-slate-100 dark:border-slate-800">
            <Sliders className="h-4 w-4 text-indigo-600" />
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">
              Circulation & Penalty Engine
            </h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField label="Default Loan Period (Days)" required hint="Standard book checkout duration">
              <input
                type="number"
                min="1"
                disabled={!isAdmin}
                value={settings.defaultLoanDays ?? 14}
                onChange={(e) => setSettings({ ...settings, defaultLoanDays: Number(e.target.value) })}
                className="w-full rounded-xl border border-slate-200 bg-slate-50/50 py-2 px-3 text-xs text-slate-900 focus:border-indigo-500 focus:bg-white dark:focus:bg-slate-800 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white disabled:opacity-50"
              />
            </FormField>

            <FormField label="Overdue Fine Rate (₹ per Day)" required hint="Amount charged per day late">
              <input
                type="number"
                step="0.50"
                min="0"
                disabled={!isAdmin}
                value={settings.finePerDay ?? 5}
                onChange={(e) => setSettings({ ...settings, finePerDay: Number(e.target.value) })}
                className="w-full rounded-xl border border-slate-200 bg-slate-50/50 py-2 px-3 text-xs text-slate-900 focus:border-indigo-500 focus:bg-white dark:focus:bg-slate-800 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white disabled:opacity-50"
              />
            </FormField>

            <FormField label="Grace Period (Days)" hint="Days allowed before fines begin accruing">
              <input
                type="number"
                min="0"
                disabled={!isAdmin}
                value={settings.gracePeriodDays ?? 0}
                onChange={(e) => setSettings({ ...settings, gracePeriodDays: Number(e.target.value) })}
                className="w-full rounded-xl border border-slate-200 bg-slate-50/50 py-2 px-3 text-xs text-slate-900 focus:border-indigo-500 focus:bg-white dark:focus:bg-slate-800 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white disabled:opacity-50"
              />
            </FormField>

            <FormField label="Max Books Allowed per Member" required hint="Default borrowing cap">
              <input
                type="number"
                min="1"
                disabled={!isAdmin}
                value={settings.maxBooksPerMember ?? 3}
                onChange={(e) => setSettings({ ...settings, maxBooksPerMember: Number(e.target.value) })}
                className="w-full rounded-xl border border-slate-200 bg-slate-50/50 py-2 px-3 text-xs text-slate-900 focus:border-indigo-500 focus:bg-white dark:focus:bg-slate-800 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white disabled:opacity-50"
              />
            </FormField>
          </div>
        </div>

        {/* Library Info */}
        <div className="rounded-2xl bg-white p-6 shadow-sm border border-slate-100 dark:bg-slate-900 dark:border-slate-800 space-y-4">
          <div className="flex items-center gap-2 pb-2 border-b border-slate-100 dark:border-slate-800">
            <Library className="h-4 w-4 text-indigo-600" />
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">Institution Profile</h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <FormField label="Library Name" required className="sm:col-span-2">
              <input
                type="text"
                disabled={!isAdmin}
                value={settings.libraryName ?? ''}
                onChange={(e) => setSettings({ ...settings, libraryName: e.target.value })}
                className="w-full rounded-xl border border-slate-200 bg-slate-50/50 py-2 px-3 text-xs text-slate-900 focus:border-indigo-500 focus:bg-white dark:focus:bg-slate-800 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white disabled:opacity-50"
              />
            </FormField>

            <FormField label="Official Email">
              <input
                type="email"
                disabled={!isAdmin}
                value={settings.email ?? ''}
                onChange={(e) => setSettings({ ...settings, email: e.target.value })}
                className="w-full rounded-xl border border-slate-200 bg-slate-50/50 py-2 px-3 text-xs text-slate-900 focus:border-indigo-500 focus:bg-white dark:focus:bg-slate-800 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white disabled:opacity-50"
              />
            </FormField>

            <FormField label="Helpline Phone">
              <input
                type="tel"
                disabled={!isAdmin}
                value={settings.phone ?? ''}
                onChange={(e) => setSettings({ ...settings, phone: e.target.value })}
                className="w-full rounded-xl border border-slate-200 bg-slate-50/50 py-2 px-3 text-xs text-slate-900 focus:border-indigo-500 focus:bg-white dark:focus:bg-slate-800 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white disabled:opacity-50"
              />
            </FormField>

            <FormField label="Campus Address" className="sm:col-span-2">
              <textarea
                rows={2}
                disabled={!isAdmin}
                value={settings.address ?? ''}
                onChange={(e) => setSettings({ ...settings, address: e.target.value })}
                className="w-full rounded-xl border border-slate-200 bg-slate-50/50 py-2 px-3 text-xs text-slate-900 focus:border-indigo-500 focus:bg-white dark:focus:bg-slate-800 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-white disabled:opacity-50"
              />
            </FormField>
          </div>
        </div>

        {isAdmin && (
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-5 py-2.5 text-xs font-semibold text-white shadow-sm hover:bg-indigo-500 transition shadow-indigo-600/30 disabled:opacity-50"
            >
              <Save className="h-4 w-4" />
              {saving ? 'Saving Changes...' : 'Save Settings'}
            </button>
          </div>
        )}
      </form>
    </div>
  );
};
