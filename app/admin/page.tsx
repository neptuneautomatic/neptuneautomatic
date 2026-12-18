'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useAdmin } from './components/AdminContext';
import { adminFetch } from '@/lib/adminApi';

type DashboardTab = 'inquiries' | 'products' | 'posts' | 'audit';

export default function AdminDashboardPage() {
  const { user } = useAdmin();
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [lastSyncedAt, setLastSyncedAt] = useState<string>('');
  const [activeTab, setActiveTab] = useState<DashboardTab>('inquiries');

  // Quick Draft State
  const [draftTitle, setDraftTitle] = useState('');
  const [draftContent, setDraftContent] = useState('');
  const [draftSaving, setDraftSaving] = useState(false);
  const [draftMsg, setDraftMsg] = useState('');

  // Selected Submission Modal State
  const [selectedSubmission, setSelectedSubmission] = useState<any | null>(null);

  // Dashboard Widget Customization (Module 16 persisted per user)
  const [showCustomize, setShowCustomize] = useState(false);
  const [dashPrefs, setDashPrefs] = useState<{
    showQuickActions: boolean;
    showKpis: boolean;
    defaultRange: string;
  }>({ showQuickActions: true, showKpis: true, defaultRange: '30d' });

  const fetchStats = async (silent = false) => {
    if (!silent) setLoading(true);
    setSyncing(true);
    try {
      const res = await adminFetch('/api/stats/');
      if (res.ok) {
        const data = await res.json();
        setStats(data);
        setLastSyncedAt(new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
      }
    } catch (e) {
      console.error('Failed to load stats', e);
    } finally {
      if (!silent) setLoading(false);
      setSyncing(false);
    }
  };

  useEffect(() => {
    fetchStats();
    adminFetch('/api/preferences/?scope=dashboard_widgets')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.config) setDashPrefs((prev) => ({ ...prev, ...d.config }));
      })
      .catch(() => {});
    // Real-time silent sync every 5 seconds for 100% live telemetry
    const timer = setInterval(() => {
      fetchStats(true);
    }, 5000);
    return () => clearInterval(timer);
  }, []);

  const saveDashPrefs = async (next: typeof dashPrefs) => {
    setDashPrefs(next);
    await adminFetch('/api/preferences/', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ scope: 'dashboard_widgets', config: next }),
    });
  };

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
          excerpt: draftContent.slice(0, 140),
          status: 'draft',
          authorName: user?.name || 'Neptune Editorial',
        }),
      });

      if (res.ok) {
        setDraftMsg('Draft saved to database in real time!');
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

    if (selectedSubmission && selectedSubmission.id === submissionId) {
      setSelectedSubmission((prev: any) => ({ ...prev, status: newStatus }));
    }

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

  if (loading && !stats) {
    return (
      <div style={{ textAlign: 'center', padding: '4rem 1rem' }}>
        <div style={{
          width: 44,
          height: 44,
          borderRadius: '50%',
          border: '3px solid #E2E8F0',
          borderTopColor: '#01358b',
          animation: 'spin 1s linear infinite',
          margin: '0 auto 1.25rem auto'
        }} />
        <p style={{ color: '#64748B', fontWeight: 600, fontSize: '0.95rem' }}>
          Connecting to live database &amp; telemetry feeds...
        </p>
        <style dangerouslySetInnerHTML={{ __html: `@keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }` }} />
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
  const convertedSubmissionsCount = counts.submissionsDetail?.converted || 0;

  const activeVisitorsNow = stats?.traffic?.activeVisitorsNow || 0;
  const todayPageViews = stats?.traffic?.todayPageViews || 0;
  const todaySessions = stats?.traffic?.todaySessions || 0;

  const uptimeSec = stats?.system?.uptime || 0;
  const uptimeHours = Math.floor(uptimeSec / 3600);
  const uptimeMins = Math.floor((uptimeSec % 3600) / 60);

  return (
    <div>
      {/* Top Real-time Executive Control Bar */}
      <div style={{
        backgroundColor: '#FFFFFF',
        backgroundImage: 'linear-gradient(135deg, #FFFFFF 0%, #F8FAFC 100%)',
        border: '1px solid #E2E8F0',
        borderRadius: '16px',
        padding: '1.5rem 2rem',
        marginBottom: '1.75rem',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '1.25rem',
        boxShadow: '0 2px 8px rgba(10, 17, 40, 0.04)'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1.15rem', flexWrap: 'wrap' }}>
          <div style={{
            width: 44,
            height: 44,
            borderRadius: 12,
            background: 'linear-gradient(135deg, #01358b 0%, #0284C7 100%)',
            color: '#FFFFFF',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: '0 6px 16px rgba(1, 53, 139, 0.22)',
            flexShrink: 0,
          }}>
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="3" y="3" width="7" height="7"></rect>
              <rect x="14" y="3" width="7" height="7"></rect>
              <rect x="14" y="14" width="7" height="7"></rect>
              <rect x="3" y="14" width="7" height="7"></rect>
            </svg>
          </div>

          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', marginBottom: '0.25rem' }}>
              <h2 style={{ fontSize: '1.35rem', fontWeight: 800, color: '#0F172A', margin: 0, letterSpacing: '-0.02em' }}>
                Executive Operations Hub
              </h2>
              <span style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px',
                backgroundColor: '#ECFDF5',
                color: '#047857',
                border: '1px solid #A7F3D0',
                padding: '2px 8px',
                borderRadius: '9999px',
                fontSize: '0.72rem',
                fontWeight: 700,
                textTransform: 'uppercase',
                letterSpacing: '0.04em'
              }}>
                <span style={{
                  width: 7,
                  height: 7,
                  borderRadius: '50%',
                  backgroundColor: '#10B981',
                  boxShadow: '0 0 6px #10B981'
                }} />
                Live Database Active
              </span>
            </div>

            <p style={{ fontSize: '0.84rem', color: '#64748B', margin: 0, display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
              <span>Operator: <strong>{user?.name || 'Super Administrator'}</strong></span>
              <span>&bull;</span>
              <span>Auto-synced: {lastSyncedAt || 'Live'}</span>
              <span>&bull;</span>
              <span>SQLite dev.db: {stats?.system?.databaseSizeFormatted || '1.8 MB'}</span>
            </p>
          </div>
        </div>

        {/* Quick Actions Header Controls */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={() => fetchStats(false)}
            disabled={syncing}
            className="admin-btn admin-btn-secondary admin-btn-sm"
            title="Refresh live data immediately"
            style={{
              padding: '0.45rem 0.85rem',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.4rem',
              fontWeight: 600
            }}
          >
            <svg
              width="15"
              height="15"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              style={{
                animation: syncing ? 'spin 0.8s linear infinite' : 'none'
              }}
            >
              <polyline points="23 4 23 10 17 10"></polyline>
              <polyline points="1 20 1 14 7 14"></polyline>
              <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"></path>
            </svg>
            <span>{syncing ? 'Syncing...' : 'Sync Live'}</span>
          </button>

          <Link
            href="/admin/products"
            className="admin-btn admin-btn-secondary admin-btn-sm"
            style={{ padding: '0.45rem 0.85rem' }}
          >
            + Add Product
          </Link>

          <Link
            href="/admin/posts"
            className="admin-btn admin-btn-secondary admin-btn-sm"
            style={{ padding: '0.45rem 0.85rem' }}
          >
            + New Article
          </Link>

          <Link
            href="/admin/submissions"
            className="admin-btn admin-btn-primary admin-btn-sm"
            style={{
              padding: '0.45rem 1rem',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '0.45rem',
              boxShadow: '0 2px 6px rgba(1, 53, 139, 0.3)'
            }}
          >
            <span>Inquiries &amp; RFQs</span>
            {pendingSubmissionsCount > 0 && (
              <span style={{
                backgroundColor: '#D32628',
                color: '#fff',
                fontSize: '0.7rem',
                padding: '0.1rem 0.5rem',
                borderRadius: 9999,
                fontWeight: 800
              }}>
                {pendingSubmissionsCount}
              </span>
            )}
          </Link>

          <button
            type="button"
            onClick={() => setShowCustomize(!showCustomize)}
            className="admin-btn admin-btn-secondary admin-btn-sm"
            style={{ padding: '0.45rem 0.75rem' }}
          >
            Customize Widgets
          </button>

          <a
            href="/"
            target="_blank"
            rel="noopener noreferrer"
            className="admin-btn admin-btn-secondary admin-btn-sm"
            style={{ padding: '0.45rem 0.75rem', display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}
            title="Open live website in new tab"
          >
            <span>Live Site</span>
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"></path>
              <polyline points="15 3 21 3 21 9"></polyline>
              <line x1="10" y1="14" x2="21" y2="3"></line>
            </svg>
          </a>
        </div>
      </div>

      {/* Dashboard Customization Drawer */}
      {showCustomize && (
        <div className="admin-card" style={{ padding: '1rem 1.25rem', marginBottom: '1.25rem', display: 'flex', gap: '1.5rem', flexWrap: 'wrap', alignItems: 'center' }}>
          <strong style={{ fontSize: '0.84rem', color: '#01358b' }}>Dashboard Layout Preferences:</strong>
          <label style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.82rem', fontWeight: 600 }}>
            <input
              type="checkbox"
              checked={dashPrefs.showQuickActions}
              onChange={(e) => saveDashPrefs({ ...dashPrefs, showQuickActions: e.target.checked })}
            />
            Show Quick Actions Bar
          </label>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.82rem', fontWeight: 600 }}>
            <span>Default Analytics Window:</span>
            <select
              value={dashPrefs.defaultRange}
              onChange={(e) => saveDashPrefs({ ...dashPrefs, defaultRange: e.target.value })}
              className="admin-select"
              style={{ width: 120 }}
            >
              <option value="today">Today</option>
              <option value="7d">Last 7 Days</option>
              <option value="30d">Last 30 Days</option>
              <option value="90d">Last 90 Days</option>
            </select>
          </div>
        </div>
      )}

      {/* Module 16 Unified Quick Actions Bar */}
      {dashPrefs.showQuickActions && (
        <div className="admin-card" style={{ padding: '0.85rem 1.15rem', marginBottom: '1.5rem', display: 'flex', gap: '0.5rem', flexWrap: 'wrap', alignItems: 'center' }}>
          <span style={{ fontSize: '0.75rem', fontWeight: 800, color: '#64748B', textTransform: 'uppercase', marginRight: '0.35rem' }}>
            Quick Actions:
          </span>
          <Link href="/admin/pages" className="admin-btn admin-btn-secondary admin-btn-sm">+ Page / Visual Builder</Link>
          <Link href="/admin/posts" className="admin-btn admin-btn-secondary admin-btn-sm">+ New Blog</Link>
          <Link href="/admin/products" className="admin-btn admin-btn-secondary admin-btn-sm">+ New Product</Link>
          <Link href="/admin/events" className="admin-btn admin-btn-secondary admin-btn-sm">+ New Event</Link>
          <Link href="/admin/authors" className="admin-btn admin-btn-secondary admin-btn-sm">+ New Author</Link>
          <Link href="/admin/comments" className="admin-btn admin-btn-secondary admin-btn-sm">Moderate Comments</Link>
          <Link href="/admin/templates" className="admin-btn admin-btn-secondary admin-btn-sm">Header / Templates</Link>
          <Link href="/admin/seo" className="admin-btn admin-btn-secondary admin-btn-sm">SEO Audit &amp; llms.txt</Link>
          <Link href={`/admin/analytics?range=${dashPrefs.defaultRange}`} className="admin-btn admin-btn-secondary admin-btn-sm">Live Analytics</Link>
          <Link href="/admin/integrations" className="admin-btn admin-btn-secondary admin-btn-sm">Google Hub</Link>
          <Link href="/admin/revisions" className="admin-btn admin-btn-secondary admin-btn-sm">Revisions</Link>
        </div>
      )}

      {/* 6-Card Live KPI Grid */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
        gap: '1rem',
        marginBottom: '1.75rem'
      }}>
        {/* 1. Active Products */}
        <Link href="/admin/products" style={{ textDecoration: 'none', color: 'inherit' }}>
          <div className="admin-kpi-card" style={{ borderTop: '3px solid #0284C7', height: '100%' }}>
            <div>
              <div className="admin-kpi-label">Active Catalog Products</div>
              <div className="admin-kpi-num" style={{ color: '#0284C7' }}>{productCount}</div>
              <div style={{ fontSize: '0.75rem', color: '#0369A1', fontWeight: 600, marginTop: '2px' }}>
                Across {categoryCount} specialized categories
              </div>
            </div>
            <div style={{ width: 44, height: 44, borderRadius: 10, backgroundColor: '#EFF6FF', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#0284C7' }}>
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"></path>
                <line x1="3" y1="6" x2="21" y2="6"></line>
                <path d="M16 10a4 4 0 0 1-8 0"></path>
              </svg>
            </div>
          </div>
        </Link>

        {/* 2. Customer Inquiries & RFQs */}
        <Link href="/admin/submissions" style={{ textDecoration: 'none', color: 'inherit' }}>
          <div className="admin-kpi-card" style={{ borderTop: '3px solid #D32628', height: '100%' }}>
            <div>
              <div className="admin-kpi-label">Customer Inquiries &amp; RFQs</div>
              <div className="admin-kpi-num" style={{ color: '#D32628' }}>{pendingSubmissionsCount}</div>
              <div style={{ fontSize: '0.75rem', color: '#64748B', marginTop: '2px' }}>
                Total received: <strong>{totalSubmissionsCount}</strong> &bull; {convertedSubmissionsCount} converted
              </div>
            </div>
            <div style={{ width: 44, height: 44, borderRadius: 10, backgroundColor: '#FEF2F2', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#DC2626' }}>
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"></path>
                <polyline points="22,6 12,13 2,6"></polyline>
              </svg>
            </div>
          </div>
        </Link>

        {/* 3. Articles & Insights */}
        <Link href="/admin/posts" style={{ textDecoration: 'none', color: 'inherit' }}>
          <div className="admin-kpi-card" style={{ borderTop: '3px solid #F59E0B', height: '100%' }}>
            <div>
              <div className="admin-kpi-label">Engineering Articles</div>
              <div className="admin-kpi-num" style={{ color: '#D97706' }}>{postCount}</div>
              <div style={{ fontSize: '0.75rem', color: '#B45309', fontWeight: 600, marginTop: '2px' }}>
                {draftPostCount} drafts in progress
              </div>
            </div>
            <div style={{ width: 44, height: 44, borderRadius: 10, backgroundColor: '#FFFBEB', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#D97706' }}>
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 20h9"></path>
                <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"></path>
              </svg>
            </div>
          </div>
        </Link>

        {/* 4. Dynamic Pages */}
        <Link href="/admin/pages" style={{ textDecoration: 'none', color: 'inherit' }}>
          <div className="admin-kpi-card" style={{ borderTop: '3px solid #10B981', height: '100%' }}>
            <div>
              <div className="admin-kpi-label">Dynamic Website Pages</div>
              <div className="admin-kpi-num" style={{ color: '#059669' }}>{pageCount}</div>
              <div style={{ fontSize: '0.75rem', color: '#059669', fontWeight: 600, marginTop: '2px' }}>
                100% database-driven &amp; SEO indexed
              </div>
            </div>
            <div style={{ width: 44, height: 44, borderRadius: 10, backgroundColor: '#ECFDF5', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#059669' }}>
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
                <polyline points="14 2 14 8 20 8"></polyline>
              </svg>
            </div>
          </div>
        </Link>

        {/* 5. Live Active Visitors */}
        <Link href="/admin/analytics?tab=live" style={{ textDecoration: 'none', color: 'inherit' }}>
          <div className="admin-kpi-card" style={{ borderTop: '3px solid #6366F1', height: '100%' }}>
            <div>
              <div className="admin-kpi-label">Live Active Visitors</div>
              <div className="admin-kpi-num" style={{ color: '#4F46E5', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span>{activeVisitorsNow}</span>
                {activeVisitorsNow > 0 && (
                  <span style={{ fontSize: '0.72rem', backgroundColor: '#EEF2FF', color: '#4338CA', padding: '1px 6px', borderRadius: 4, fontWeight: 700 }}>
                    ONLINE
                  </span>
                )}
              </div>
              <div style={{ fontSize: '0.75rem', color: '#64748B', marginTop: '2px' }}>
                Active in last 15 minutes
              </div>
            </div>
            <div style={{ width: 44, height: 44, borderRadius: 10, backgroundColor: '#EEF2FF', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#4F46E5' }}>
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path>
                <circle cx="9" cy="7" r="4"></circle>
                <path d="M23 21v-2a4 4 0 0 0-3-3.87"></path>
                <path d="M16 3.13a4 4 0 0 1 0 7.75"></path>
              </svg>
            </div>
          </div>
        </Link>

        {/* 6. Today's Views & Sessions */}
        <Link href="/admin/analytics" style={{ textDecoration: 'none', color: 'inherit' }}>
          <div className="admin-kpi-card" style={{ borderTop: '3px solid #0D9488', height: '100%' }}>
            <div>
              <div className="admin-kpi-label">Today&apos;s Page Views</div>
              <div className="admin-kpi-num" style={{ color: '#0F766E' }}>{todayPageViews}</div>
              <div style={{ fontSize: '0.75rem', color: '#115E59', fontWeight: 600, marginTop: '2px' }}>
                {todaySessions} visitor sessions today
              </div>
            </div>
            <div style={{ width: 44, height: 44, borderRadius: 10, backgroundColor: '#F0FDFA', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#0D9488' }}>
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path>
                <circle cx="12" cy="12" r="3"></circle>
              </svg>
            </div>
          </div>
        </Link>
      </div>

      {/* Main Operations Grid: Tabs & Data Tables on Left | Telemetry & Quick Draft on Right */}
      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '1.75rem', alignItems: 'start' }}>
        {/* Left Column: Live Data Views */}
        <div className="admin-card" style={{ padding: 0, overflow: 'hidden' }}>
          {/* Tab Navigation Header */}
          <div style={{
            display: 'flex',
            alignItems: 'center',
            borderBottom: '1px solid #E2E8F0',
            backgroundColor: '#F8FAFC',
            padding: '0 1rem',
            overflowX: 'auto',
            gap: '0.5rem'
          }}>
            <button
              type="button"
              onClick={() => setActiveTab('inquiries')}
              style={{
                padding: '0.9rem 1.15rem',
                fontSize: '0.85rem',
                fontWeight: activeTab === 'inquiries' ? 800 : 600,
                color: activeTab === 'inquiries' ? '#01358b' : '#64748B',
                border: 'none',
                borderBottom: activeTab === 'inquiries' ? '3px solid #01358b' : '3px solid transparent',
                backgroundColor: 'transparent',
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                whiteSpace: 'nowrap'
              }}
            >
              <span>📩 Inquiries &amp; RFQs</span>
              {pendingSubmissionsCount > 0 && (
                <span style={{ backgroundColor: '#D32628', color: '#fff', fontSize: '0.68rem', padding: '1px 5px', borderRadius: 9999, fontWeight: 700 }}>
                  {pendingSubmissionsCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('products')}
              style={{
                padding: '0.9rem 1.15rem',
                fontSize: '0.85rem',
                fontWeight: activeTab === 'products' ? 800 : 600,
                color: activeTab === 'products' ? '#01358b' : '#64748B',
                border: 'none',
                borderBottom: activeTab === 'products' ? '3px solid #01358b' : '3px solid transparent',
                backgroundColor: 'transparent',
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                whiteSpace: 'nowrap'
              }}
            >
              <span>📦 Live Products ({productCount})</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('posts')}
              style={{
                padding: '0.9rem 1.15rem',
                fontSize: '0.85rem',
                fontWeight: activeTab === 'posts' ? 800 : 600,
                color: activeTab === 'posts' ? '#01358b' : '#64748B',
                border: 'none',
                borderBottom: activeTab === 'posts' ? '3px solid #01358b' : '3px solid transparent',
                backgroundColor: 'transparent',
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                whiteSpace: 'nowrap'
              }}
            >
              <span>✍️ Blog Articles ({postCount})</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('audit')}
              style={{
                padding: '0.9rem 1.15rem',
                fontSize: '0.85rem',
                fontWeight: activeTab === 'audit' ? 800 : 600,
                color: activeTab === 'audit' ? '#01358b' : '#64748B',
                border: 'none',
                borderBottom: activeTab === 'audit' ? '3px solid #01358b' : '3px solid transparent',
                backgroundColor: 'transparent',
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                whiteSpace: 'nowrap'
              }}
            >
              <span>🛡️ System Audit Trail</span>
            </button>
          </div>

          <div style={{ padding: '1.25rem' }}>
            {/* VIEW 1: INQUIRIES & RFQs */}
            {activeTab === 'inquiries' && (
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                  <div style={{ fontSize: '0.88rem', fontWeight: 700, color: '#1E293B' }}>
                    Live Customer Submissions &bull; Showing {stats?.recentSubmissions?.length || 0} latest
                  </div>
                  <Link href="/admin/submissions" style={{ fontSize: '0.82rem', color: '#01358b', fontWeight: 700, textDecoration: 'none' }}>
                    View All {totalSubmissionsCount} Submissions &rarr;
                  </Link>
                </div>

                {(!stats?.recentSubmissions || stats.recentSubmissions.length === 0) ? (
                  <div style={{ padding: '3rem 1rem', textAlign: 'center', color: '#94A3B8' }}>
                    <div style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>📬</div>
                    <div style={{ fontWeight: 600, color: '#475569' }}>No customer inquiries in database yet.</div>
                    <div style={{ fontSize: '0.82rem', marginTop: '4px' }}>
                      Test submissions from the contact form, product datasheets, or RFQ quotation cart will appear here live.
                    </div>
                  </div>
                ) : (
                  <div className="admin-table-container">
                    <table className="admin-table">
                      <thead>
                        <tr>
                          <th>Submitter</th>
                          <th>Inquiry / Subject</th>
                          <th>Received</th>
                          <th>Status</th>
                          <th>Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {(stats.recentSubmissions || []).map((sub: any) => {
                          const name = sub.name || 'Anonymous';
                          const email = sub.email || '';
                          const phone = sub.phone || '';
                          const org = sub.organization || '';
                          const subject = sub.subject || sub.form?.title || 'Direct Inquiry';

                          return (
                            <tr key={sub.id}>
                              <td>
                                <div style={{ fontWeight: 700, color: '#0F172A' }}>{name}</div>
                                {org && <div style={{ fontSize: '0.75rem', color: '#01358b', fontWeight: 600 }}>{org}</div>}
                                <div style={{ fontSize: '0.74rem', color: '#64748B' }}>
                                  {email} {phone ? `• ${phone}` : ''}
                                </div>
                              </td>
                              <td>
                                <span style={{ fontSize: '0.82rem', fontWeight: 600, color: '#334155' }}>
                                  {subject}
                                </span>
                                {sub.sourcePage && (
                                  <div style={{ fontSize: '0.72rem', color: '#94A3B8' }}>
                                    via {sub.sourcePage}
                                  </div>
                                )}
                              </td>
                              <td style={{ fontSize: '0.78rem', color: '#64748B', whiteSpace: 'nowrap' }}>
                                {new Date(sub.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                              </td>
                              <td>
                                <select
                                  value={sub.status || 'pending'}
                                  onChange={(e) => handleStatusChange(sub.id, e.target.value)}
                                  className="admin-select admin-select-sm"
                                  style={{
                                    padding: '0.25rem 0.5rem',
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
                                    border: '1px solid #E2E8F0',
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
                                <button
                                  type="button"
                                  onClick={() => setSelectedSubmission(sub)}
                                  className="admin-btn admin-btn-secondary admin-btn-sm"
                                  style={{ fontSize: '0.74rem', padding: '0.28rem 0.6rem' }}
                                >
                                  Inspect &rarr;
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {/* VIEW 2: PRODUCTS */}
            {activeTab === 'products' && (
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                  <div style={{ fontSize: '0.88rem', fontWeight: 700, color: '#1E293B' }}>
                    Live Hardware Catalog &bull; Showing recently updated items
                  </div>
                  <Link href="/admin/products" style={{ fontSize: '0.82rem', color: '#01358b', fontWeight: 700, textDecoration: 'none' }}>
                    Manage Full Catalog ({productCount}) &rarr;
                  </Link>
                </div>

                <div className="admin-table-container">
                  <table className="admin-table">
                    <thead>
                      <tr>
                        <th>Hardware / Model</th>
                        <th>Category</th>
                        <th>Status</th>
                        <th>Updated</th>
                        <th>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(stats?.recentProducts || []).map((prod: any) => (
                        <tr key={prod.id}>
                          <td>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img
                                src={prod.featuredImage || '/assets/images/logo.png'}
                                alt=""
                                style={{ width: 36, height: 36, objectFit: 'contain', borderRadius: 6, backgroundColor: '#F8FAFC', border: '1px solid #E2E8F0' }}
                              />
                              <div>
                                <div style={{ fontWeight: 700, color: '#0F172A' }}>{prod.name}</div>
                                {prod.modelCode && <div style={{ fontSize: '0.72rem', color: '#64748B' }}>Model: {prod.modelCode}</div>}
                              </div>
                            </div>
                          </td>
                          <td>
                            <span style={{ fontSize: '0.8rem', color: '#334155', fontWeight: 600 }}>
                              {prod.category?.name || 'Uncategorized'}
                            </span>
                          </td>
                          <td>
                            <span style={{
                              padding: '2px 8px',
                              borderRadius: 9999,
                              fontSize: '0.72rem',
                              fontWeight: 700,
                              backgroundColor: prod.status === 'published' ? '#DCFCE7' : '#FEF3C7',
                              color: prod.status === 'published' ? '#15803D' : '#D97706',
                              textTransform: 'uppercase'
                            }}>
                              {prod.status}
                            </span>
                          </td>
                          <td style={{ fontSize: '0.78rem', color: '#64748B', whiteSpace: 'nowrap' }}>
                            {new Date(prod.updatedAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                          </td>
                          <td>
                            <div style={{ display: 'flex', gap: '6px' }}>
                              <Link
                                href={`/admin/products?edit=${prod.id}`}
                                className="admin-btn admin-btn-secondary admin-btn-sm"
                                style={{ fontSize: '0.74rem', padding: '0.28rem 0.6rem' }}
                              >
                                Edit
                              </Link>
                              <Link
                                href={`/products/${prod.category?.slug || 'access-automation'}/${prod.slug}`}
                                target="_blank"
                                className="admin-btn admin-btn-secondary admin-btn-sm"
                                style={{ fontSize: '0.74rem', padding: '0.28rem 0.5rem' }}
                                title="View on website"
                              >
                                ↗
                              </Link>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* VIEW 3: BLOG POSTS */}
            {activeTab === 'posts' && (
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                  <div style={{ fontSize: '0.88rem', fontWeight: 700, color: '#1E293B' }}>
                    Live Engineering Blog Articles &bull; {postCount} total in database
                  </div>
                  <Link href="/admin/posts" style={{ fontSize: '0.82rem', color: '#01358b', fontWeight: 700, textDecoration: 'none' }}>
                    Manage All Posts ({postCount}) &rarr;
                  </Link>
                </div>

                <div className="admin-table-container">
                  <table className="admin-table">
                    <thead>
                      <tr>
                        <th>Article Headline</th>
                        <th>Author</th>
                        <th>Status</th>
                        <th>Updated</th>
                        <th>Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(stats?.recentPosts || []).map((post: any) => (
                        <tr key={post.id}>
                          <td>
                            <div style={{ fontWeight: 700, color: '#0F172A', maxWidth: '380px', lineHeight: 1.35 }}>
                              {post.title}
                            </div>
                            <div style={{ fontSize: '0.72rem', color: '#64748B', marginTop: '2px' }}>
                              /blogs/{post.slug}/
                            </div>
                          </td>
                          <td style={{ fontSize: '0.8rem', color: '#334155' }}>
                            {post.authorName || 'Neptune Editorial'}
                          </td>
                          <td>
                            <span style={{
                              padding: '2px 8px',
                              borderRadius: 9999,
                              fontSize: '0.72rem',
                              fontWeight: 700,
                              backgroundColor: post.status === 'published' ? '#DCFCE7' : '#FEF3C7',
                              color: post.status === 'published' ? '#15803D' : '#D97706',
                              textTransform: 'uppercase'
                            }}>
                              {post.status}
                            </span>
                          </td>
                          <td style={{ fontSize: '0.78rem', color: '#64748B', whiteSpace: 'nowrap' }}>
                            {new Date(post.updatedAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                          </td>
                          <td>
                            <div style={{ display: 'flex', gap: '6px' }}>
                              <Link
                                href={`/admin/posts?edit=${post.id}`}
                                className="admin-btn admin-btn-secondary admin-btn-sm"
                                style={{ fontSize: '0.74rem', padding: '0.28rem 0.6rem' }}
                              >
                                Edit
                              </Link>
                              <Link
                                href={`/blogs/${post.slug}`}
                                target="_blank"
                                className="admin-btn admin-btn-secondary admin-btn-sm"
                                style={{ fontSize: '0.74rem', padding: '0.28rem 0.5rem' }}
                                title="View live article"
                              >
                                ↗
                              </Link>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* VIEW 4: SYSTEM AUDIT LOG */}
            {activeTab === 'audit' && (
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                  <div style={{ fontSize: '0.88rem', fontWeight: 700, color: '#1E293B' }}>
                    Live Security &amp; Activity Audit Stream
                  </div>
                  <Link href="/admin/logs" style={{ fontSize: '0.82rem', color: '#01358b', fontWeight: 700, textDecoration: 'none' }}>
                    View Full Audit History &rarr;
                  </Link>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                  {(stats?.recentAuditLogs || []).map((log: any) => (
                    <div
                      key={log.id}
                      style={{
                        padding: '0.75rem 1rem',
                        backgroundColor: '#F8FAFC',
                        border: '1px solid #E2E8F0',
                        borderRadius: '8px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '1rem',
                        fontSize: '0.82rem'
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                        <span style={{
                          padding: '2px 8px',
                          borderRadius: '4px',
                          fontWeight: 800,
                          fontSize: '0.7rem',
                          backgroundColor:
                            log.action?.includes('CREATE') ? '#DCFCE7' :
                            log.action?.includes('DELETE') ? '#FEE2E2' : '#EFF6FF',
                          color:
                            log.action?.includes('CREATE') ? '#15803D' :
                            log.action?.includes('DELETE') ? '#B91C1C' : '#1D4ED8'
                        }}>
                          {log.action}
                        </span>
                        <span style={{ color: '#0F172A', fontWeight: 600 }}>
                          {log.entityType ? `${log.entityType.toUpperCase()}: ` : ''}
                          {log.details ? (typeof log.details === 'string' ? log.details : JSON.stringify(log.details)) : log.entityId}
                        </span>
                      </div>
                      <div style={{ color: '#64748B', fontSize: '0.75rem', whiteSpace: 'nowrap' }}>
                        {log.userName ? `by ${log.userName} • ` : ''}
                        {new Date(log.createdAt).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Quick Draft & Live System Telemetry */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          {/* Quick Draft Studio */}
          <div className="admin-card">
            <div className="admin-card-header">
              <h3 className="admin-card-title">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M12 20h9"></path>
                  <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"></path>
                </svg>
                Instant Article Draft
              </h3>
            </div>

            {draftMsg && (
              <div style={{
                fontSize: '0.82rem',
                padding: '0.5rem 0.75rem',
                borderRadius: '6px',
                marginBottom: '1rem',
                backgroundColor: draftMsg.includes('real time') ? '#DCFCE7' : '#FEE2E2',
                color: draftMsg.includes('real time') ? '#15803D' : '#B91C1C',
                fontWeight: 600
              }}>
                {draftMsg}
              </div>
            )}

            <form onSubmit={handleQuickDraft}>
              <div className="admin-form-group">
                <label className="admin-label">Article Headline</label>
                <input
                  type="text"
                  placeholder="e.g. Sub-Second Toll Clearance Automation..."
                  className="admin-input"
                  value={draftTitle}
                  onChange={(e) => setDraftTitle(e.target.value)}
                  required
                />
              </div>

              <div className="admin-form-group">
                <label className="admin-label">Lead Excerpt / Summary</label>
                <textarea
                  rows={3}
                  placeholder="Technical summary of perimeter hardware, duty cycles, or deployment standards..."
                  className="admin-textarea"
                  value={draftContent}
                  onChange={(e) => setDraftContent(e.target.value)}
                />
              </div>

              <button
                type="submit"
                disabled={draftSaving}
                className="admin-btn admin-btn-primary admin-btn-sm"
                style={{ width: '100%', fontWeight: 700 }}
              >
                {draftSaving ? 'Saving to Database...' : 'Save Live Draft'}
              </button>
            </form>
          </div>

          {/* Live System & Database Telemetry (100% Live Fetched) */}
          <div className="admin-card">
            <div className="admin-card-header">
              <h3 className="admin-card-title">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="10"></circle>
                  <polyline points="12 6 12 12 14 14"></polyline>
                </svg>
                Database &amp; Engine Telemetry
              </h3>
            </div>

            <div style={{ fontSize: '0.82rem', display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid #F3F4F6', paddingBottom: '0.4rem' }}>
                <span style={{ color: '#6B7280' }}>Database Engine</span>
                <span style={{ fontWeight: 700, color: '#111827' }}>
                  {stats?.system?.database || 'SQLite (Prisma 6.4.1)'}
                </span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid #F3F4F6', paddingBottom: '0.4rem' }}>
                <span style={{ color: '#6B7280' }}>Database File Size</span>
                <span style={{ fontWeight: 700, color: '#01358b' }}>
                  {stats?.system?.databaseSizeFormatted || '1.82 MB'}
                </span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid #F3F4F6', paddingBottom: '0.4rem' }}>
                <span style={{ color: '#6B7280' }}>Total Database Records</span>
                <span style={{ fontWeight: 700, color: '#059669' }}>
                  {stats?.system?.totalRecords || 0} items
                </span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid #F3F4F6', paddingBottom: '0.4rem' }}>
                <span style={{ color: '#6B7280' }}>Node Process Uptime</span>
                <span style={{ fontWeight: 600, color: '#111827' }}>
                  {uptimeHours}h {uptimeMins}m
                </span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid #F3F4F6', paddingBottom: '0.4rem' }}>
                <span style={{ color: '#6B7280' }}>Heap Memory Usage</span>
                <span style={{ fontWeight: 600, color: '#111827' }}>
                  {stats?.system?.memoryUsageMb || 0} MB
                </span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid #F3F4F6', paddingBottom: '0.4rem' }}>
                <span style={{ color: '#6B7280' }}>Media Assets Stored</span>
                <span style={{ fontWeight: 600, color: '#111827' }}>
                  {stats?.counts?.media || 0} files
                </span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: '#6B7280' }}>Registered Operators</span>
                <span style={{ fontWeight: 600, color: '#059669' }}>
                  {stats?.counts?.users || 0} authorized accounts
                </span>
              </div>
            </div>
          </div>

          {/* Quick Management Shortcuts */}
          <div className="admin-card">
            <div className="admin-card-header">
              <h3 className="admin-card-title">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon>
                </svg>
                Core Management Shortcuts
              </h3>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
              <Link href="/admin/products" className="admin-btn admin-btn-secondary admin-btn-sm" style={{ justifyContent: 'center' }}>
                Products
              </Link>
              <Link href="/admin/categories" className="admin-btn admin-btn-secondary admin-btn-sm" style={{ justifyContent: 'center' }}>
                Categories
              </Link>
              <Link href="/admin/submissions" className="admin-btn admin-btn-secondary admin-btn-sm" style={{ justifyContent: 'center' }}>
                Inquiries
              </Link>
              <Link href="/admin/posts" className="admin-btn admin-btn-secondary admin-btn-sm" style={{ justifyContent: 'center' }}>
                Blog Posts
              </Link>
              <Link href="/admin/analytics" className="admin-btn admin-btn-secondary admin-btn-sm" style={{ justifyContent: 'center' }}>
                Analytics
              </Link>
              <Link href="/admin/seo" className="admin-btn admin-btn-secondary admin-btn-sm" style={{ justifyContent: 'center' }}>
                SEO Studio
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Inquiry Detail Inspector Modal */}
      {selectedSubmission && (
        <div style={{
          position: 'fixed',
          inset: 0,
          backgroundColor: 'rgba(15, 23, 42, 0.75)',
          backdropFilter: 'blur(4px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 9999,
          padding: '1.5rem'
        }}>
          <div style={{
            backgroundColor: '#FFFFFF',
            borderRadius: '16px',
            maxWidth: '620px',
            width: '100%',
            maxHeight: '90vh',
            overflowY: 'auto',
            padding: '2rem',
            boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.45)',
            border: '1px solid #E2E8F0',
            position: 'relative'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1.25rem' }}>
              <div>
                <span style={{ fontSize: '0.72rem', fontWeight: 800, textTransform: 'uppercase', color: '#01358b', letterSpacing: '0.08em' }}>
                  {selectedSubmission.form?.title || selectedSubmission.formSlug || 'Inquiry Details'}
                </span>
                <h3 style={{ fontSize: '1.35rem', fontWeight: 800, color: '#0F172A', margin: '0.25rem 0 0 0' }}>
                  {selectedSubmission.name || 'Anonymous Customer'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedSubmission(null)}
                style={{
                  background: 'none',
                  border: '1px solid #E2E8F0',
                  borderRadius: '50%',
                  width: 32,
                  height: 32,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                  fontSize: '1rem',
                  color: '#64748B'
                }}
              >
                ✕
              </button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', backgroundColor: '#F8FAFC', padding: '1rem', borderRadius: '10px', marginBottom: '1.25rem' }}>
              <div>
                <div style={{ fontSize: '0.74rem', color: '#64748B' }}>Email Address</div>
                <div style={{ fontWeight: 700, color: '#0F172A', fontSize: '0.88rem' }}>{selectedSubmission.email || 'None'}</div>
              </div>
              <div>
                <div style={{ fontSize: '0.74rem', color: '#64748B' }}>Phone / Mobile</div>
                <div style={{ fontWeight: 700, color: '#0F172A', fontSize: '0.88rem' }}>{selectedSubmission.phone || 'None'}</div>
              </div>
              <div>
                <div style={{ fontSize: '0.74rem', color: '#64748B' }}>Organization / Company</div>
                <div style={{ fontWeight: 700, color: '#01358b', fontSize: '0.88rem' }}>{selectedSubmission.organization || 'Not provided'}</div>
              </div>
              <div>
                <div style={{ fontSize: '0.74rem', color: '#64748B' }}>Submission Date</div>
                <div style={{ fontWeight: 600, color: '#0F172A', fontSize: '0.84rem' }}>
                  {new Date(selectedSubmission.createdAt).toLocaleString()}
                </div>
              </div>
            </div>

            {selectedSubmission.message && (
              <div style={{ marginBottom: '1.25rem' }}>
                <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#475569', textTransform: 'uppercase', marginBottom: '0.4rem' }}>
                  Requirements &amp; Message
                </div>
                <div style={{ backgroundColor: '#F1F5F9', padding: '0.85rem 1rem', borderRadius: '8px', fontSize: '0.88rem', color: '#1E293B', lineHeight: 1.6 }}>
                  {selectedSubmission.message}
                </div>
              </div>
            )}

            {/* Custom Payload Form Fields */}
            {selectedSubmission.data && Object.keys(selectedSubmission.data).length > 0 && (
              <div style={{ marginBottom: '1.5rem' }}>
                <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#475569', textTransform: 'uppercase', marginBottom: '0.4rem' }}>
                  Additional Form Payload Data
                </div>
                <div style={{ backgroundColor: '#F8FAFC', border: '1px solid #E2E8F0', padding: '0.85rem 1rem', borderRadius: '8px', fontSize: '0.8rem', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  {Object.entries(selectedSubmission.data).map(([k, v]: [string, any]) => (
                    <div key={k} style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid #F1F5F9', paddingBottom: '4px' }}>
                      <span style={{ color: '#64748B', fontWeight: 600 }}>{k}:</span>
                      <span style={{ color: '#0F172A', fontWeight: 700 }}>{typeof v === 'object' ? JSON.stringify(v) : String(v)}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderTop: '1px solid #E2E8F0', paddingTop: '1.25rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span style={{ fontSize: '0.82rem', fontWeight: 700, color: '#334155' }}>Update Status:</span>
                <select
                  value={selectedSubmission.status || 'pending'}
                  onChange={(e) => handleStatusChange(selectedSubmission.id, e.target.value)}
                  className="admin-select"
                  style={{ fontSize: '0.82rem', padding: '0.35rem 0.75rem' }}
                >
                  <option value="pending">⏳ Pending Review</option>
                  <option value="contacted">📞 Customer Contacted</option>
                  <option value="converted">✅ Converted to Project</option>
                  <option value="archived">📁 Archived</option>
                  <option value="spam">🚫 Mark as Spam</option>
                </select>
              </div>

              <button
                type="button"
                onClick={() => setSelectedSubmission(null)}
                className="admin-btn admin-btn-primary admin-btn-sm"
              >
                Close Inspector
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
