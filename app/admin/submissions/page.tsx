'use client';

import React, { useEffect, useState, Suspense, useRef } from 'react';
import { useSearchParams } from 'next/navigation';
import { useAdmin } from '../components/AdminContext';
import { adminFetch } from '@/lib/adminApi';

interface SubmissionItem {
  id: string;
  formId?: string;
  formSlug?: string | null;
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

function SubmissionsContent() {
  const searchParams = useSearchParams();
  const rawType = searchParams.get('type');
  const initialType: 'all' | 'product-enquiry' | 'general' =
    rawType === 'product-enquiry'
      ? 'product-enquiry'
      : (rawType === 'contact-us' || rawType === 'contact' || rawType === 'general')
      ? 'general'
      : 'all';

  const { refreshStats } = useAdmin();
  const [submissions, setSubmissions] = useState<SubmissionItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState<'all' | 'product-enquiry' | 'general'>(initialType);
  const [search, setSearch] = useState('');
  const [liveAlert, setLiveAlert] = useState<string>('');
  const knownIdsRef = useRef<Set<string>>(new Set());

  // Multiple Row Selection State & Bulk Actions
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkUpdating, setBulkUpdating] = useState(false);

  // Selected Submission Modal
  const [selected, setSelected] = useState<SubmissionItem | null>(null);
  const [modalStatus, setModalStatus] = useState('pending');
  const [modalNotes, setModalNotes] = useState('');
  const [savingNotes, setSavingNotes] = useState(false);
  const [savedSuccess, setSavedSuccess] = useState(false);

  // Sync with searchParams if navigated with ?type=
  useEffect(() => {
    const t = searchParams.get('type');
    if (t === 'product-enquiry') {
      setTypeFilter('product-enquiry');
    } else if (t === 'contact-us' || t === 'contact' || t === 'general') {
      setTypeFilter('general');
    } else {
      setTypeFilter('all');
    }
  }, [searchParams]);

  const fetchSubmissions = async (silent = false) => {
    try {
      if (!silent) setLoading(true);
      let url = statusFilter === 'all' ? '/api/submissions/' : `/api/submissions/?status=${statusFilter}`;
      if (typeFilter !== 'all') {
        url += (url.includes('?') ? '&' : '?') + `type=${typeFilter}`;
      }
      const res = await adminFetch(url);
      if (res.ok) {
        const data = await res.json();
        const items: SubmissionItem[] = data.submissions || [];

        // Real-time detection: check if new items arrived
        if (knownIdsRef.current.size > 0) {
          const freshItems = items.filter((it) => !knownIdsRef.current.has(it.id));
          if (freshItems.length > 0) {
            const first = freshItems[0];
            const submitter = first.name || 'A customer';
            const subject = first.subject || 'Quotation Request';
            setLiveAlert(`🔔 Real-Time Alert: New inquiry received from ${submitter} (${subject})!`);
            setTimeout(() => setLiveAlert(''), 7000);
            refreshStats();
          }
        }

        // Update known IDs
        const ids = new Set(items.map((it) => it.id));
        knownIdsRef.current = ids;
        setSubmissions(items);
      }
    } catch (e) {
      console.error('Failed to fetch submissions', e);
    } finally {
      if (!silent) setLoading(false);
    }
  };

  // Initial and reactive fetch
  useEffect(() => {
    fetchSubmissions(false);
  }, [statusFilter, typeFilter]);

