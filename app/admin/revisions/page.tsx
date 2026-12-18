'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { adminFetch } from '@/lib/adminApi';

export default function AdminRevisionsPage() {
  const [revisions, setRevisions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [typeFilter, setTypeFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [selectedRev, setSelectedRev] = useState<any>(null);
  const [compareRev, setCompareRev] = useState<any>(null);
  const [restoringId, setRestoringId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState('');

  const loadRevisions = useCallback(async () => {
    setLoading(true);
    try {
      const res = await adminFetch(`/api/revisions/?type=${typeFilter}`);
      if (res.ok) {
        const d = await res.json();
        setRevisions(d.revisions || []);
      }
    } finally {
      setLoading(false);
    }
  }, [typeFilter]);

  useEffect(() => {
    loadRevisions();
  }, [loadRevisions]);

  const handleRestore = async (rev: any) => {
    if (!confirm(`Restore revision for "${rev.title}"? A snapshot of current state will be preserved automatically.`)) return;
    setRestoringId(rev.id);
    setFeedback('');
    try {
      const res = await adminFetch('/api/revisions/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ source: rev.source, revisionId: rev.id }),
      });
      const d = await res.json();
      if (res.ok) {
        setFeedback(d.message || 'Revision restored cleanly.');
        await loadRevisions();
      } else {
        alert(d.error || 'Could not restore revision');
      }
    } finally {
      setRestoringId(null);
    }
  };

  const filtered = revisions.filter((r) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      String(r.title || '').toLowerCase().includes(q) ||
      String(r.entityType || '').toLowerCase().includes(q) ||
      String(r.authorName || '').toLowerCase().includes(q) ||
      String(r.summary || '').toLowerCase().includes(q)
    );
  });

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h2 style={{ fontSize: '1.4rem', fontWeight: 800, color: '#111827', margin: '0 0 0.25rem 0' }}>
            Revision History &amp; Version Restoration
          </h2>
          <p style={{ fontSize: '0.86rem', color: '#6B7280', margin: 0 }}>
            Inspect historical edits, compare snapshots, and restore previous versions across Pages, Blogs, Products, Events, and Templates without erasing history.
          </p>
        </div>
        <button onClick={loadRevisions} className="admin-btn admin-btn-secondary">Refresh Revisions</button>
      </div>

      {feedback && (
        <div style={{ padding: '0.75rem 1rem', backgroundColor: '#DCFCE7', color: '#15803D', borderRadius: 8, marginBottom: '1rem', fontSize: '0.86rem', fontWeight: 600 }}>
          {feedback}
        </div>
      )}

      <div className="admin-card" style={{ padding: '1rem 1.25rem', marginBottom: '1.25rem' }}>
        <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', alignItems: 'center' }}>
          <input
            type="text"
            className="admin-input"
            placeholder="Search by title, author, or change summary..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ flex: 1, minWidth: 240 }}
          />
          <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} className="admin-select" style={{ width: 190 }}>
            <option value="all">All Content Types</option>
            <option value="page">Pages</option>
            <option value="post">Blog Posts</option>
            <option value="product">Products</option>
            <option value="event">Events</option>
            <option value="template">Visual Templates</option>
            <option value="author">Authors</option>
          </select>
        </div>
      </div>

      <div className="admin-table-container">
        <table className="admin-table">
          <thead>
            <tr>
              <th>Type</th>
              <th>Record Title</th>
              <th>Summary</th>
              <th>Modified By</th>
              <th>Timestamp</th>
              <th style={{ textAlign: 'right' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={6} style={{ textAlign: 'center', padding: '2.5rem', color: '#64748B' }}>Loading revision timeline...</td></tr>
            ) : filtered.length === 0 ? (
              <tr><td colSpan={6} style={{ textAlign: 'center', padding: '2.5rem', color: '#94A3B8' }}>No revisions recorded yet.</td></tr>
            ) : (
              filtered.map((rev) => (
                <tr key={`${rev.source}-${rev.id}`}>
                  <td><span className="admin-badge admin-badge-primary" style={{ textTransform: 'uppercase' }}>{rev.entityType}</span></td>
                  <td>
                    <div style={{ fontWeight: 700, color: '#0F172A' }}>{rev.title}</div>
                    {rev.slug && <div style={{ fontSize: '0.74rem', color: '#64748B' }}>/{rev.slug}</div>}
                  </td>
                  <td style={{ fontSize: '0.84rem', color: '#334155' }}>{rev.summary}</td>
                  <td style={{ fontSize: '0.82rem', fontWeight: 600 }}>{rev.authorName}</td>
                  <td style={{ fontSize: '0.76rem', color: '#64748B' }}>{new Date(rev.createdAt).toLocaleString()}</td>
                  <td style={{ textAlign: 'right' }}>
                    <div style={{ display: 'inline-flex', gap: '0.35rem' }}>
                      <button onClick={() => setSelectedRev(rev)} className="admin-btn admin-btn-secondary admin-btn-sm">
                        Inspect
                      </button>
                      <button
                        onClick={() => setCompareRev(compareRev?.id === rev.id ? null : rev)}
                        className="admin-btn admin-btn-secondary admin-btn-sm"
                        style={{ backgroundColor: compareRev?.id === rev.id ? '#EFF6FF' : undefined }}
                      >
                        {compareRev?.id === rev.id ? 'Compare Target ✓' : 'Select Compare'}
                      </button>
                      {rev.source !== 'systemRevision' && (
                        <button
                          disabled={restoringId === rev.id}
                          onClick={() => handleRestore(rev)}
                          className="admin-btn admin-btn-primary admin-btn-sm"
                        >
                          {restoringId === rev.id ? 'Restoring...' : 'Restore'}
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Inspect / Compare Side-by-Side Modal */}
      {selectedRev && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(15,23,42,0.55)', zIndex: 1000, overflowY: 'auto', padding: '2rem 1rem' }}>
          <div style={{ maxWidth: compareRev ? 1020 : 680, margin: '0 auto', backgroundColor: '#fff', borderRadius: 12, padding: '1.5rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', borderBottom: '1px solid #E2E8F0', paddingBottom: '0.75rem' }}>
              <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 800 }}>
                {compareRev ? 'Side-by-Side Revision Comparison' : `Revision Snapshot: ${selectedRev.title}`}
              </h3>
              <button onClick={() => setSelectedRev(null)} className="admin-btn admin-btn-secondary admin-btn-sm">Close</button>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: compareRev ? '1fr 1fr' : '1fr', gap: '1rem' }}>
              <div>
                <div style={{ fontSize: '0.78rem', fontWeight: 800, marginBottom: '0.4rem', color: '#01358b' }}>
                  {selectedRev.summary} · {new Date(selectedRev.createdAt).toLocaleString()}
                </div>
                <pre style={{ backgroundColor: '#0F172A', color: '#E2E8F0', padding: '0.85rem', borderRadius: 8, fontSize: '0.74rem', maxHeight: 420, overflow: 'auto' }}>
                  {JSON.stringify(selectedRev.snapshot, null, 2)}
                </pre>
              </div>
              {compareRev && (
                <div>
                  <div style={{ fontSize: '0.78rem', fontWeight: 800, marginBottom: '0.4rem', color: '#15803D' }}>
                    Compared With: {compareRev.summary} · {new Date(compareRev.createdAt).toLocaleString()}
                  </div>
                  <pre style={{ backgroundColor: '#0F172A', color: '#86EFAC', padding: '0.85rem', borderRadius: 8, fontSize: '0.74rem', maxHeight: 420, overflow: 'auto' }}>
                    {JSON.stringify(compareRev.snapshot, null, 2)}
                  </pre>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
