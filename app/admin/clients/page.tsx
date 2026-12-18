'use client';

import React, { useEffect, useState } from 'react';
import { adminFetch } from '@/lib/adminApi';

interface DbClient {
  id: string;
  clientId: string;
  name: string;
  logoSrc: string;
  category: string;
  sectorLabel: string;
  featured: boolean;
  highlight?: string | null;
  orderIndex: number;
}

const SECTOR_OPTIONS = [
  { id: 'government-defense', label: 'Govt, Defense & Embassies' },
  { id: 'banking-financial', label: 'Banking & Financial' },
  { id: 'real-estate-tech-parks', label: 'Tech Parks & Real Estate' },
  { id: 'it-data-centers', label: 'IT, Telecom & Data Centers' },
  { id: 'industrial-automotive', label: 'Industrial & Automotive' },
  { id: 'luxury-hospitality', label: 'Luxury Hospitality' },
  { id: 'healthcare-education', label: 'Healthcare & Institutions' },
];

export default function AdminClientsPage() {
  const [clients, setClients] = useState<DbClient[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<'create' | 'edit'>('create');
  const [currentId, setCurrentId] = useState<string | null>(null);

  const [name, setName] = useState('');
  const [logoSrc, setLogoSrc] = useState('/assets/images/clients/');
  const [category, setCategory] = useState('government-defense');
  const [sectorLabel, setSectorLabel] = useState('Government & Aviation');
  const [featured, setFeatured] = useState(false);
  const [highlight, setHighlight] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState('');

  const fetchClients = async () => {
    try {
      setLoading(true);
      const res = await adminFetch('/api/clients/');
      if (res.ok) {
        const data = await res.json();
        setClients(data.clients || []);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchClients();
  }, []);

  const openCreate = () => {
    setModalMode('create');
    setCurrentId(null);
    setName('');
    setLogoSrc('/assets/images/clients/');
    setCategory('government-defense');
    setSectorLabel('Commercial / Enterprise');
    setFeatured(false);
    setHighlight('');
    setFeedback('');
    setIsModalOpen(true);
  };

  const openEdit = (c: DbClient) => {
    setModalMode('edit');
    setCurrentId(c.id);
    setName(c.name);
    setLogoSrc(c.logoSrc);
    setCategory(c.category);
    setSectorLabel(c.sectorLabel);
    setFeatured(c.featured);
    setHighlight(c.highlight || '');
    setFeedback('');
    setIsModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setFeedback('');

    try {
      const method = modalMode === 'create' ? 'POST' : 'PUT';
      const payload = {
        id: currentId,
        name,
        logoSrc,
        category,
        sectorLabel,
        featured,
        highlight,
      };
      const res = await adminFetch('/api/clients/', {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to save client');
      setIsModalOpen(false);
      await fetchClients();
    } catch (err: any) {
      setFeedback(err.message || 'Failed to save client');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string, clientName: string) => {
    if (!confirm(`Remove "${clientName}" from clientele directory?`)) return;
    try {
      const res = await adminFetch(`/api/clients/?id=${id}`, { method: 'DELETE' });
      if (res.ok) {
        await fetchClients();
      } else {
        const d = await res.json();
        alert(d.error || 'Failed to delete client');
      }
    } catch {
      alert('Network error deleting client');
    }
  };

  const filtered = clients.filter((c) => {
    if (categoryFilter !== 'all' && c.category !== categoryFilter) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        c.name.toLowerCase().includes(q) ||
        c.sectorLabel.toLowerCase().includes(q) ||
        (c.highlight && c.highlight.toLowerCase().includes(q))
      );
    }
    return true;
  });

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h2 style={{ fontSize: '1.45rem', fontWeight: 800, color: '#111827', margin: '0 0 0.25rem 0' }}>
            Clientele &amp; Landmark Deployments CMS
          </h2>
          <p style={{ fontSize: '0.88rem', color: '#6B7280', margin: 0 }}>
            Manage client logos, sectors, and highlights synced live to the homepage marquee and /clientele directory.
          </p>
        </div>
        <button onClick={openCreate} className="admin-btn admin-btn-primary">
          + Add Client
        </button>
      </div>

      <div className="admin-card" style={{ marginBottom: '1.5rem', padding: '1rem 1.25rem' }}>
        <div style={{ display: 'flex', gap: '1rem', alignItems: 'center', flexWrap: 'wrap' }}>
          <div style={{ flex: 1, minWidth: '220px' }}>
            <input
              type="text"
              placeholder="Search clients by name or sector..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="admin-input"
            />
          </div>
          <div style={{ minWidth: '220px' }}>
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="admin-select"
            >
              <option value="all">All Industry Sectors ({clients.length})</option>
              {SECTOR_OPTIONS.map((s) => (
                <option key={s.id} value={s.id}>{s.label}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <div className="admin-table-container">
        <table className="admin-table">
          <thead>
            <tr>
              <th>Client / Organization</th>
              <th>Sector</th>
              <th>Featured</th>
              <th>Highlight</th>
              <th style={{ textAlign: 'right' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={5} style={{ textAlign: 'center', padding: '3rem', color: '#6B7280' }}>
                  Loading clientele...
                </td>
              </tr>
            ) : filtered.length === 0 ? (
              <tr>
                <td colSpan={5} style={{ textAlign: 'center', padding: '3rem', color: '#9CA3AF' }}>
                  No clients matched.
                </td>
              </tr>
            ) : (
              filtered.map((c) => (
                <tr key={c.id}>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={c.logoSrc}
                        alt={c.name}
                        style={{ width: 48, height: 34, objectFit: 'contain', backgroundColor: '#F8FAFC', borderRadius: 4, border: '1px solid #E2E8F0', padding: 2 }}
                      />
                      <div>
                        <div style={{ fontWeight: 600, color: '#111827' }}>{c.name}</div>
                        <div style={{ fontSize: '0.72rem', color: '#6B7280' }}>{c.sectorLabel}</div>
                      </div>
                    </div>
                  </td>
                  <td>
                    <span className="admin-badge admin-badge-primary">{c.category}</span>
                  </td>
                  <td>
                    {c.featured ? (
                      <span style={{ color: '#059669', fontWeight: 700, fontSize: '0.8rem' }}>Yes</span>
                    ) : (
                      <span style={{ color: '#9CA3AF', fontSize: '0.8rem' }}>No</span>
                    )}
                  </td>
                  <td style={{ fontSize: '0.78rem', color: '#475569', maxWidth: '280px' }}>
                    {c.highlight || '—'}
                  </td>
                  <td style={{ textAlign: 'right' }}>
                    <div style={{ display: 'inline-flex', gap: '0.4rem' }}>
                      <button onClick={() => openEdit(c)} className="admin-btn admin-btn-secondary admin-btn-sm">
                        Edit
                      </button>
                      <button
                        onClick={() => handleDelete(c.id, c.name)}
                        className="admin-btn admin-btn-secondary admin-btn-sm"
                        style={{ color: '#DC2626' }}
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

      {isModalOpen && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(15, 23, 42, 0.55)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
            padding: '1rem',
          }}
        >
          <div className="admin-card" style={{ width: '100%', maxWidth: '540px', maxHeight: '90vh', overflowY: 'auto' }}>
            <div className="admin-card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 className="admin-card-title">{modalMode === 'create' ? 'Add Client' : 'Edit Client'}</h3>
              <button onClick={() => setIsModalOpen(false)} style={{ background: 'none', border: 'none', fontSize: '1.25rem', cursor: 'pointer' }}>&times;</button>
            </div>
            {feedback && (
              <div style={{ padding: '0.65rem 0.9rem', background: '#FEF2F2', color: '#B91C1C', borderRadius: 6, marginBottom: '1rem', fontSize: '0.85rem' }}>
                {feedback}
              </div>
            )}
            <form onSubmit={handleSave}>
              <div className="admin-form-group">
                <label className="admin-label">Organization Name *</label>
                <input type="text" required value={name} onChange={(e) => setName(e.target.value)} className="admin-input" />
              </div>
              <div className="admin-form-group">
                <label className="admin-label">Logo URL / Path *</label>
                <input type="text" required value={logoSrc} onChange={(e) => setLogoSrc(e.target.value)} className="admin-input" />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div className="admin-form-group">
                  <label className="admin-label">Industry Category *</label>
                  <select value={category} onChange={(e) => setCategory(e.target.value)} className="admin-select">
                    {SECTOR_OPTIONS.map((s) => (
                      <option key={s.id} value={s.id}>{s.label}</option>
                    ))}
                  </select>
                </div>
                <div className="admin-form-group">
                  <label className="admin-label">Sector Badge Label *</label>
                  <input type="text" required value={sectorLabel} onChange={(e) => setSectorLabel(e.target.value)} className="admin-input" />
                </div>
              </div>
              <div className="admin-form-group">
                <label className="admin-label">Deployment Highlight (Optional)</label>
                <textarea rows={2} value={highlight} onChange={(e) => setHighlight(e.target.value)} className="admin-textarea" />
              </div>
              <div className="admin-form-group" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <input type="checkbox" id="clientFeatured" checked={featured} onChange={(e) => setFeatured(e.target.checked)} />
                <label htmlFor="clientFeatured" style={{ fontSize: '0.85rem', fontWeight: 600 }}>Featured Landmark Deployment</label>
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '1.25rem' }}>
                <button type="button" onClick={() => setIsModalOpen(false)} className="admin-btn admin-btn-secondary">Cancel</button>
                <button type="submit" disabled={submitting} className="admin-btn admin-btn-primary">
                  {submitting ? 'Saving...' : 'Save Client'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
