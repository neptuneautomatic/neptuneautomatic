'use client';

import React, { useEffect, useState } from 'react';
import { adminFetch } from '@/lib/adminApi';

interface BackupItem {
  id: string;
  filename: string;
  fileSize: number;
  size?: number;
  type: string;
  status: string;
  createdBy?: string | null;
  createdAt: string;
}

export default function AdminBackupsPage() {
  const [backups, setBackups] = useState<BackupItem[]>([]);
  const [scheduleInterval, setScheduleInterval] = useState('manual');
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [restoringId, setRestoringId] = useState<string | null>(null);
  const [savingSchedule, setSavingSchedule] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const fetchBackups = async () => {
    try {
      setLoading(true);
      const res = await adminFetch('/api/backups/');
      if (res.ok) {
        const data = await res.json();
        setBackups(data.backups || []);
        if (data.scheduleInterval) setScheduleInterval(data.scheduleInterval);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBackups();
  }, []);

  const handleCreateBackup = async () => {
    setGenerating(true);
    setFeedback(null);

    try {
      const res = await adminFetch('/api/backups/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'create' }),
      });

      const d = await res.json();
      if (res.ok) {
        setFeedback({ type: 'success', text: 'Full CMS & database backup snapshot generated successfully!' });
        await fetchBackups();
      } else {
        setFeedback({ type: 'error', text: d.error || 'Failed to create backup' });
      }
    } catch {
      setFeedback({ type: 'error', text: 'Error connecting to server' });
    } finally {
      setGenerating(false);
    }
  };

  const handleRestore = async (b: BackupItem) => {
    if (
      !confirm(
        `Restore snapshot "${b.filename}"?\n\nA pre-restore safety snapshot will be created automatically before restoring pages, posts, products, events, SEO, and redirects.`
      )
    ) {
      return;
    }

    setRestoringId(b.id);
    setFeedback(null);
    try {
      const res = await adminFetch('/api/backups/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'restore', backupId: b.id }),
      });
      const data = await res.json();
      if (res.ok) {
        setFeedback({ type: 'success', text: data.message });
        await fetchBackups();
      } else {
        setFeedback({ type: 'error', text: data.error || 'Failed to restore snapshot.' });
      }
    } catch {
      setFeedback({ type: 'error', text: 'Network error during restore.' });
    } finally {
      setRestoringId(null);
    }
  };

  const handleSaveSchedule = async (val: string) => {
    setScheduleInterval(val);
    setSavingSchedule(true);
    try {
      const res = await adminFetch('/api/backups/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'save_schedule', scheduleInterval: val }),
      });
      if (res.ok) {
        setFeedback({ type: 'success', text: `Backup cadence preference set to "${val}".` });
      }
    } finally {
      setSavingSchedule(false);
    }
  };

  const handleDelete = async (id: string, filename: string) => {
    if (!confirm(`Permanently delete backup "${filename}" from disk and history?`)) return;

    try {
      const res = await adminFetch(`/api/backups/?id=${id}`, { method: 'DELETE' });
      if (res.ok) {
        setFeedback({ type: 'success', text: `Deleted backup "${filename}".` });
        fetchBackups();
      } else {
        const d = await res.json();
        setFeedback({ type: 'error', text: d.error || 'Failed to delete backup' });
      }
    } catch {
      setFeedback({ type: 'error', text: 'Network error' });
    }
  };

  const formatBytes = (bytes?: number | null) => {
    const val = Number(bytes || 0);
    if (!val) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(val) / Math.log(k));
    return parseFloat((val / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
  };

  return (
    <div>
      {/* Header Bar */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '0.75rem' }}>
        <div>
          <h2 style={{ fontSize: '1.3rem', fontWeight: 800, color: '#0F172A', margin: 0 }}>
            Backups & Disaster Recovery
          </h2>
          <p style={{ fontSize: '0.82rem', color: '#64748B', margin: '2px 0 0 0' }}>
            Generate, download, schedule, and safely restore snapshots across all CMS tables (with automatic pre-restore safety capture)
          </p>
        </div>

        <div style={{ display: 'flex', gap: '0.6rem', alignItems: 'center' }}>
          <select
            value={scheduleInterval}
            disabled={savingSchedule}
            onChange={(e) => handleSaveSchedule(e.target.value)}
            className="admin-select"
            style={{ width: 'auto', fontSize: '0.82rem' }}
          >
            <option value="manual">Schedule: Manual Only</option>
            <option value="daily">Schedule: Daily Automated</option>
            <option value="weekly">Schedule: Weekly Automated</option>
          </select>

          <button
            onClick={handleCreateBackup}
            disabled={generating}
            className="admin-btn admin-btn-primary"
          >
            {generating ? 'Creating Snapshot...' : '+ Create Backup Now'}
          </button>
        </div>
      </div>

      {feedback && (
        <div
          style={{
            padding: '0.75rem 1.15rem',
            borderRadius: 8,
            marginBottom: '1.15rem',
            fontSize: '0.85rem',
            fontWeight: 600,
            backgroundColor: feedback.type === 'success' ? '#DCFCE7' : '#FEE2E2',
            color: feedback.type === 'success' ? '#166534' : '#991B1B',
            border: `1px solid ${feedback.type === 'success' ? '#BBF7D0' : '#FECACA'}`,
          }}
        >
          {feedback.text}
        </div>
      )}

      {/* Info Card */}
      <div className="admin-card" style={{ backgroundColor: '#F0FDF4', borderColor: '#BBF7D0', marginBottom: '1.5rem', padding: '1rem 1.25rem' }}>
        <div style={{ fontWeight: 700, color: '#166534', fontSize: '0.88rem' }}>
          Relational Snapshot Protection & Non-Destructive Recovery
        </div>
        <p style={{ margin: '0.25rem 0 0 0', fontSize: '0.81rem', color: '#15803D' }}>
          Snapshots include Pages, Blogs, Events, Authors, Comments, Products, Categories, Custom Fields, Visual Templates, Menus, Forms, SEO Metadata, Redirects, Conversion Funnels, and llms.txt versions. Restoring automatically saves a Pre-Restore Safety Snapshot first.
        </p>
      </div>

      {/* Backups Table */}
      <div className="admin-table-container">
        <table className="admin-table">
          <thead>
            <tr>
              <th>Backup Archive</th>
              <th>Type</th>
              <th>File Size</th>
              <th>Created By</th>
              <th>Status</th>
              <th>Generated At</th>
              <th style={{ textAlign: 'right' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={7} style={{ textAlign: 'center', padding: '2rem', color: '#6B7280' }}>
                  Loading backup history...
                </td>
              </tr>
            ) : backups.length === 0 ? (
              <tr>
                <td colSpan={7} style={{ textAlign: 'center', padding: '2rem', color: '#9CA3AF' }}>
                  No backup archives generated yet. Click &quot;+ Create Backup Now&quot; above.
                </td>
              </tr>
            ) : (
              backups.map((b) => (
                <tr key={b.id}>
                  <td>
                    <div style={{ fontWeight: 700, color: '#111827', fontSize: '0.84rem' }}>{b.filename}</div>
                  </td>
                  <td>
                    <span style={{ fontSize: '0.76rem', color: '#01358b', fontWeight: 700, backgroundColor: '#EFF6FF', padding: '2px 8px', borderRadius: 999 }}>
                      {b.type.toUpperCase()}
                    </span>
                  </td>
                  <td style={{ fontSize: '0.82rem', fontWeight: 600, color: '#334155' }}>
                    {formatBytes(b.fileSize ?? b.size)}
                  </td>
                  <td style={{ fontSize: '0.8rem', color: '#475569' }}>
                    {b.createdBy || 'System'}
                  </td>
                  <td>
                    <span className={`admin-status-badge badge-${b.status}`}>
                      {b.status}
                    </span>
                  </td>
                  <td style={{ fontSize: '0.78rem', color: '#64748B' }}>
                    {new Date(b.createdAt).toLocaleString()}
                  </td>
                  <td style={{ textAlign: 'right' }}>
                    <div style={{ display: 'inline-flex', gap: '0.4rem' }}>
                      <a
                        href={`/api/backups?download=${b.id}`}
                        download={b.filename}
                        className="admin-btn admin-btn-secondary admin-btn-sm"
                      >
                        Download
                      </a>
                      <button
                        type="button"
                        disabled={restoringId === b.id}
                        onClick={() => handleRestore(b)}
                        className="admin-btn admin-btn-secondary admin-btn-sm"
                      >
                        {restoringId === b.id ? 'Restoring...' : 'Restore'}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(b.id, b.filename)}
                        className="admin-btn admin-btn-danger admin-btn-sm"
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
