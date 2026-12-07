import React, { useState, useEffect } from 'react';
import { Database, Download, Upload, ShieldAlert, CheckCircle, RefreshCw } from 'lucide-react';
import { backupService } from '../../services/backup.service';
import { TableSkeleton } from '../../components/ui/LoadingSkeleton';
import toast from 'react-hot-toast';

export const BackupPage: React.FC = () => {
  const [backups, setBackups] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);

  const fetchBackups = async () => {
    setLoading(true);
    try {
      const data = await backupService.listBackups();
      setBackups(data);
    } catch {
      // quiet fallback
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBackups();
  }, []);

  const handleCreateBackup = async () => {
    setCreating(true);
    try {
      const res = await backupService.createBackup();
      toast.success('System backup snapshot created successfully');
      // If server sends download or json
      if (res && res.data) {
        const blob = new Blob([JSON.stringify(res.data, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `lms_backup_${new Date().toISOString().split('T')[0]}.json`;
        a.click();
      }
      fetchBackups();
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Backup creation failed');
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
            Database Backup & Recovery
          </h2>
          <p className="text-xs text-slate-500">
            Export full JSON snapshots of catalogs, members, loans, and settings
          </p>
        </div>
        <button
          onClick={handleCreateBackup}
          disabled={creating}
          className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-indigo-500 transition shadow-indigo-600/20 disabled:opacity-50"
        >
          <Database className="h-4 w-4" />
          {creating ? 'Generating Snapshot...' : 'Create Backup Snapshot'}
        </button>
      </div>

      <div className="rounded-2xl bg-white p-6 shadow-sm border border-slate-100 dark:bg-slate-900 dark:border-slate-800 space-y-4">
        <h3 className="text-sm font-bold text-slate-900 dark:text-white">Automated Snapshot History</h3>
        <p className="text-xs text-slate-500">
          Recent archives stored on the server volume
        </p>

        {loading ? (
          <TableSkeleton rows={4} cols={3} />
        ) : backups.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-200 p-8 text-center text-xs text-slate-400 dark:border-slate-800">
            Click "Create Backup Snapshot" to generate your first full archive.
          </div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {backups.map((b, i) => (
              <div key={i} className="flex items-center justify-between py-3">
                <div className="flex items-center gap-3">
                  <Database className="h-4 w-4 text-indigo-600" />
                  <div>
                    <p className="text-xs font-bold text-slate-900 dark:text-white">{b.filename || `Backup_${i+1}`}</p>
                    <p className="text-[11px] text-slate-400">{b.createdAt || new Date().toLocaleString()}</p>
                  </div>
                </div>
                <span className="text-xs font-medium text-slate-500">{b.size || 'JSON Format'}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
