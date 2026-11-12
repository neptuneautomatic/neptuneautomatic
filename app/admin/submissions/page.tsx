'use client';

import React, { useEffect, useState } from 'react';
import { useAdmin } from '../components/AdminContext';
import { adminFetch } from '@/lib/adminApi';

interface SubmissionItem {
  id: string;
  data?: any;
  dataJson?: string | null;
  name?: string | null;
  email?: string | null;
  phone?: string | null;
  company?: string | null;
  subject?: string | null;
  message?: string | null;
  status: string;
  notes?: string | null;
  internalNotes?: string | null;
  ipAddress?: string | null;
  sourcePage?: string | null;
  createdAt: string;
  form?: {
    id: string;
    title: string;
    slug?: string;
  };
}

export default function AdminSubmissionsPage() {
  const { refreshStats } = useAdmin();
  const [submissions, setSubmissions] = useState<SubmissionItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('all');
  const [search, setSearch] = useState('');

  // Selected Submission Modal
  const [selected, setSelected] = useState<SubmissionItem | null>(null);
  const [modalStatus, setModalStatus] = useState('pending');
  const [modalNotes, setModalNotes] = useState('');
  const [savingNotes, setSavingNotes] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);

  const fetchSubmissions = async () => {
    try {
      setLoading(true);
      const url = statusFilter === 'all' ? '/api/submissions/' : `/api/submissions/?status=${statusFilter}`;
      const res = await adminFetch(url);
      if (res.ok) {
        const data = await res.json();
        setSubmissions(data.submissions || []);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSubmissions();
  }, [statusFilter]);

  const openDetailModal = (sub: SubmissionItem) => {
    setSelected(sub);
    setModalStatus(sub.status);
    setModalNotes(sub.notes || sub.internalNotes || '');
    setSavedSuccess(false);
  };

  const handleUpdateStatusAndNotes = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected) return;
    setSavingNotes(true);
    setSavedSuccess(false);

    try {
      const res = await adminFetch('/api/submissions/', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: selected.id,
          status: modalStatus,
          notes: modalNotes,
          internalNotes: modalNotes,
        }),
      });

      if (res.ok) {
        setSavedSuccess(true);
        await fetchSubmissions();
        await refreshStats();
        setTimeout(() => setSavedSuccess(false), 2500);
      } else {
        const d = await res.json();
        alert(d.error || 'Failed to update submission');
      }
    } catch {
      alert('Error connecting to server');
    } finally {
      setSavingNotes(false);
    }
  };

  const handleQuickStatus = async (id: string, newStatus: string) => {
    try {
      const res = await adminFetch('/api/submissions/', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, status: newStatus }),
      });
      if (res.ok) {
        await fetchSubmissions();
        await refreshStats();
      }
    } catch (e) {
      console.error('Quick status update failed', e);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to permanently delete this submission?')) return;

    try {
      const res = await adminFetch(`/api/submissions/?id=${id}`, { method: 'DELETE' });
      if (res.ok) {
        if (selected?.id === id) setSelected(null);
        await fetchSubmissions();
        await refreshStats();
      } else {
        const d = await res.json();
        alert(d.error || 'Failed to delete');
      }
    } catch {
      alert('Network error');
    }
  };

  // Counts for top KPI pills
  const counts = {
    all: submissions.length,
    pending: submissions.filter((s) => s.status === 'pending').length,
    contacted: submissions.filter((s) => s.status === 'contacted').length,
    resolved: submissions.filter((s) => s.status === 'resolved').length,
  };

  const filtered = submissions.filter((sub) => {
    const dataStr = typeof sub?.data === 'string' ? sub.data : JSON.stringify(sub || {});
    const nameStr = sub?.name || '';
    const emailStr = sub?.email || '';
    const phoneStr = sub?.phone || '';
    const compStr = sub?.company || '';
    const subjectStr = sub?.subject || '';
    const searchTarget = `${dataStr} ${nameStr} ${emailStr} ${phoneStr} ${compStr} ${subjectStr}`.toLowerCase();
    return searchTarget.includes(search.toLowerCase());
  });

  return (
    <div>
      {/* Top Banner & KPI Stat Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '1rem', marginBottom: '1.5rem' }}>
        <div
          onClick={() => setStatusFilter('all')}
          style={{
            backgroundColor: '#FFFFFF',
            border: statusFilter === 'all' ? '2px solid #01358b' : '1px solid #E5E7EB',
            borderRadius: '12px',
            padding: '1.15rem 1.25rem',
            cursor: 'pointer',
            boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
            transition: 'all 0.15s ease',
          }}
        >
          <div style={{ fontSize: '0.78rem', color: '#6B7280', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
            Total Inquiries &amp; RFQs
          </div>
          <div style={{ fontSize: '1.75rem', fontWeight: 800, color: '#111827', margin: '0.35rem 0 0' }}>
            {counts.all}
          </div>
        </div>

        <div
          onClick={() => setStatusFilter('pending')}
          style={{
            backgroundColor: '#FFFFFF',
            border: statusFilter === 'pending' ? '2px solid #D32628' : '1px solid #E5E7EB',
            borderRadius: '12px',
            padding: '1.15rem 1.25rem',
            cursor: 'pointer',
            boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
            borderLeft: '4px solid #D32628',
            transition: 'all 0.15s ease',
          }}
        >
          <div style={{ fontSize: '0.78rem', color: '#DC2626', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', display: 'flex', alignItems: 'center', gap: '4px' }}>
            <span>⏳ Pending Review</span>
          </div>
          <div style={{ fontSize: '1.75rem', fontWeight: 800, color: '#D32628', margin: '0.35rem 0 0' }}>
            {counts.pending}
          </div>
        </div>

        <div
          onClick={() => setStatusFilter('contacted')}
          style={{
            backgroundColor: '#FFFFFF',
            border: statusFilter === 'contacted' ? '2px solid #0284C7' : '1px solid #E5E7EB',
            borderRadius: '12px',
            padding: '1.15rem 1.25rem',
            cursor: 'pointer',
            boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
            borderLeft: '4px solid #0284C7',
            transition: 'all 0.15s ease',
          }}
        >
          <div style={{ fontSize: '0.78rem', color: '#0284C7', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
            📞 In Touch / Contacted
          </div>
          <div style={{ fontSize: '1.75rem', fontWeight: 800, color: '#0369A1', margin: '0.35rem 0 0' }}>
            {counts.contacted}
          </div>
        </div>

        <div
          onClick={() => setStatusFilter('resolved')}
          style={{
            backgroundColor: '#FFFFFF',
            border: statusFilter === 'resolved' ? '2px solid #059669' : '1px solid #E5E7EB',
            borderRadius: '12px',
            padding: '1.15rem 1.25rem',
            cursor: 'pointer',
            boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
            borderLeft: '4px solid #059669',
            transition: 'all 0.15s ease',
          }}
        >
          <div style={{ fontSize: '0.78rem', color: '#059669', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
            ✓ Qualified &amp; Closed
          </div>
          <div style={{ fontSize: '1.75rem', fontWeight: 800, color: '#047857', margin: '0.35rem 0 0' }}>
            {counts.resolved}
          </div>
        </div>
      </div>

      {/* Action Header & Search Bar */}
      <div style={{
        backgroundColor: '#FFFFFF',
        border: '1px solid #E5E7EB',
        borderRadius: '12px',
        padding: '1.25rem 1.5rem',
        marginBottom: '1.25rem',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '1rem',
      }}>
        {/* Status Filter Tabs */}
        <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
          {[
            { id: 'all', label: 'All Submissions' },
            { id: 'pending', label: 'Pending' },
            { id: 'contacted', label: 'Contacted' },
            { id: 'resolved', label: 'Resolved' },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setStatusFilter(tab.id)}
              style={{
                padding: '0.45rem 0.9rem',
                borderRadius: '8px',
                fontSize: '0.82rem',
                fontWeight: statusFilter === tab.id ? 700 : 500,
                backgroundColor: statusFilter === tab.id ? '#01358b' : '#F3F4F6',
                color: statusFilter === tab.id ? '#FFFFFF' : '#4B5563',
                border: 'none',
                cursor: 'pointer',
                transition: 'all 0.15s ease',
              }}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Search & Export Buttons */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          <div style={{ position: 'relative' }}>
            <input
              type="text"
              placeholder="Search name, email, company..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="admin-input"
              style={{ width: '260px', paddingLeft: '2.1rem', fontSize: '0.82rem' }}
            />
            <svg
              style={{ position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)', color: '#9CA3AF' }}
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <circle cx="11" cy="11" r="8" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
          </div>

          <a
            href={`/api/submissions/export?status=${statusFilter}`}
            className="admin-btn admin-btn-secondary admin-btn-sm"
            style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
              <polyline points="7 10 12 15 17 10" />
              <line x1="12" y1="15" x2="12" y2="3" />
            </svg>
            Export CSV
          </a>
        </div>
      </div>

      {/* Submissions Data Table */}
      <div className="admin-table-container">
        <table className="admin-table">
          <thead>
            <tr>
              <th>Submitter &amp; Organization</th>
              <th>Contact Details</th>
              <th>Subject / Form Type</th>
              <th>Received Date</th>
              <th>Status</th>
              <th style={{ textAlign: 'right' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={6} style={{ textAlign: 'center', padding: '3rem', color: '#6B7280' }}>
                  Loading leads and inquiry submissions...
                </td>
              </tr>
            ) : filtered.length === 0 ? (
              <tr>
                <td colSpan={6} style={{ textAlign: 'center', padding: '3.5rem', color: '#9CA3AF' }}>
                  <div style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>📭</div>
                  <div style={{ fontWeight: 600, color: '#374151', fontSize: '0.95rem' }}>No inquiries found</div>
                  <p style={{ margin: '4px 0 0 0', fontSize: '0.82rem' }}>
                    {search ? 'Try clearing your search query.' : 'New customer quotation requests will populate here automatically.'}
                  </p>
                </td>
              </tr>
            ) : (
              filtered.map((sub: any) => {
                let dataObj: any = {};
                if (sub?.data && typeof sub.data === 'object') {
                  dataObj = sub.data;
                } else if (sub?.dataJson) {
                  try {
                    dataObj = typeof sub.dataJson === 'string' ? JSON.parse(sub.dataJson) : sub.dataJson;
                  } catch {}
                }

                const name = String(sub?.name || dataObj?.name || dataObj?.fullName || 'Anonymous');
                const company = String(sub?.company || dataObj?.company || dataObj?.organization || '');
                const email = String(sub?.email || dataObj?.email || '');
                const phone = String(sub?.phone || dataObj?.phone || dataObj?.mobile || '');
                const subject = String(sub?.subject || dataObj?.subject || dataObj?.interest || dataObj?.product || 'Website Enquiry');
                const formTitle = sub?.form?.title || (sub.formSlug === 'rfq_cart' ? 'Cart RFQ Package' : sub.formSlug === 'rfq_drawer' ? 'Quick Drawer RFQ' : sub.formSlug === 'job_application' ? 'Career Application' : sub.formSlug === 'newsletter' ? 'Technical Newsletter' : 'Contact Form');

                return (
                  <tr key={sub.id}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                        <div style={{
                          width: 34,
                          height: 34,
                          borderRadius: '50%',
                          backgroundColor: '#E0F2FE',
                          color: '#0369A1',
                          fontWeight: 700,
                          fontSize: '0.82rem',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexShrink: 0,
                        }}>
                          {name.charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <div style={{ fontWeight: 700, color: '#111827', fontSize: '0.88rem' }}>{name}</div>
                          {company && (
                            <div style={{ fontSize: '0.75rem', color: '#4B5563', fontWeight: 500 }}>
                              🏢 {company}
                            </div>
                          )}
                        </div>
                      </div>
                    </td>

                    <td>
                      <div style={{ fontSize: '0.82rem' }}>
                        {email && (
                          <div>
                            <a href={`mailto:${email}`} style={{ color: '#01358b', textDecoration: 'none', fontWeight: 500 }}>
                              ✉️ {email}
                            </a>
                          </div>
                        )}
                        {phone && (
                          <div style={{ marginTop: '2px' }}>
                            <a href={`tel:${phone}`} style={{ color: '#4B5563', textDecoration: 'none', fontSize: '0.76rem' }}>
                              📞 {phone}
                            </a>
                          </div>
                        )}
                      </div>
                    </td>

                    <td>
                      <div style={{ fontWeight: 600, color: '#1E293B', fontSize: '0.82rem' }}>
                        {subject}
                      </div>
                      <div style={{ display: 'inline-block', fontSize: '0.7rem', color: '#0284C7', backgroundColor: '#F0F9FF', padding: '0.1rem 0.45rem', borderRadius: 4, fontWeight: 600, marginTop: 2 }}>
                        {formTitle}
                      </div>
                    </td>

                    <td style={{ fontSize: '0.78rem', color: '#6B7280' }}>
                      {new Date(sub.createdAt).toLocaleDateString()}
                      <div style={{ fontSize: '0.7rem', color: '#9CA3AF' }}>
                        {new Date(sub.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </div>
                    </td>

                    <td>
                      <span className={`admin-status-badge badge-${sub.status}`}>
                        {sub.status === 'pending' ? '⏳ Pending' : sub.status === 'contacted' ? '📞 Contacted' : sub.status === 'resolved' ? '✓ Resolved' : sub.status}
                      </span>
                    </td>

                    <td style={{ textAlign: 'right' }}>
                      <div style={{ display: 'inline-flex', gap: '0.35rem', alignItems: 'center' }}>
                        {sub.status === 'pending' && (
                          <button
                            onClick={() => handleQuickStatus(sub.id, 'contacted')}
                            className="admin-btn admin-btn-secondary admin-btn-sm"
                            title="Mark as contacted"
                            style={{ fontSize: '0.75rem', padding: '0.3rem 0.55rem' }}
                          >
                            Mark Contacted
                          </button>
                        )}
                        <button
                          onClick={() => openDetailModal(sub)}
                          className="admin-btn admin-btn-primary admin-btn-sm"
                          style={{ fontSize: '0.75rem', padding: '0.3rem 0.65rem' }}
                        >
                          View Details
                        </button>
                        <button
                          onClick={() => handleDelete(sub.id)}
                          className="admin-btn admin-btn-danger admin-btn-sm"
                          style={{ fontSize: '0.75rem', padding: '0.3rem 0.5rem' }}
                          title="Delete submission"
                        >
                          ✕
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Inquiry Detail Modal */}
      {selected && (
        <div className="admin-modal-overlay">
          <div className="admin-modal-card" style={{ maxWidth: '680px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '1.25rem 1.5rem', borderBottom: '1px solid #E5E7EB' }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 800, color: '#111827' }}>
                  Inquiry &amp; Quotation Request Details
                </h3>
                <span style={{ fontSize: '0.76rem', color: '#6B7280' }}>
                  Received {new Date(selected.createdAt).toLocaleString()} • Ref: #{selected.id.slice(0, 8)}
                </span>
              </div>
              <button
                onClick={() => setSelected(null)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: '1.35rem', color: '#9CA3AF' }}
              >
                ✕
              </button>
            </div>

            <div style={{ padding: '1.5rem', maxHeight: '75vh', overflowY: 'auto' }}>
              {/* Submitter Snapshot Header */}
              <div style={{
                backgroundColor: '#F8FAFC',
                border: '1px solid #E2E8F0',
                borderRadius: '10px',
                padding: '1.15rem',
                marginBottom: '1.25rem',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '0.75rem',
              }}>
                <div>
                  <div style={{ fontSize: '1.1rem', fontWeight: 800, color: '#0F172A' }}>
                    {selected.name || 'Anonymous Submitter'}
                  </div>
                  {selected.company && (
                    <div style={{ fontSize: '0.85rem', color: '#475569', fontWeight: 600 }}>
                      🏢 {selected.company}
                    </div>
                  )}
                  <div style={{ fontSize: '0.82rem', color: '#64748B', marginTop: '4px' }}>
                    {selected.email && <span>✉️ {selected.email}</span>}
                    {selected.phone && <span style={{ marginLeft: '12px' }}>📞 {selected.phone}</span>}
                  </div>
                </div>

                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  {selected.email && (
                    <a
                      href={`mailto:${selected.email}?subject=Re:%20${encodeURIComponent(selected.subject || 'Neptune Automatic Quotation')}`}
                      className="admin-btn admin-btn-primary admin-btn-sm"
                    >
                      Email Submitter
                    </a>
                  )}
                  {selected.phone && (
                    <a
                      href={`tel:${selected.phone}`}
                      className="admin-btn admin-btn-secondary admin-btn-sm"
                    >
                      Call
                    </a>
                  )}
                </div>
              </div>

              {/* All Submitted Form Fields */}
              <div style={{ backgroundColor: '#FFFFFF', border: '1px solid #E5E7EB', borderRadius: 8, padding: '1.15rem', marginBottom: '1.25rem' }}>
                <div style={{ fontWeight: 700, fontSize: '0.85rem', color: '#1E293B', marginBottom: '0.85rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <span>📋 Complete Form Submission Data:</span>
                  <span style={{ fontSize: '0.72rem', color: '#64748B', fontWeight: 500 }}>
                    Origin: {selected.sourcePage || '/'}
                  </span>
                </div>

                {(() => {
                  let dataObj: any = {};
                  if (selected?.data && typeof selected.data === 'object') {
                    dataObj = selected.data;
                  } else if (selected?.dataJson) {
                    try {
                      dataObj = typeof selected.dataJson === 'string' ? JSON.parse(selected.dataJson) : selected.dataJson;
                    } catch {}
                  }

                  const mergedFields: Record<string, any> = {
                    ...dataObj,
                    name: selected.name || dataObj?.name,
                    email: selected.email || dataObj?.email,
                    phone: selected.phone || dataObj?.phone,
                    company: selected.company || dataObj?.company,
                    subject: selected.subject || dataObj?.subject,
                    message: selected.message || dataObj?.message,
                  };

                  return (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', fontSize: '0.85rem' }}>
                      {Object.entries(mergedFields)
                        .filter(([_, v]) => v != null && v !== '')
                        .map(([k, v]) => (
                          <div key={k} style={{ display: 'grid', gridTemplateColumns: '150px 1fr', borderBottom: '1px solid #F3F4F6', paddingBottom: '0.4rem' }}>
                            <span style={{ fontWeight: 600, color: '#4B5563', textTransform: 'capitalize' }}>
                              {k.replace(/([A-Z])/g, ' $1')}:
                            </span>
                            <span style={{ color: '#111827', wordBreak: 'break-word' }}>
                              {typeof v === 'object' ? JSON.stringify(v, null, 2) : String(v)}
                            </span>
                          </div>
                        ))}
                    </div>
                  );
                })()}
              </div>

              {/* Status Update & Follow-up Notes Form */}
              <form onSubmit={handleUpdateStatusAndNotes}>
                <div style={{ backgroundColor: '#F8FAFC', border: '1px solid #CBD5E1', borderRadius: '8px', padding: '1rem', marginBottom: '1.25rem' }}>
                  <div className="admin-form-group">
                    <label className="admin-label" style={{ fontWeight: 700 }}>
                      Lead Management Status
                    </label>
                    <select
                      value={modalStatus}
                      onChange={(e) => setModalStatus(e.target.value)}
                      className="admin-select"
                      style={{ fontWeight: 600 }}
                    >
                      <option value="pending">⏳ Pending (New Inquiry)</option>
                      <option value="contacted">📞 Contacted (Quotation Sent / Discussing)</option>
                      <option value="resolved">✓ Resolved / Closed / Order Placed</option>
                      <option value="spam">🚫 Mark as Spam / Ignore</option>
                    </select>
                  </div>

                  <div className="admin-form-group" style={{ marginBottom: 0 }}>
                    <label className="admin-label" style={{ fontWeight: 700 }}>
                      Internal Engineering Sales Follow-up Notes (Admin Only)
                    </label>
                    <textarea
                      rows={3}
                      value={modalNotes}
                      onChange={(e) => setModalNotes(e.target.value)}
                      className="admin-textarea"
                      placeholder="Add notes: quotation sent on date, client phone call remarks, site survey scheduled..."
                    />
                  </div>
                </div>

                {savedSuccess && (
                  <div style={{
                    backgroundColor: '#DCFCE7',
                    border: '1px solid #86EFAC',
                    color: '#15803D',
                    padding: '0.65rem 1rem',
                    borderRadius: '6px',
                    fontSize: '0.82rem',
                    fontWeight: 600,
                    marginBottom: '1rem',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px'
                  }}>
                    <span>✓</span> Lead status &amp; follow-up notes successfully updated!
                  </div>
                )}

                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem' }}>
                  <button
                    type="button"
                    onClick={() => setSelected(null)}
                    className="admin-btn admin-btn-secondary"
                  >
                    Close
                  </button>
                  <button
                    type="submit"
                    disabled={savingNotes}
                    className="admin-btn admin-btn-primary"
                  >
                    {savingNotes ? 'Saving Changes...' : 'Save Status & Follow-up Notes'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