  // Real-time polling every 4 seconds for instant CRM updates
  useEffect(() => {
    const pollInterval = setInterval(() => {
      fetchSubmissions(true);
    }, 4000);
    return () => clearInterval(pollInterval);
  }, [statusFilter, typeFilter]);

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
        await fetchSubmissions(true);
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
        await fetchSubmissions(true);
        await refreshStats();
      }
    } catch (e) {
      console.error('Quick status update failed', e);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to permanently delete this quotation inquiry?')) return;

    try {
      const res = await adminFetch(`/api/submissions/?id=${id}`, { method: 'DELETE' });
      if (res.ok) {
        if (selected?.id === id) setSelected(null);
        await fetchSubmissions(true);
        await refreshStats();
      } else {
        const d = await res.json();
        alert(d.error || 'Failed to delete');
      }
    } catch {
      alert('Network error');
    }
  };

  // Multiple Selection & Bulk Action Handlers
  const handleToggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
    );
  };

  const handleSelectAll = (visibleRows: SubmissionItem[]) => {
    if (selectedIds.length === visibleRows.length && visibleRows.length > 0) {
      setSelectedIds([]);
    } else {
      setSelectedIds(visibleRows.map((s) => s.id));
    }
  };

  const handleBulkStatusChange = async (newStatus: string) => {
    if (selectedIds.length === 0) return;
    setBulkUpdating(true);
    try {
      const res = await adminFetch('/api/submissions/', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids: selectedIds, status: newStatus }),
      });
      if (res.ok) {
        await fetchSubmissions(true);
        await refreshStats();
        setSelectedIds([]);
      } else {
        const d = await res.json();
        alert(d.error || 'Bulk status update failed');
      }
    } catch {
      alert('Error updating submissions');
    } finally {
      setBulkUpdating(false);
    }
  };

  const handleBulkDelete = async () => {
    if (selectedIds.length === 0) return;
    if (!confirm(`Are you sure you want to permanently delete all ${selectedIds.length} selected quotation enquiries?`)) return;
    setBulkUpdating(true);
    try {
      const res = await adminFetch(`/api/submissions/?ids=${selectedIds.join(',')}`, {
        method: 'DELETE',
      });
      if (res.ok) {
        if (selected && selectedIds.includes(selected.id)) setSelected(null);
        await fetchSubmissions(true);
        await refreshStats();
        setSelectedIds([]);
      } else {
        const d = await res.json();
        alert(d.error || 'Bulk delete failed');
      }
    } catch {
      alert('Error deleting submissions');
    } finally {
      setBulkUpdating(false);
    }
  };

  // KPI pill counts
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
      {/* Live Push Notification Toast */}
      {liveAlert && (
        <div style={{
          backgroundColor: '#0F172A',
          color: '#F8FAFC',
          padding: '0.85rem 1.25rem',
          borderRadius: '10px',
          marginBottom: '1.25rem',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          borderLeft: '4px solid #10B981',
          boxShadow: '0 4px 14px rgba(0,0,0,0.12)',
          animation: 'slideDown 0.3s ease',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', fontSize: '0.88rem', fontWeight: 600 }}>
            <span>⚡</span>
            <span>{liveAlert}</span>
          </div>
          <button
            onClick={() => setLiveAlert('')}
            style={{ background: 'transparent', border: 'none', color: '#94A3B8', cursor: 'pointer', fontSize: '0.85rem' }}
          >
            ✕
          </button>
        </div>
      )}

      {/* Modern Header Banner */}
      <div style={{
        backgroundColor: '#FFFFFF',
        backgroundImage: 'linear-gradient(135deg, #FFFFFF 0%, #F8FAFC 100%)',
        border: '1px solid #E2E8F0',
        borderRadius: '14px',
        padding: '1.5rem 1.75rem',
        marginBottom: '1.5rem',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '1rem',
        boxShadow: '0 1px 3px rgba(0,0,0,0.04)'
      }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.35rem' }}>
            <span style={{ fontSize: '1.4rem' }}>{typeFilter === 'product-enquiry' ? '📦' : typeFilter === 'general' ? '✉️' : '📋'}</span>
            <h2 style={{ fontSize: '1.35rem', fontWeight: 800, color: '#0F172A', margin: 0, letterSpacing: '-0.02em' }}>
              {typeFilter === 'product-enquiry'
                ? 'Product Enquiry & Quotation Pipeline'
                : typeFilter === 'general'
                ? 'Contact Us Submissions'
                : 'All Customer Enquiries'}
            </h2>
            <span style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '4px',
              backgroundColor: '#DCFCE7',
              color: '#15803D',
              fontSize: '0.72rem',
              fontWeight: 700,
              padding: '0.15rem 0.55rem',
              borderRadius: '9999px',
              border: '1px solid #BBF7D0'
            }}>
              <span style={{ width: 6, height: 6, borderRadius: '50%', backgroundColor: '#16A34A', display: 'inline-block' }}></span>
              Real-Time Active
            </span>
          </div>
          <p style={{ fontSize: '0.84rem', color: '#64748B', margin: 0 }}>
            {typeFilter === 'product-enquiry'
              ? 'Real-time BOM quotations, Quote Cart submissions, CAD layout requests, and itemized hardware RFQs.'
              : typeFilter === 'general'
              ? 'Real customer messages and technical inquiries submitted directly via the website /contact form.'
              : 'All live customer enquiries received across Neptune India website.'}
          </p>
        </div>

        {/* Primary Type Switcher (1. Product Enquiry, 2. Contact Us, 3. All Enquiry) */}
        <div style={{ display: 'flex', backgroundColor: '#F1F5F9', padding: '0.25rem', borderRadius: '10px', gap: '0.25rem' }}>
          <button
            onClick={() => setTypeFilter('product-enquiry')}
            style={{
              padding: '0.45rem 0.95rem',
              borderRadius: '8px',
              fontSize: '0.82rem',
              fontWeight: typeFilter === 'product-enquiry' ? 700 : 500,
              backgroundColor: typeFilter === 'product-enquiry' ? '#01358b' : 'transparent',
              color: typeFilter === 'product-enquiry' ? '#FFFFFF' : '#475569',
              border: 'none',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '0.35rem',
              transition: 'all 0.15s ease',
            }}
          >
            <span>📦 Product Enquiry</span>
          </button>
          <button
            onClick={() => setTypeFilter('general')}
            style={{
              padding: '0.45rem 0.95rem',
              borderRadius: '8px',
              fontSize: '0.82rem',
              fontWeight: typeFilter === 'general' ? 700 : 500,
              backgroundColor: typeFilter === 'general' ? '#01358b' : 'transparent',
              color: typeFilter === 'general' ? '#FFFFFF' : '#475569',
              border: 'none',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '0.35rem',
              transition: 'all 0.15s ease',
            }}
          >
            <span>✉️ Contact Us</span>
          </button>
          <button
            onClick={() => setTypeFilter('all')}
            style={{
              padding: '0.45rem 0.95rem',
              borderRadius: '8px',
              fontSize: '0.82rem',
              fontWeight: typeFilter === 'all' ? 700 : 500,
              backgroundColor: typeFilter === 'all' ? '#01358b' : 'transparent',
              color: typeFilter === 'all' ? '#FFFFFF' : '#475569',
              border: 'none',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '0.35rem',
              transition: 'all 0.15s ease',
            }}
          >
            <span>📋 All Enquiry</span>
          </button>
        </div>
      </div>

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
            {typeFilter === 'product-enquiry'
              ? 'Total Product RFQs'
              : typeFilter === 'general'
              ? 'Total Contact Us Messages'
              : 'Total Enquiries'}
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
            <span>⏳ Pending Action</span>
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
            📞 In Discussion / Contacted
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
            ✓ Qualified / Converted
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
        padding: '1rem 1.25rem',
        marginBottom: '1rem',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '1rem',
      }}>
        {/* Status Filter Tabs */}
        <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
          {[
            { id: 'all', label: 'All Status' },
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
              placeholder="Search product, company, name, city..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="admin-input"
              style={{ width: '270px', paddingLeft: '2.1rem', fontSize: '0.82rem' }}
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
            href={`/api/submissions/export?status=${statusFilter}&type=${typeFilter}`}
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

      {/* Submissions Data Table - Excel Spreadsheet Grid Format with Multi-Row Selection */}
      <div className="admin-table-container excel-view">
        {/* Bulk Action Ribbon Bar (Appears when 1 or more rows are selected) */}
        {selectedIds.length > 0 && (
          <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '0.75rem 1.25rem',
            backgroundColor: '#0F172A',
            color: '#F8FAFC',
            borderBottom: '1px solid #1E293B',
            animation: 'slideDown 0.2s ease',
            flexWrap: 'wrap',
            gap: '0.75rem',
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <span style={{
                backgroundColor: '#2563EB',
                color: '#FFFFFF',
                fontWeight: 800,
                fontSize: '0.75rem',
                padding: '0.2rem 0.7rem',
                borderRadius: '9999px',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px',
              }}>
                <span>✓</span>
                <span>{selectedIds.length} Row{selectedIds.length === 1 ? '' : 's'} Selected</span>
              </span>
              <span style={{ fontSize: '0.78rem', color: '#94A3B8' }}>
                of {filtered.length} visible rows
              </span>
              <button
                type="button"
                onClick={() => setSelectedIds([])}
                style={{
                  background: 'none',
                  border: '1px solid #334155',
                  color: '#CBD5E1',
                  borderRadius: 4,
                  padding: '0.2rem 0.55rem',
                  fontSize: '0.74rem',
                  cursor: 'pointer',
                }}
              >
                Clear Selection
              </button>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', flexWrap: 'wrap' }}>
              <span style={{ fontSize: '0.76rem', color: '#94A3B8' }}>Bulk Status:</span>
              <select
                onChange={(e) => {
                  if (e.target.value) handleBulkStatusChange(e.target.value);
                  e.target.value = '';
                }}
                defaultValue=""
                disabled={bulkUpdating}
                style={{
                  fontSize: '0.76rem',
                  fontWeight: 600,
                  padding: '0.35rem 0.65rem',
                  borderRadius: 6,
                  border: '1px solid #475569',
                  backgroundColor: '#1E293B',
                  color: '#F8FAFC',
                  cursor: 'pointer',
                  outline: 'none',
                }}
              >
                <option value="" disabled>Change Status to...</option>
                <option value="pending">⏳ Mark as Pending</option>
                <option value="contacted">📞 Mark as Contacted</option>
                <option value="qualified">⭐ Mark as Qualified</option>
                <option value="resolved">✓ Mark as Won / Resolved</option>
                <option value="archived">📁 Mark as Archived</option>
              </select>

              <a
                href={`/api/submissions/export?ids=${selectedIds.join(',')}`}
                className="excel-btn-export"
                style={{ padding: '0.35rem 0.75rem', fontSize: '0.76rem' }}
                title="Download selected rows as Excel CSV"
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8l-6-6z" />
                  <path d="M14 3v5h5" />
                  <path d="M9 13l2 3-2 3" stroke="#FFFFFF" strokeWidth="1.5" strokeLinecap="round" />
                  <path d="M15 13l-2 3 2 3" stroke="#FFFFFF" strokeWidth="1.5" strokeLinecap="round" />
                </svg>
                <span>Export Selected ({selectedIds.length})</span>
              </a>

              <button
                type="button"
                onClick={handleBulkDelete}
                disabled={bulkUpdating}
                style={{
                  backgroundColor: '#DC2626',
                  color: '#FFFFFF',
                  border: 'none',
                  padding: '0.35rem 0.75rem',
                  borderRadius: 6,
                  fontSize: '0.76rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '4px',
                  boxShadow: '0 1px 2px rgba(0,0,0,0.1)',
                }}
              >
                <span>🗑️</span>
                <span>Delete Selected ({selectedIds.length})</span>
              </button>
            </div>
          </div>
        )}

        {/* Excel Ribbon Top Bar */}
        <div className="excel-ribbon-bar">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap' }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontWeight: 800, color: '#1E293B', fontSize: '0.85rem' }}>
              <span>📊</span>
              <span>
                {typeFilter === 'product-enquiry'
                  ? 'Product Enquiry & RFQ Worksheet'
                  : typeFilter === 'general'
                  ? 'Contact Us Inquiries Worksheet'
                  : 'All Enquiry Master Sheet'}
              </span>
            </span>
            <span style={{ fontSize: '0.75rem', backgroundColor: '#E2E8F0', padding: '0.15rem 0.55rem', borderRadius: 4, fontWeight: 700, color: '#475569' }}>
              {filtered.length} row{filtered.length === 1 ? '' : 's'} displayed
            </span>
            {selectedIds.length > 0 && (
              <span style={{ fontSize: '0.75rem', backgroundColor: '#DBEAFE', color: '#1D4ED8', padding: '0.15rem 0.55rem', borderRadius: 4, fontWeight: 700 }}>
                {selectedIds.length} row{selectedIds.length === 1 ? '' : 's'} selected
              </span>
            )}
            <span style={{ fontSize: '0.72rem', color: '#10B981', display: 'inline-flex', alignItems: 'center', gap: '4px', fontWeight: 600 }}>
              <span style={{ width: 6, height: 6, borderRadius: '50%', backgroundColor: '#10B981', display: 'inline-block' }}></span>
              Live Sync (4s)
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
            <a
              href={`/api/submissions/export?status=${statusFilter}&type=${typeFilter}`}
              className="excel-btn-export"
              title="Download entire worksheet dataset as Microsoft Excel CSV"
            >
              <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor">
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8l-6-6z" />
                <path d="M14 3v5h5" />
                <path d="M9 13l2 3-2 3" stroke="#FFFFFF" strokeWidth="1.5" strokeLinecap="round" />
                <path d="M15 13l-2 3 2 3" stroke="#FFFFFF" strokeWidth="1.5" strokeLinecap="round" />
              </svg>
              <span>Export All to Excel (.CSV)</span>
            </a>
          </div>
        </div>

        <table className="admin-table excel-table">
          <thead>
            {typeFilter === 'general' ? (
              <tr>
                {/* Multi-Selection Checkbox Header */}
                <th style={{ width: '42px', textAlign: 'center', padding: '0.5rem 0.4rem', borderRight: '1px solid #CBD5E1' }}>
                  <input
                    type="checkbox"
                    checked={filtered.length > 0 && selectedIds.length === filtered.length}
                    onChange={() => handleSelectAll(filtered)}
                    title={selectedIds.length === filtered.length ? 'Deselect all rows' : 'Select all visible rows'}
                    style={{ width: 16, height: 16, cursor: 'pointer', accentColor: '#01358b' }}
                  />
                </th>
                <th className="excel-idx-th" title="Row Index">#</th>
                <th>Date &amp; Time</th>
                <th>Sender Name</th>
                <th>Organization / Company</th>
                <th>Work Email</th>
                <th>Phone / WhatsApp</th>
                <th>City / Region</th>
                <th>Inquiry Subject / Topic</th>
                <th>Message</th>
                <th>Source Origin</th>
                <th>All Captured Variables</th>
                <th>Status</th>
                <th style={{ textAlign: 'center', minWidth: '120px' }}>Actions</th>
              </tr>
            ) : typeFilter === 'product-enquiry' ? (
              <tr>
                {/* Multi-Selection Checkbox Header */}
                <th style={{ width: '42px', textAlign: 'center', padding: '0.5rem 0.4rem', borderRight: '1px solid #CBD5E1' }}>
                  <input
                    type="checkbox"
                    checked={filtered.length > 0 && selectedIds.length === filtered.length}
                    onChange={() => handleSelectAll(filtered)}
                    title={selectedIds.length === filtered.length ? 'Deselect all rows' : 'Select all visible rows'}
                    style={{ width: 16, height: 16, cursor: 'pointer', accentColor: '#01358b' }}
                  />
                </th>
                <th className="excel-idx-th" title="Row Index">#</th>
                <th>Date &amp; Time</th>
                <th>RFQ Ref</th>
                <th>Client Name</th>
                <th>Organization / Facility</th>
                <th>Work Email</th>
                <th>Phone / WhatsApp</th>
                <th>Project City &amp; State</th>
                <th>Selected Hardware / BOM</th>
                <th>Sector / Application</th>
                <th>Scope Requirement</th>
                <th>All Captured Variables</th>
                <th>Lead Status</th>
                <th style={{ textAlign: 'center', minWidth: '125px' }}>Actions</th>
              </tr>
            ) : (
              <tr>
                {/* Multi-Selection Checkbox Header */}
                <th style={{ width: '42px', textAlign: 'center', padding: '0.5rem 0.4rem', borderRight: '1px solid #CBD5E1' }}>
                  <input
                    type="checkbox"
                    checked={filtered.length > 0 && selectedIds.length === filtered.length}
                    onChange={() => handleSelectAll(filtered)}
                    title={selectedIds.length === filtered.length ? 'Deselect all rows' : 'Select all visible rows'}
                    style={{ width: 16, height: 16, cursor: 'pointer', accentColor: '#01358b' }}
                  />
                </th>
                <th className="excel-idx-th" title="Row Index">#</th>
                <th>Date &amp; Time</th>
                <th>Pipeline Type</th>
                <th>Client / Sender</th>
                <th>Organization</th>
                <th>Work Email</th>
                <th>Phone / WhatsApp</th>
                <th>Subject / BOM Summary</th>
                <th>City &amp; State</th>
                <th>All Captured Variables</th>
                <th>Lead Status</th>
                <th style={{ textAlign: 'center', minWidth: '125px' }}>Actions</th>
              </tr>
            )}
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={14} style={{ textAlign: 'center', padding: '3rem', color: '#6B7280' }}>
                  Loading real-time product enquiries &amp; customer RFQs...
                </td>
              </tr>
            ) : filtered.length === 0 ? (
              <tr>
                <td colSpan={14} style={{ textAlign: 'center', padding: '4rem 2rem', color: '#9CA3AF' }}>
                  <div style={{
                    width: '64px',
                    height: '64px',
                    borderRadius: '50%',
                    backgroundColor: '#F1F5F9',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    margin: '0 auto 1rem',
                    fontSize: '1.8rem',
                    border: '1px solid #E2E8F0',
                  }}>
                    {typeFilter === 'product-enquiry' ? '📦' : typeFilter === 'general' ? '✉️' : '📋'}
                  </div>
                  <div style={{ fontWeight: 700, color: '#1E293B', fontSize: '1.05rem', marginBottom: '0.35rem' }}>
                    {typeFilter === 'product-enquiry'
                      ? 'No Product Enquiries Yet'
                      : typeFilter === 'general'
                      ? 'No Contact Us Submissions Yet'
                      : 'No Enquiries Yet'}
                  </div>
                  <p style={{ margin: '0 auto', fontSize: '0.85rem', color: '#64748B', maxWidth: '440px', lineHeight: 1.5 }}>
                    {search
                      ? 'No results matched your search query. Try clearing the filter.'
                      : typeFilter === 'product-enquiry'
                      ? 'Real customer quotations submitted from Quote Cart or product quotation forms will appear here automatically in real time.'
                      : typeFilter === 'general'
                      ? 'Real customer inquiries and messages submitted via the website /contact form will appear here automatically in real time.'
                      : 'Real inquiries submitted from across the website will appear here automatically in real time.'}
                  </p>
                </td>
              </tr>
            ) : (
              filtered.map((sub: any, idx: number) => {
                let dataObj: any = {};
                if (sub?.data && typeof sub.data === 'object') {
                  dataObj = sub.data;
                } else if (sub?.dataJson) {
                  try {
                    dataObj = typeof sub.dataJson === 'string' ? JSON.parse(sub.dataJson) : sub.dataJson;
                  } catch {}
                }

                const isRfq =
                  sub.formSlug === 'product-enquiry' ||
                  sub.formSlug === 'rfq_drawer' ||
                  sub.formSlug === 'rfq_cart' ||
                  sub.formSlug === 'rfq-quote-modal' ||
                  (Array.isArray(dataObj?.items) && dataObj.items.length > 0) ||
                  (typeof sub.subject === 'string' && (sub.subject.includes('Quotation') || sub.subject.includes('RFQ'))) ||
                  Boolean(dataObj?.product) ||
                  Boolean(dataObj?.ref && String(dataObj.ref).startsWith('RFQ-'));

                const name = String(sub?.name || dataObj?.name || dataObj?.fullName || 'Anonymous');
                const company = String(sub?.company || dataObj?.company || dataObj?.organization || '-');
                const email = String(sub?.email || dataObj?.email || '');
                const phone = String(sub?.phone || dataObj?.phone || dataObj?.mobile || '');
                const subject = String(sub?.subject || dataObj?.subject || dataObj?.interest || dataObj?.product || (isRfq ? 'Product Quotation Request' : 'General Inquiry'));
                const messageText = String(sub?.message || dataObj?.message || '');
                const items: any[] = Array.isArray(dataObj?.items) ? dataObj.items : (dataObj?.product ? [{ name: dataObj.product, quantity: 1 }] : []);
                const cityState = dataObj?.city || dataObj?.projectCity || '-';
                const application = dataObj?.application || dataObj?.sector || '-';
                const scope = dataObj?.installation || dataObj?.scope || '-';
                const rfqRef = dataObj?.ref || (isRfq ? `RFQ-NAPL-${sub.id.slice(0, 6).toUpperCase()}` : `SUB-${sub.id.slice(0, 6).toUpperCase()}`);
                const hasConversation = Array.isArray(dataObj?.conversation) && dataObj.conversation.length > 0;
                const isSelected = selectedIds.includes(sub.id);
                const skipVarKeys = new Set([
                  'name', 'fullName', 'email', 'phone', 'mobile', 'company', 'organization',
                  'subject', 'message', 'items', 'conversation', 'formSlug', 'formCode',
                ]);
                const extraVarEntries = Object.entries(dataObj || {}).filter(
                  ([k, v]) => !skipVarKeys.has(k) && v !== undefined && v !== null && String(v).trim() !== ''
                );

                return (
                  <tr
                    key={sub.id}
                    style={{
                      backgroundColor: isSelected ? '#EFF6FF' : undefined,
                    }}
                  >
                    {/* Multi-Selection Checkbox */}
                    <td style={{ textAlign: 'center', padding: '0.4rem', borderRight: '1px solid #E2E8F0', backgroundColor: isSelected ? '#DBEAFE' : undefined }}>
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => handleToggleSelect(sub.id)}
                        aria-label={`Select inquiry from ${name}`}
                        style={{ width: 16, height: 16, cursor: 'pointer', accentColor: '#01358b' }}
                      />
                    </td>

                    {/* Row Index */}
                    <td className="excel-idx" style={{ backgroundColor: isSelected ? '#E0E7FF' : undefined }}>
                      {idx + 1}
                    </td>

                    {/* Date & Time */}
                    <td style={{ whiteSpace: 'nowrap', fontSize: '0.78rem', color: '#475569' }}>
                      <div style={{ fontWeight: 700, color: '#0F172A' }}>{new Date(sub.createdAt).toLocaleDateString()}</div>
                      <div style={{ fontSize: '0.7rem', color: '#94A3B8' }}>
                        {new Date(sub.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </div>
                    </td>

                    {typeFilter === 'general' ? (
                      /* === GENERAL CONTACT VIEW COLUMNS === */
                      <>
                        {/* Sender Name */}
                        <td style={{ fontWeight: 700, color: '#0F172A', whiteSpace: 'nowrap' }}>
                          {name}
                        </td>

                        {/* Organization / Company */}
                        <td style={{ fontWeight: 600, color: '#334155', whiteSpace: 'nowrap' }}>
                          {company !== '-' ? <span>🏢 {company}</span> : <span style={{ color: '#94A3B8' }}>-</span>}
                        </td>

                        {/* Work Email */}
                        <td style={{ whiteSpace: 'nowrap' }}>
                          {email ? (
                            <a
                              href={`mailto:${email}?subject=Re:%20${encodeURIComponent(subject)}`}
                              style={{ color: '#01358b', textDecoration: 'none', fontWeight: 600 }}
                              title={`Click to email ${email}`}
                            >
                              ✉️ {email}
                            </a>
                          ) : (
                            <span style={{ color: '#94A3B8' }}>-</span>
                          )}
                        </td>

                        {/* Phone / WhatsApp */}
                        <td style={{ whiteSpace: 'nowrap' }}>
                          {phone ? (
                            <a
                              href={`tel:${phone}`}
                              style={{ color: '#0284C7', textDecoration: 'none', fontWeight: 600, fontSize: '0.78rem' }}
                              title={`Click to call ${phone}`}
                            >
                              📞 {phone}
                            </a>
                          ) : (
                            <span style={{ color: '#94A3B8' }}>-</span>
                          )}
                        </td>

                        {/* City / Location */}
                        <td style={{ whiteSpace: 'nowrap', color: '#475569' }}>
                          {cityState !== '-' ? `📍 ${cityState}` : <span style={{ color: '#94A3B8' }}>-</span>}
                        </td>

                        {/* Inquiry Subject */}
                        <td style={{ minWidth: '180px' }}>
                          <span style={{ fontWeight: 700, color: '#0F172A', fontSize: '0.78rem' }}>
                            {subject}
                          </span>
                        </td>

                        {/* Full Message */}
                        <td style={{ minWidth: '220px' }}>
                          <span style={{ fontSize: '0.77rem', color: '#475569' }}>
                            {messageText || <span style={{ color: '#94A3B8' }}>-</span>}
                          </span>
                        </td>

                        {/* Source Origin */}
                        <td>
                          <span style={{ fontSize: '0.72rem', backgroundColor: '#F1F5F9', color: '#334155', padding: '0.15rem 0.45rem', borderRadius: 4, fontFamily: 'monospace' }}>
                            {sub.sourcePage || '/contact'}
                          </span>
                        </td>

                        {/* Complete Dynamic Variables */}
                        <td style={{ minWidth: '220px' }}>
                          {extraVarEntries.length === 0 ? (
                            <span style={{ color: '#94A3B8', fontSize: '0.74rem' }}>None</span>
                          ) : (
                            <div className="var-chips-wrap">
                              {extraVarEntries.map(([vk, vv]) => (
                                <span key={vk} className="var-chip">
                                  <strong>{vk}:</strong>{' '}
                                  <span>{typeof vv === 'object' ? JSON.stringify(vv) : String(vv)}</span>
                                </span>
                              ))}
                            </div>
                          )}
                        </td>
                      </>
                    ) : typeFilter === 'product-enquiry' ? (
                      /* === PRODUCT ENQUIRY / RFQ VIEW COLUMNS === */
                      <>
                        {/* Ref / Code */}
                        <td style={{ whiteSpace: 'nowrap' }}>
                          <span style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '3px',
                            fontSize: '0.72rem',
                            fontWeight: 700,
                            backgroundColor: '#F1F5F9',
                            color: '#334155',
                            padding: '0.15rem 0.45rem',
                            borderRadius: 4,
                            border: '1px solid #CBD5E1',
                            fontFamily: 'monospace',
                          }}>
                            {rfqRef}
                          </span>
                          {hasConversation && (
                            <span title="Inquiry originated from Ask Neptune AI Assistant" style={{ marginLeft: '4px', fontSize: '0.68rem', backgroundColor: '#EFF6FF', color: '#1D4ED8', padding: '0.1rem 0.35rem', borderRadius: 4, fontWeight: 700, border: '1px solid #DBEAFE' }}>
                              🤖 AI
                            </span>
                          )}
                        </td>

                        {/* Client Name */}
                        <td style={{ fontWeight: 700, color: '#0F172A', whiteSpace: 'nowrap' }}>
                          {name}
                        </td>

                        {/* Organization / Facility */}
                        <td style={{ fontWeight: 600, color: '#334155', whiteSpace: 'nowrap' }}>
                          {company !== '-' ? <span>🏢 {company}</span> : <span style={{ color: '#94A3B8' }}>-</span>}
                        </td>

                        {/* Work Email */}
                        <td style={{ whiteSpace: 'nowrap' }}>
                          {email ? (
                            <a
                              href={`mailto:${email}?subject=Re:%20${encodeURIComponent(subject)}`}
                              style={{ color: '#01358b', textDecoration: 'none', fontWeight: 600 }}
                              title={`Click to email ${email}`}
                            >
                              ✉️ {email}
                            </a>
                          ) : (
                            <span style={{ color: '#94A3B8' }}>-</span>
                          )}
                        </td>

                        {/* Phone / WhatsApp */}
                        <td style={{ whiteSpace: 'nowrap' }}>
                          {phone ? (
                            <a
                              href={`tel:${phone}`}
                              style={{ color: '#0284C7', textDecoration: 'none', fontWeight: 600, fontSize: '0.78rem' }}
                              title={`Click to call ${phone}`}
                            >
                              📞 {phone}
                            </a>
                          ) : (
                            <span style={{ color: '#94A3B8' }}>-</span>
                          )}
                        </td>

                        {/* City & State */}
                        <td style={{ whiteSpace: 'nowrap', color: '#475569' }}>
                          {cityState !== '-' ? `📍 ${cityState}` : <span style={{ color: '#94A3B8' }}>-</span>}
                        </td>

                        {/* Selected Hardware / BOM */}
                        <td style={{ minWidth: '220px' }}>
                          {items && items.length > 0 ? (
                            <div style={{ display: 'flex', gap: '0.3rem', flexWrap: 'wrap' }}>
                              {items.map((it: any, i: number) => (
                                <span
                                  key={i}
                                  style={{
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: '0.25rem',
                                    padding: '0.12rem 0.45rem',
                                    backgroundColor: '#EFF6FF',
                                    color: '#1E40AF',
                                    borderRadius: '4px',
                                    fontSize: '0.72rem',
                                    fontWeight: 700,
                                    border: '1px solid #BFDBFE',
                                  }}
                                >
                                  <span>📦 {it.name}</span>
                                  <span style={{ color: '#D32628', fontWeight: 800 }}>&times;{it.quantity || 1}</span>
                                </span>
                              ))}
                            </div>
                          ) : (
                            <span style={{ fontSize: '0.76rem', color: '#475569' }}>
                              {subject}
                            </span>
                          )}
                        </td>

                        {/* Sector / Application */}
                        <td style={{ color: '#475569', fontSize: '0.76rem' }}>
                          {application !== '-' ? application : <span style={{ color: '#94A3B8' }}>-</span>}
                        </td>

                        {/* Scope Requirement */}
                        <td style={{ color: '#475569', fontSize: '0.76rem' }}>
                          {scope !== '-' ? scope : <span style={{ color: '#94A3B8' }}>-</span>}
                        </td>

                        {/* Complete Dynamic Variables */}
                        <td style={{ minWidth: '220px' }}>
                          {extraVarEntries.length === 0 ? (
                            <span style={{ color: '#94A3B8', fontSize: '0.74rem' }}>None</span>
                          ) : (
                            <div className="var-chips-wrap">
                              {extraVarEntries.map(([vk, vv]) => (
                                <span key={vk} className="var-chip">
                                  <strong>{vk}:</strong>{' '}
                                  <span>{typeof vv === 'object' ? JSON.stringify(vv) : String(vv)}</span>
                                </span>
                              ))}
                            </div>
                          )}
                        </td>
                      </>
                    ) : (
                      /* === MASTER SHEET (ALL INQUIRIES) COLUMNS === */
                      <>
                        {/* Pipeline Type */}
                        <td style={{ whiteSpace: 'nowrap' }}>
                          {isRfq ? (
                            <span style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '3px',
                              backgroundColor: '#FEF2F2',
                              color: '#B91C1C',
                              border: '1px solid #FECACA',
                              padding: '0.15rem 0.5rem',
                              borderRadius: 4,
                              fontWeight: 700,
                              fontSize: '0.72rem',
                            }}>
                              <span>📦</span> Product RFQ
                            </span>
                          ) : (
                            <span style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '3px',
                              backgroundColor: '#F0F9FF',
                              color: '#0369A1',
                              border: '1px solid #BAE6FD',
                              padding: '0.15rem 0.5rem',
                              borderRadius: 4,
                              fontWeight: 700,
                              fontSize: '0.72rem',
                            }}>
                              <span>✉️</span> General Contact
                            </span>
                          )}
                        </td>

                        {/* Client / Sender */}
                        <td style={{ fontWeight: 700, color: '#0F172A', whiteSpace: 'nowrap' }}>
                          {name}
                        </td>

                        {/* Organization */}
                        <td style={{ fontWeight: 600, color: '#334155', whiteSpace: 'nowrap' }}>
                          {company !== '-' ? <span>🏢 {company}</span> : <span style={{ color: '#94A3B8' }}>-</span>}
                        </td>

                        {/* Work Email */}
                        <td style={{ whiteSpace: 'nowrap' }}>
                          {email ? (
                            <a
                              href={`mailto:${email}?subject=Re:%20${encodeURIComponent(subject)}`}
                              style={{ color: '#01358b', textDecoration: 'none', fontWeight: 600 }}
                              title={`Click to email ${email}`}
                            >
                              ✉️ {email}
                            </a>
                          ) : (
                            <span style={{ color: '#94A3B8' }}>-</span>
                          )}
                        </td>

                        {/* Phone / WhatsApp */}
                        <td style={{ whiteSpace: 'nowrap' }}>
                          {phone ? (
                            <a
                              href={`tel:${phone}`}
                              style={{ color: '#0284C7', textDecoration: 'none', fontWeight: 600, fontSize: '0.78rem' }}
                              title={`Click to call ${phone}`}
                            >
                              📞 {phone}
                            </a>
                          ) : (
                            <span style={{ color: '#94A3B8' }}>-</span>
                          )}
                        </td>

                        {/* Subject / BOM Summary */}
                        <td style={{ minWidth: '180px', maxWidth: '260px' }}>
                          {isRfq && items && items.length > 0 ? (
                            <div style={{ display: 'flex', gap: '0.25rem', flexWrap: 'wrap' }}>
                              {items.map((it: any, i: number) => (
                                <span
                                  key={i}
                                  style={{
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: '0.2rem',
                                    padding: '0.1rem 0.4rem',
                                    backgroundColor: '#EFF6FF',
                                    color: '#1E40AF',
                                    borderRadius: '4px',
                                    fontSize: '0.7rem',
                                    fontWeight: 700,
                                    border: '1px solid #BFDBFE',
                                  }}
                                >
                                  <span>📦 {it.name}</span>
                                  <span style={{ color: '#D32628', fontWeight: 800 }}>&times;{it.quantity || 1}</span>
                                </span>
                              ))}
                            </div>
                          ) : (
                            <span style={{ fontSize: '0.76rem', color: '#0F172A', fontWeight: 600 }}>
                              {subject}
                            </span>
                          )}
                        </td>

                        {/* City & State */}
                        <td style={{ color: '#475569' }}>
                          {cityState !== '-' ? `📍 ${cityState}` : <span style={{ color: '#94A3B8' }}>-</span>}
                        </td>

                        {/* Complete Dynamic Variables */}
                        <td style={{ minWidth: '220px' }}>
                          {extraVarEntries.length === 0 ? (
                            <span style={{ color: '#94A3B8', fontSize: '0.74rem' }}>None</span>
                          ) : (
                            <div className="var-chips-wrap">
                              {extraVarEntries.map(([vk, vv]) => (
                                <span key={vk} className="var-chip">
                                  <strong>{vk}:</strong>{' '}
                                  <span>{typeof vv === 'object' ? JSON.stringify(vv) : String(vv)}</span>
                                </span>
                              ))}
                            </div>
                          )}
                        </td>
                      </>
                    )}

                    {/* Common Column: Lead Status (Excel Dropdown) */}
                    <td style={{ whiteSpace: 'nowrap' }}>
                      <select
                        value={sub.status}
                        onChange={(e) => handleQuickStatus(sub.id, e.target.value)}
                        className="excel-status-select"
                        style={{
                          backgroundColor:
                            sub.status === 'pending'
                              ? '#FEF3C7'
                              : sub.status === 'contacted'
                              ? '#EFF6FF'
                              : sub.status === 'qualified'
                              ? '#E0E7FF'
                              : sub.status === 'resolved'
                              ? '#ECFDF5'
                              : '#F1F5F9',
                          color:
                            sub.status === 'pending'
                              ? '#92400E'
                              : sub.status === 'contacted'
                              ? '#1E40AF'
                              : sub.status === 'qualified'
                              ? '#3730A3'
                              : sub.status === 'resolved'
                              ? '#065F46'
                              : '#475569',
                        }}
                      >
                        <option value="pending">⏳ Pending</option>
                        <option value="contacted">📞 Contacted</option>
                        <option value="qualified">⭐ Qualified</option>
                        <option value="resolved">✓ Won/Resolved</option>
                        <option value="archived">📁 Archived</option>
                      </select>
                    </td>

                    {/* Common Column: Actions */}
                    <td style={{ textAlign: 'center', whiteSpace: 'nowrap' }}>
                      <div style={{ display: 'inline-flex', gap: '0.35rem', alignItems: 'center' }}>
                        <button
                          onClick={() => openDetailModal(sub)}
                          className="admin-btn admin-btn-primary admin-btn-sm"
                          style={{ fontSize: '0.72rem', padding: '0.22rem 0.55rem', fontWeight: 700 }}
                          title="Open detailed proposal & specifications drawer"
                        >
                          {typeFilter === 'general' ? 'View Message' : isRfq ? 'View RFQ' : 'View Details'}
                        </button>
                        <button
                          onClick={() => handleDelete(sub.id)}
                          style={{
                            background: 'transparent',
                            border: '1px solid #E2E8F0',
                            color: '#94A3B8',
                            cursor: 'pointer',
                            padding: '3px 6px',
                            borderRadius: '4px',
                            fontSize: '0.75rem',
                          }}
                          title="Delete submission from sheet"
                        >
                          🗑️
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

      {/* Slide-over Detailed RFQ & Lead Modal */}
      {selected && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(15, 23, 42, 0.6)',
            backdropFilter: 'blur(3px)',
            zIndex: 9999,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '1.5rem',
          }}
          onClick={(e) => {
            if (e.target === e.currentTarget) setSelected(null);
          }}
        >
          <div
            style={{
              backgroundColor: '#FFFFFF',
              borderRadius: '16px',
              maxWidth: '720px',
              width: '100%',
              boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
              border: '1px solid #E2E8F0',
              overflow: 'hidden',
              animation: 'modalSlideUp 0.2s ease',
            }}
          >
            {/* Modal Header */}
            <div style={{
              padding: '1.25rem 1.5rem',
              borderBottom: '1px solid #E2E8F0',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              backgroundColor: '#F8FAFC',
            }}>
              <div>
                {(() => {
                  let dataObj: any = {};
                  try {
                    dataObj = selected?.data && typeof selected.data === 'object'
                      ? selected.data
                      : (selected?.dataJson ? JSON.parse(selected.dataJson) : {});
                  } catch {}

                  const isModalRfq =
                    selected.formSlug === 'product-enquiry' ||
                    selected.formSlug === 'rfq_drawer' ||
                    selected.formSlug === 'rfq_cart' ||
                    (Array.isArray(dataObj?.items) && dataObj.items.length > 0) ||
                    (typeof selected.subject === 'string' && (selected.subject.includes('Quotation') || selected.subject.includes('RFQ'))) ||
                    Boolean(dataObj?.product);

                  return (
                    <>
                      <span style={{ fontSize: '0.7rem', fontWeight: 800, color: isModalRfq ? '#D32628' : '#01358b', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                        {isModalRfq ? '📦 Product Quotation & RFQ Details' : '✉️ General Contact & Inquiry Details'}
                      </span>
                      <h3 style={{ margin: '2px 0 0', fontSize: '1.2rem', fontWeight: 800, color: '#0F172A' }}>
                        {selected.subject || (isModalRfq ? 'Quotation Request' : 'Customer Inquiry')}
                      </h3>
                    </>
                  );
                })()}
              </div>
              <button
                onClick={() => setSelected(null)}
                style={{
                  background: 'none',
                  border: 'none',
                  fontSize: '1.25rem',
                  color: '#64748B',
                  cursor: 'pointer',
                  padding: '4px 8px',
                  borderRadius: '6px',
                }}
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
                      href={`mailto:${selected.email}?subject=Re:%20${encodeURIComponent(selected.subject || 'Neptune Quotation')}`}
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
                      Call Phone
                    </a>
                  )}
                </div>
              </div>

              {/* Selected Items / Bill of Materials (BOM) */}
              {(() => {
                let dataObj: any = {};
                if (selected?.data && typeof selected.data === 'object') {
                  dataObj = selected.data;
                } else if (selected?.dataJson) {
                  try {
                    dataObj = typeof selected.dataJson === 'string' ? JSON.parse(selected.dataJson) : selected.dataJson;
                  } catch {}
                }

                const items: any[] = Array.isArray(dataObj?.items) ? dataObj.items : (dataObj?.product ? [{ name: dataObj.product, quantity: 1 }] : []);
                if (!items || items.length === 0) return null;

                return (
                  <div style={{ backgroundColor: '#FFFFFF', border: '1px solid #BFDBFE', borderRadius: 10, padding: '1.15rem', marginBottom: '1.25rem' }}>
                    <div style={{ fontWeight: 800, fontSize: '0.85rem', color: '#1E40AF', marginBottom: '0.75rem', display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <span>📦</span>
                      <span>Itemized Selected Products / Systems Requested:</span>
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                      {items.map((it: any, idx: number) => (
                        <div key={idx} style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          padding: '0.65rem 0.85rem',
                          backgroundColor: '#F8FAFC',
                          borderRadius: '8px',
                          border: '1px solid #E2E8F0',
                        }}>
                          <div>
                            <div style={{ fontWeight: 700, color: '#0F172A', fontSize: '0.88rem' }}>
                              {it.name}
                            </div>
                            {it.modelCode && (
                              <div style={{ fontSize: '0.72rem', color: '#64748B', fontFamily: 'monospace' }}>
                                Model Code: {it.modelCode}
                              </div>
                            )}
                          </div>
                          <div style={{
                            backgroundColor: '#01358b',
                            color: '#FFFFFF',
                            fontSize: '0.82rem',
                            fontWeight: 800,
                            padding: '0.2rem 0.65rem',
                            borderRadius: '9999px',
                          }}>
                            Qty: {it.quantity || 1}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })()}

              {/* Ask Neptune AI Chatbot Dialogue Transcript (if inquiry originated or engaged via AI Consultant) */}
              {(() => {
                let dataObj: any = {};
                if (selected?.data && typeof selected.data === 'object') {
                  dataObj = selected.data;
                } else if (selected?.dataJson) {
                  try {
                    dataObj = typeof selected.dataJson === 'string' ? JSON.parse(selected.dataJson) : selected.dataJson;
                  } catch {}
                }

                const conversation: any[] = Array.isArray(dataObj?.conversation) ? dataObj.conversation : [];
                if (!conversation || conversation.length === 0) return null;

                return (
                  <div style={{
                    backgroundColor: '#FFFFFF',
                    border: '1px solid #E2E8F0',
                    borderRadius: 12,
                    padding: '1.25rem',
                    marginBottom: '1.25rem',
                    boxShadow: '0 2px 6px rgba(0,0,0,0.03)',
                  }}>
                    <div style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      marginBottom: '1rem',
                      paddingBottom: '0.65rem',
                      borderBottom: '1px solid #F1F5F9',
                    }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <span style={{ fontSize: '1.1rem' }}>💬</span>
                        <div>
                          <span style={{ fontWeight: 800, fontSize: '0.88rem', color: '#0F172A' }}>
                            Ask Neptune AI &mdash; Live Consultation Transcript
                          </span>
                          <div style={{ fontSize: '0.72rem', color: '#64748B' }}>
                            Full verified conversation history between client and virtual AI sales engineer
                          </div>
                        </div>
                      </div>
                      <span style={{
                        backgroundColor: '#EFF6FF',
                        color: '#1D4ED8',
                        fontSize: '0.72rem',
                        fontWeight: 700,
                        padding: '0.2rem 0.6rem',
                        borderRadius: '9999px',
                        border: '1px solid #DBEAFE',
                      }}>
                        {conversation.length} Messages
                      </span>
                    </div>

                    <div style={{
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '0.75rem',
                      maxHeight: '340px',
                      overflowY: 'auto',
                      paddingRight: '4px',
                    }}>
                      {conversation.map((msg: any, i: number) => {
                        const isClient = msg.sender === 'user';
                        return (
                          <div
                            key={i}
                            style={{
                              display: 'flex',
                              flexDirection: 'column',
                              alignSelf: isClient ? 'flex-end' : 'flex-start',
                              maxWidth: '85%',
                              alignItems: isClient ? 'flex-end' : 'flex-start',
                            }}
                          >
                            <div style={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: '6px',
                              fontSize: '0.7rem',
                              color: '#64748B',
                              marginBottom: '3px',
                            }}>
                              <span style={{ fontWeight: 700, color: isClient ? '#0369A1' : '#1E293B' }}>
                                {isClient ? '👤 Client Inquiry' : '🤖 Neptune AI'}
                              </span>
                              {msg.time && <span>• {msg.time}</span>}
                            </div>
                            <div style={{
                              padding: '0.75rem 0.95rem',
                              borderRadius: isClient ? '12px 12px 2px 12px' : '12px 12px 12px 2px',
                              backgroundColor: isClient ? '#01358b' : '#F1F5F9',
                              color: isClient ? '#FFFFFF' : '#0F172A',
                              fontSize: '0.82rem',
                              lineHeight: 1.5,
                              whiteSpace: 'pre-line',
                              boxShadow: '0 1px 2px rgba(0,0,0,0.04)',
                            }}>
                              {msg.text}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })()}

              {/* All Submitted Form Key-Value Specifications */}
              <div style={{ backgroundColor: '#FFFFFF', border: '1px solid #E5E7EB', borderRadius: 8, padding: '1.15rem', marginBottom: '1.25rem' }}>
                <div style={{ fontWeight: 700, fontSize: '0.85rem', color: '#1E293B', marginBottom: '0.85rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <span>📋 Complete RFQ Specifications:</span>
                  <span style={{ fontSize: '0.72rem', color: '#64748B', fontWeight: 500 }}>
                    Origin: {selected.sourcePage || '/cart'}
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
                        .filter(([k, v]) => k !== 'items' && k !== 'conversation' && v != null && v !== '')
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

              {/* CRM Status & Notes Editor */}
              <form onSubmit={handleUpdateStatusAndNotes} style={{ backgroundColor: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: 8, padding: '1.25rem' }}>
                <div style={{ fontWeight: 700, fontSize: '0.85rem', color: '#1E293B', marginBottom: '0.75rem' }}>
                  💼 Sales Qualification &amp; CRM Follow-Up:
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '1rem', marginBottom: '0.85rem' }}>
                  <div>
                    <label className="admin-label">Lead Status</label>
                    <select
                      value={modalStatus}
                      onChange={(e) => setModalStatus(e.target.value)}
                      className="admin-select"
                    >
                      <option value="pending">⏳ Pending Review</option>
                      <option value="contacted">📞 Contacted / Discussion</option>
                      <option value="qualified">⭐ Qualified Pipeline</option>
                      <option value="resolved">✓ Proposal Sent / Won</option>
                      <option value="archived">📁 Archived</option>
                    </select>
                  </div>
                  <div>
                    <label className="admin-label">Internal Sales Notes</label>
                    <textarea
                      rows={3}
                      placeholder="e.g. Sent official itemized BOQ, site survey scheduled with project engineer..."
                      value={modalNotes}
                      onChange={(e) => setModalNotes(e.target.value)}
                      className="admin-textarea"
                    />
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div>
                    {savedSuccess && (
                      <span style={{ color: '#059669', fontSize: '0.82rem', fontWeight: 600 }}>
                        ✓ Lead status and notes updated in real time!
                      </span>
                    )}
                  </div>
                  <button
                    type="submit"
                    disabled={savingNotes}
                    className="admin-btn admin-btn-primary admin-btn-sm"
                  >
                    {savingNotes ? 'Saving...' : 'Update Lead in CRM'}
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

export default function AdminSubmissionsPage() {
  return (
    <Suspense fallback={<div style={{ textAlign: 'center', padding: '3rem', color: '#6B7280' }}>Loading inquiries...</div>}>
      <SubmissionsContent />
    </Suspense>
  );
}
