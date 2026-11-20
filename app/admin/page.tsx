'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useAdmin } from './components/AdminContext';
import { adminFetch } from '@/lib/adminApi';

export default function AdminDashboardPage() {
  const { user } = useAdmin();
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [draftTitle, setDraftTitle] = useState('');
  const [draftContent, setDraftContent] = useState('');
  const [draftSaving, setDraftSaving] = useState(false);
  const [draftMsg, setDraftMsg] = useState('');

  const fetchStats = async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const res = await adminFetch('/api/stats/');
      if (res.ok) {
        const data = await res.json();
        setStats(data);
      }
    } catch (e) {
      console.error('Failed to load stats', e);
    } finally {
      if (!silent) setLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();
    // Real-time silent sync every 4 seconds
    const timer = setInterval(() => {
      fetchStats(true);
    }, 4000);
    return () => clearInterval(timer);
  }, []);

  const handleQuickDraft = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draftTitle.trim()) return;
    setDraftSaving(true);
    setDraftMsg('');

    try {
      const res = await adminFetch('/api/posts/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: draftTitle,
          content: draftContent,
          excerpt: draftContent.slice(0, 120),
          status: 'draft',
        }),
      });

      if (res.ok) {
        setDraftMsg('Draft saved successfully in real time!');
        setDraftTitle('');
        setDraftContent('');
        fetchStats(true);
      } else {
        const data = await res.json();
        setDraftMsg(data.error || 'Failed to save draft');
      }
    } catch {
      setDraftMsg('Error connecting to server');
    } finally {
      setDraftSaving(false);
      setTimeout(() => setDraftMsg(''), 4000);
    }
  };

  const handleStatusChange = async (submissionId: string, newStatus: string) => {
    // Optimistic UI update
    setStats((prev: any) => {
      if (!prev || !prev.recentSubmissions) return prev;
      return {
        ...prev,
        recentSubmissions: prev.recentSubmissions.map((s: any) =>
          s.id === submissionId ? { ...s, status: newStatus } : s
        ),
      };
    });

    try {
      const res = await adminFetch('/api/submissions/', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: submissionId, status: newStatus }),
      });
      if (res.ok) {
        fetchStats(true);
      }
    } catch (e) {
      console.error(e);
      fetchStats(true);
    }
  };

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: '3rem' }}>
        <p style={{ color: '#6B7280' }}>Loading dashboard data...</p>
      </div>
    );
  }

  const counts = stats?.counts || {};
  const productCount = typeof counts.products === 'object' ? (counts.products?.total || 0) : (counts.productsTotal || counts.products || 0);
  const categoryCount = typeof counts.products === 'object' ? (counts.products?.categories || 0) : (counts.productCategories || 0);
  const postCount = typeof counts.posts === 'object' ? (counts.posts?.total || 0) : (counts.postsTotal || counts.posts || 0);
  const draftPostCount = typeof counts.posts === 'object' ? (counts.posts?.draft || 0) : (counts.postsDraft || 0);
  const pageCount = typeof counts.pages === 'object' ? (counts.pages?.total || 0) : (counts.pagesTotal || counts.pages || 0);
  const pendingSubmissionsCount = typeof counts.submissions === 'object' ? (counts.submissions?.pending || 0) : (counts.submissionsPending || 0);
  const totalSubmissionsCount = typeof counts.submissions === 'object' ? (counts.submissions?.total || 0) : (counts.submissionsTotal || (typeof counts.submissions === 'number' ? counts.submissions : 0));

  return (
    <div>
      {/* Modern Welcome Banner */}
      <div style={{
        backgroundColor: '#FFFFFF',
        backgroundImage: 'linear-gradient(135deg, #FFFFFF 0%, #F8FAFC 100%)',
        border: '1px solid #E2E8F0',
        borderRadius: '14px',
        padding: '1.75rem 2rem',
        marginBottom: '1.75rem',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '1rem',
        boxShadow: '0 1px 3px rgba(0,0,0,0.04)'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1.25rem', flexWrap: 'wrap' }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/assets/images/neptune-logo.png"
            alt="Neptune Automatic Official Logo"
            style={{
              height: '40px',
              width: 'auto',
              objectFit: 'contain',
              display: 'block',
            }}
          />
          <div style={{ height: '36px', width: '1px', backgroundColor: '#E2E8F0' }} />
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.35rem' }}>
              <span style={{ fontSize: '1.4rem' }}>👋</span>
              <h2 style={{ fontSize: '1.4rem', fontWeight: 800, color: '#0F172A', margin: 0, letterSpacing: '-0.02em' }}>
                Welcome back, {user?.name || 'Administrator'}
              </h2>
            </div>
            <p style={{ fontSize: '0.86rem', color: '#64748B', margin: 0 }}>
              Real-time operations, product catalog, customer RFQ pipeline, and search presence.
            </p>
          </div>
        </div>
        <div style={{ display: 'flex', gap: '0.75rem' }}>
          <Link href="/admin/products" className="admin-btn admin-btn-secondary admin-btn-sm" style={{ padding: '0.45rem 0.85rem' }}>
            Manage Catalog
          </Link>
          <Link
            href="/admin/submissions"
            className="admin-btn admin-btn-primary admin-btn-sm"
            style={{ padding: '0.45rem 1rem', display: 'flex', alignItems: 'center', gap: '0.4rem', boxShadow: '0 2px 6px rgba(1, 53, 139, 0.3)' }}
          >
            <span>View Inquiries &amp; RFQs</span>
            {pendingSubmissionsCount > 0 && (
              <span style={{ backgroundColor: '#D32628', color: '#fff', fontSize: '0.7rem', padding: '0.1rem 0.45rem', borderRadius: 9999, fontWeight: 700 }}>
                {pendingSubmissionsCount}
              </span>
            )}
          </Link>
        </div>
      </div>

      {/* Modern KPI Stats Grid */}
      <div className="admin-kpi-grid">
        <div className="admin-kpi-card" style={{ borderTop: '3px solid #0284C7' }}>
          <div>
            <div className="admin-kpi-label">Active Products</div>
            <div className="admin-kpi-num">{productCount}</div>
            <div style={{ fontSize: '0.75rem', color: '#0369A1', fontWeight: 600, marginTop: '2px' }}>
              Across {categoryCount} specialized categories
            </div>
          </div>
          <div style={{ width: 46, height: 46, borderRadius: 10, backgroundColor: '#EFF6FF', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#0284C7' }}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"></path>
              <line x1="3" y1="6" x2="21" y2="6"></line>
              <path d="M16 10a4 4 0 0 1-8 0"></path>
            </svg>
          </div>
        </div>

        <div className="admin-kpi-card" style={{ borderTop: '3px solid #F59E0B' }}>
          <div>
            <div className="admin-kpi-label">Engineering Articles</div>
            <div className="admin-kpi-num">{postCount}</div>
            <div style={{ fontSize: '0.75rem', color: '#B45309', fontWeight: 600, marginTop: '2px' }}>
              {draftPostCount} drafts in progress
            </div>
          </div>
          <div style={{ width: 46, height: 46, borderRadius: 10, backgroundColor: '#FFFBEB', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#D97706' }}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 20h9"></path>
              <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"></path>
            </svg>
          </div>
        </div>

        <div className="admin-kpi-card" style={{ borderTop: '3px solid #10B981' }}>
          <div>
            <div className="admin-kpi-label">Dynamic Website Pages</div>
            <div className="admin-kpi-num">{pageCount}</div>
            <div style={{ fontSize: '0.75rem', color: '#059669', fontWeight: 600, marginTop: '2px' }}>
              ✓ Fully dynamic &amp; SEO indexed
            </div>
          </div>
          <div style={{ width: 46, height: 46, borderRadius: 10, backgroundColor: '#ECFDF5', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#059669' }}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
              <polyline points="14 2 14 8 20 8"></polyline>
            </svg>
          </div>
        </div>

        <div className="admin-kpi-card" style={{ borderTop: '3px solid #D32628' }}>
          <div>
            <div className="admin-kpi-label">Pending Inquiries &amp; RFQs</div>
            <div className="admin-kpi-num" style={{ color: '#D32628' }}>
              {pendingSubmissionsCount}
            </div>
            <div style={{ fontSize: '0.75rem', color: '#64748B', marginTop: '2px' }}>
              Total submissions: {totalSubmissionsCount}
            </div>
          </div>
          <div style={{ width: 46, height: 46, borderRadius: 10, backgroundColor: '#FEF2F2', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#DC2626' }}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"></path>
              <polyline points="22,6 12,13 2,6"></polyline>
            </svg>
          </div>
        </div>
      </div>

      {/* Main Grid: Recent Submissions + Quick Draft / System Info */}
      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '1.75rem', alignItems: 'start' }}>
        {/* Left Column: Recent Submissions */}
        <div className="admin-card">
          <div className="admin-card-header">
            <h3 className="admin-card-title">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"></path>
                <polyline points="22,6 12,13 2,6"></polyline>
              </svg>
              Recent Customer Inquiries & RFQ
            </h3>
            <Link href="/admin/submissions" style={{ fontSize: '0.82rem', color: '#01358b', fontWeight: 600, textDecoration: 'none' }}>
              View All Submissions →
            </Link>
          </div>

          {(!stats?.recentSubmissions || stats.recentSubmissions.length === 0) ? (
            <p style={{ color: '#9CA3AF', fontSize: '0.85rem', textAlign: 'center', padding: '2rem 0' }}>
              No inquiries received yet.
            </p>
          ) : (
            <div className="admin-table-container">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Submitter</th>
                    <th>Form / Subject</th>
                    <th>Date</th>
                    <th>Status</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {(stats.recentSubmissions || []).map((sub: any) => {
                    if (!sub || typeof sub !== 'object') return null;
                    let dataObj: any = {};
                    if (sub.data && typeof sub.data === 'object') {
                      dataObj = sub.data;
                    } else if (sub.dataJson) {
                      try {
                        const parsed = typeof sub.dataJson === 'string' ? JSON.parse(sub.dataJson) : sub.dataJson;
                        if (parsed && typeof parsed === 'object') dataObj = parsed;
                      } catch {}
                    } else if (sub.data) {
                      try {
                        const parsed = typeof sub.data === 'string' ? JSON.parse(sub.data) : sub.data;
                        if (parsed && typeof parsed === 'object') dataObj = parsed;
                      } catch {}
                    }
                    const name = String(sub.name || dataObj?.name || dataObj?.fullName || 'Anonymous');
                    const email = String(sub.email || dataObj?.email || sub.form?.title || 'No email');
                    return (
                      <tr key={sub.id}>
                        <td>
                          <div style={{ fontWeight: 600, color: '#111827' }}>{name}</div>
                          <div style={{ fontSize: '0.75rem', color: '#6B7280' }}>{email}</div>
                        </td>
                        <td>
                          <span style={{ fontSize: '0.82rem', fontWeight: 500 }}>
                            {sub.form?.title || 'Contact Form'}
                          </span>
                        </td>
                        <td style={{ fontSize: '0.78rem', color: '#6B7280' }}>
                          {new Date(sub.createdAt).toLocaleDateString()}
                        </td>
                        <td>
                          <select
                            value={sub.status || 'pending'}
                            onChange={(e) => handleStatusChange(sub.id, e.target.value)}
                            className="admin-select admin-select-sm"
                            style={{
                              padding: '0.2rem 0.5rem',
                              fontSize: '0.75rem',
                              fontWeight: 700,
                              borderRadius: '6px',
                              backgroundColor:
                                sub.status === 'converted' ? '#ECFDF5' :
                                sub.status === 'contacted' ? '#EFF6FF' :
                                sub.status === 'archived' ? '#F3F4F6' :
                                sub.status === 'spam' ? '#FEF2F2' : '#FEF3C7',
                              color:
                                sub.status === 'converted' ? '#047857' :
                                sub.status === 'contacted' ? '#1D4ED8' :
                                sub.status === 'archived' ? '#4B5563' :
                                sub.status === 'spam' ? '#B91C1C' : '#B45309',
                              border: '1px solid #E5E7EB',
                              cursor: 'pointer',
                            }}
                          >
                            <option value="pending">⏳ Pending</option>
                            <option value="contacted">📞 Contacted</option>
                            <option value="converted">✅ Converted</option>
                            <option value="archived">📁 Archived</option>
                            <option value="spam">🚫 Spam</option>
                          </select>
                        </td>
                        <td>
                          <Link
                            href={
                              sub.formSlug === 'product-enquiry' || sub.form?.slug === 'product-enquiry'
                                ? '/admin/submissions?type=product-enquiry'
                                : '/admin/submissions'
                            }
                            className="admin-btn admin-btn-secondary admin-btn-sm"
                            style={{ fontSize: '0.75rem', padding: '0.25rem 0.55rem' }}
                          >
                            Open Details →
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Right Column: WordPress Quick Draft + System Info */}
        <div>
          {/* Quick Draft Box */}
          <div className="admin-card">
            <div className="admin-card-header">
              <h3 className="admin-card-title">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M12 20h9"></path>
                  <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"></path>
                </svg>
                Quick Draft
              </h3>
            </div>

            {draftMsg && (
              <div style={{
                fontSize: '0.82rem',
                padding: '0.5rem',
                borderRadius: '6px',
                marginBottom: '1rem',
                backgroundColor: draftMsg.includes('success') ? '#DCFCE7' : '#FEE2E2',
                color: draftMsg.includes('success') ? '#15803D' : '#B91C1C'
              }}>
                {draftMsg}
              </div>
            )}

            <form onSubmit={handleQuickDraft}>
              <div className="admin-form-group">
                <label className="admin-label">Article Title</label>
                <input
                  type="text"
                  placeholder="Enter draft title..."
                  className="admin-input"
                  value={draftTitle}
                  onChange={(e) => setDraftTitle(e.target.value)}
                  required
                />
              </div>

              <div className="admin-form-group">
                <label className="admin-label">Content Excerpt</label>
                <textarea
                  rows={4}
                  placeholder="What is on your mind?..."
                  className="admin-textarea"
                  value={draftContent}
                  onChange={(e) => setDraftContent(e.target.value)}
                />
              </div>

              <button
                type="submit"
                disabled={draftSaving}
                className="admin-btn admin-btn-primary admin-btn-sm"
                style={{ width: '100%' }}
              >
                {draftSaving ? 'Saving Draft...' : 'Save Draft'}
              </button>
            </form>
          </div>

          {/* System & Database Health */}
          <div className="admin-card">
            <div className="admin-card-header">
              <h3 className="admin-card-title">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="10"></circle>
                  <polyline points="12 6 12 12 14 14"></polyline>
                </svg>
                System Status
              </h3>
            </div>

            <div style={{ fontSize: '0.82rem', display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid #F3F4F6', paddingBottom: '0.4rem' }}>
                <span style={{ color: '#6B7280' }}>Database Engine</span>
                <span style={{ fontWeight: 600, color: '#111827' }}>SQLite + Prisma ORM</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid #F3F4F6', paddingBottom: '0.4rem' }}>
                <span style={{ color: '#6B7280' }}>Active Models</span>
                <span style={{ fontWeight: 600, color: '#059669' }}>30 Relational Tables</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid #F3F4F6', paddingBottom: '0.4rem' }}>
                <span style={{ color: '#6B7280' }}>Web Server</span>
                <span style={{ fontWeight: 600, color: '#111827' }}>Next.js App Router (Full Dynamic)</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid #F3F4F6', paddingBottom: '0.4rem' }}>
                <span style={{ color: '#6B7280' }}>Authentication</span>
                <span style={{ fontWeight: 600, color: '#059669' }}>Secure JWT + HTTP-Only Cookie</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: '#6B7280' }}>Media Storage</span>
                <span style={{ fontWeight: 600, color: '#111827' }}>Local Disk (/public/assets/uploads)</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
