'use client';

import React, { useEffect, useState, useCallback, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { adminFetch } from '@/lib/adminApi';

type AnalyticsTab =
  | 'overview'
  | 'live'
  | 'visitors'
  | 'sessions'
  | 'journeys'
  | 'pages'
  | 'features'
  | 'heatmaps'
  | 'forms'
  | 'search'
  | 'products'
  | 'ai'
  | 'funnels'
  | 'traffic'
  | 'errors'
  | 'audit'
  | 'settings';

function AdminAnalyticsPageInner() {
  const searchParams = useSearchParams();
  const initialTab = (searchParams.get('tab') as AnalyticsTab) || 'overview';
  const [activeTab, setActiveTab] = useState<AnalyticsTab>(initialTab);

  useEffect(() => {
    const tabParam = searchParams.get('tab') as AnalyticsTab;
    if (tabParam) {
      setActiveTab(tabParam);
    }
  }, [searchParams]);

  const [range, setRange] = useState('30d');
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  // Overview & Data States
  const [data, setData] = useState<any>(null);
  const [liveData, setLiveData] = useState<any>(null);
  const [selectedVisitor, setSelectedVisitor] = useState<any>(null);
  const [selectedSessionJourney, setSelectedSessionJourney] = useState<any>(null);

  // Heatmap State
  const [heatmapPageUrl, setHeatmapPageUrl] = useState('/');

  // Coverage & Settings State
  const [settingsData, setSettingsData] = useState<any>(null);
  const [savingSettings, setSavingSettings] = useState(false);
  const [settingsForm, setSettingsForm] = useState({
    tracking_enabled: 'true',
    session_timeout_minutes: '30',
    retention_days: '365',
    anonymize_ip: 'true',
    excluded_paths: '/admin*, /api/admin*',
  });

  // Export State
  const [exporting, setExporting] = useState(false);

  // Fetch Current View Data
  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      setErrorMsg('');
      const res = await adminFetch(`/api/tracking/stats/?view=${activeTab === 'funnels' ? 'conversions' : activeTab}&range=${range}&pageUrl=${encodeURIComponent(heatmapPageUrl)}`);
      if (res.ok) {
        const json = await res.json();
        setData(json);
      } else {
        const err = await res.json();
        setErrorMsg(err.error || 'Failed to fetch analytics data');
      }
    } catch (err: any) {
      setErrorMsg(err.message || 'Error communicating with server');
    } finally {
      setLoading(false);
    }
  }, [activeTab, range, heatmapPageUrl]);

  // Fetch Live Activity
  const fetchLive = async () => {
    try {
      const res = await adminFetch('/api/tracking/live/');
      if (res.ok) {
        const json = await res.json();
        setLiveData(json);
      }
    } catch {}
  };

  // Fetch Settings & Coverage
  const fetchSettings = async () => {
    try {
      const res = await adminFetch('/api/tracking/settings/');
      if (res.ok) {
        const json = await res.json();
        setSettingsData(json);
        if (json.settings) {
          setSettingsForm({
            tracking_enabled: json.settings.tracking_enabled || 'true',
            session_timeout_minutes: json.settings.session_timeout_minutes || '30',
            retention_days: json.settings.retention_days || '365',
            anonymize_ip: json.settings.anonymize_ip || 'true',
            excluded_paths: json.settings.excluded_paths || '/admin*, /api/admin*',
          });
        }
      }
    } catch {}
  };

  useEffect(() => {
    fetchData();
    fetchLive();
    if (activeTab === 'settings') {
      fetchSettings();
    }
  }, [activeTab, range, fetchData]);

  // Live polling interval for Live tab
  useEffect(() => {
    const interval = setInterval(() => {
      fetchLive();
      if (activeTab === 'live') {
        fetchData();
      }
    }, 6000);
    return () => clearInterval(interval);
  }, [activeTab, fetchData]);

  // Handle Export
  const handleExport = async (type: string, format: 'csv' | 'json') => {
    try {
      setExporting(true);
      const url = `/api/tracking/export/?type=${type}&format=${format}`;
      const res = await adminFetch(url);
      if (res.ok) {
        const blob = await res.blob();
        const downloadUrl = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = downloadUrl;
        a.download = `neptune_${type}_${new Date().toISOString().split('T')[0]}.${format}`;
        document.body.appendChild(a);
        a.click();
        a.remove();
      } else {
        alert('Failed to export report');
      }
    } catch (e) {
      alert('Error exporting analytics');
    } finally {
      setExporting(false);
    }
  };

  // Save Settings
  const handleSaveSettings = async () => {
    try {
      setSavingSettings(true);
      const res = await adminFetch('/api/tracking/settings/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(settingsForm),
      });
      if (res.ok) {
        alert('Tracking configuration updated successfully!');
        fetchSettings();
      } else {
        alert('Failed to save settings');
      }
    } catch (e) {
      alert('Error updating configuration');
    } finally {
      setSavingSettings(false);
    }
  };

  return (
    <div style={{ paddingBottom: '3rem' }}>
      {/* =======================================================================
          1. HEADER BAR & CONTROLS
          ======================================================================= */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem', marginBottom: '1.5rem' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
            <h2 style={{ fontSize: '1.35rem', fontWeight: 800, color: '#0F172A', margin: 0 }}>
              Website Intelligence &amp; User Journey Analytics
            </h2>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', backgroundColor: '#DCFCE7', color: '#15803D', padding: '3px 10px', borderRadius: '999px', fontSize: '0.75rem', fontWeight: 700 }}>
              <span style={{ width: 8, height: 8, borderRadius: '50%', backgroundColor: '#22C55E', animation: 'pulse 1.8s infinite' }} />
              LIVE: {liveData?.activeVisitorsCount ?? 0} ACTIVE
            </div>
          </div>
          <p style={{ fontSize: '0.82rem', color: '#64748B', margin: '3px 0 0 0' }}>
            Chronological User Journey Tracking, Real-Time Visitor Metrics, Heatmaps &amp; Full Backend Audit Logging
          </p>
        </div>

        {/* Range Selector & Action Buttons */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', backgroundColor: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: '8px', padding: '3px' }}>
            {[
              { id: 'today', label: 'Today' },
              { id: 'yesterday', label: 'Yesterday' },
              { id: '7d', label: '7 Days' },
              { id: '30d', label: '30 Days' },
              { id: '90d', label: '90 Days' },
            ].map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => setRange(r.id)}
                style={{
                  padding: '5px 12px',
                  fontSize: '0.78rem',
                  fontWeight: range === r.id ? 700 : 500,
                  backgroundColor: range === r.id ? '#01358B' : 'transparent',
                  color: range === r.id ? '#FFFFFF' : '#64748B',
                  border: 'none',
                  borderRadius: '6px',
                  cursor: 'pointer',
                  transition: 'all 0.15s ease',
                }}
              >
                {r.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={fetchData}
            className="admin-btn admin-btn-secondary admin-btn-sm"
            title="Refresh Data"
          >
            ↻ Refresh
          </button>

          <button
            type="button"
            onClick={() => handleExport(activeTab === 'visitors' ? 'visitors' : activeTab === 'sessions' ? 'sessions' : 'events', 'csv')}
            disabled={exporting}
            className="admin-btn admin-btn-secondary admin-btn-sm"
          >
            {exporting ? 'Exporting...' : '📥 Export CSV'}
          </button>
        </div>
      </div>

      {/* =======================================================================
          2. NAVIGATION TABS (Horizontal Scrollable Menu)
          ======================================================================= */}
      <div style={{
        display: 'flex',
        gap: '4px',
        backgroundColor: '#FFFFFF',
        border: '1px solid #E2E8F0',
        borderRadius: '10px',
        padding: '5px',
        marginBottom: '1.5rem',
        overflowX: 'auto',
        boxShadow: '0 1px 3px rgba(0,0,0,0.03)',
      }}>
        {[
          { id: 'overview', label: '📊 Overview' },
          { id: 'live', label: '🟢 Live Monitor' },
          { id: 'visitors', label: '👥 Visitors' },
          { id: 'sessions', label: '⏱️ Sessions' },
          { id: 'journeys', label: '🗺️ User Journeys' },
          { id: 'pages', label: '📄 Page Analytics' },
          { id: 'features', label: '🧩 Feature Usage' },
          { id: 'heatmaps', label: '🎯 Click & Scroll' },
          { id: 'forms', label: '📝 Form Analytics' },
          { id: 'search', label: '🔍 Search Analytics' },
          { id: 'products', label: '🛠️ Hardware Analytics' },
          { id: 'ai', label: '🤖 AI Specialist' },
          { id: 'funnels', label: '⚡ Conversion Funnels' },
          { id: 'traffic', label: '🚦 Traffic Sources' },
          { id: 'errors', label: '⚠️ Technical Errors' },
          { id: 'settings', label: '⚙️ Settings & Coverage' },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => {
              setActiveTab(tab.id as AnalyticsTab);
              setSelectedVisitor(null);
              setSelectedSessionJourney(null);
            }}
            style={{
              padding: '8px 14px',
              fontSize: '0.82rem',
              fontWeight: activeTab === tab.id ? 800 : 500,
              color: activeTab === tab.id ? '#01358B' : '#64748B',
              backgroundColor: activeTab === tab.id ? '#EFF6FF' : 'transparent',
              border: 'none',
              borderRadius: '7px',
              cursor: 'pointer',
              whiteSpace: 'nowrap',
              transition: 'all 0.15s ease',
            }}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {errorMsg && (
        <div style={{ padding: '0.75rem 1rem', borderRadius: 8, backgroundColor: '#FEE2E2', color: '#B91C1C', border: '1px solid #FCA5A5', marginBottom: '1.25rem', fontSize: '0.85rem' }}>
          ⚠️ {errorMsg}
        </div>
      )}

      {loading && !data && (
        <div style={{ textAlign: 'center', padding: '4rem 1rem', color: '#64748B' }}>
          <div style={{ width: 36, height: 36, border: '3px solid #E2E8F0', borderTopColor: '#01358B', borderRadius: '50%', margin: '0 auto 1rem auto', animation: 'spin 0.8s linear infinite' }} />
          Loading Neptune Intelligence telemetry...
        </div>
      )}

      {/* =======================================================================
          TAB 1: OVERVIEW DASHBOARD
          ======================================================================= */}
      {activeTab === 'overview' && data?.metrics && (
        <div>
          {/* 4 Primary KPI Cards */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem', marginBottom: '1.5rem' }}>
            <div className="admin-card" style={{ padding: '1.25rem', borderLeft: '4px solid #01358B' }}>
              <div style={{ fontSize: '0.78rem', fontWeight: 700, color: '#64748B', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Total Visitors</div>
              <div style={{ fontSize: '1.75rem', fontWeight: 800, color: '#0F172A', marginTop: '0.35rem' }}>
                {data.metrics.totalVisitors.toLocaleString()}
              </div>
              <div style={{ fontSize: '0.75rem', color: '#16A34A', marginTop: '0.2rem' }}>
                {data.metrics.newVisitors} New • {data.metrics.returningVisitors} Returning
              </div>
            </div>

            <div className="admin-card" style={{ padding: '1.25rem', borderLeft: '4px solid #0284C7' }}>
              <div style={{ fontSize: '0.78rem', fontWeight: 700, color: '#64748B', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Sessions &amp; Views</div>
              <div style={{ fontSize: '1.75rem', fontWeight: 800, color: '#0F172A', marginTop: '0.35rem' }}>
                {data.metrics.totalSessions.toLocaleString()}
              </div>
              <div style={{ fontSize: '0.75rem', color: '#64748B', marginTop: '0.2rem' }}>
                {data.metrics.pageViews.toLocaleString()} Pageviews ({data.metrics.pagesPerSession} / session)
              </div>
            </div>

            <div className="admin-card" style={{ padding: '1.25rem', borderLeft: '4px solid #16A34A' }}>
              <div style={{ fontSize: '0.78rem', fontWeight: 700, color: '#64748B', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Avg Duration</div>
              <div style={{ fontSize: '1.75rem', fontWeight: 800, color: '#0F172A', marginTop: '0.35rem' }}>
                {Math.floor(data.metrics.avgDuration / 60)}m {data.metrics.avgDuration % 60}s
              </div>
              <div style={{ fontSize: '0.75rem', color: '#64748B', marginTop: '0.2rem' }}>
                Bounce Rate: {data.metrics.bounceRate}%
              </div>
            </div>

            <div className="admin-card" style={{ padding: '1.25rem', borderLeft: '4px solid #D32628' }}>
              <div style={{ fontSize: '0.78rem', fontWeight: 700, color: '#64748B', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Conversions &amp; RFQs</div>
              <div style={{ fontSize: '1.75rem', fontWeight: 800, color: '#0F172A', marginTop: '0.35rem' }}>
                {data.metrics.totalConversions.toLocaleString()}
              </div>
              <div style={{ fontSize: '0.75rem', color: '#D32628', fontWeight: 700, marginTop: '0.2rem' }}>
                {data.metrics.conversionRate}% Conversion Rate
              </div>
            </div>
          </div>

          {/* Grid: Top Pages & Traffic Sources */}
          <div style={{ display: 'grid', gridTemplateColumns: '1.3fr 1fr', gap: '1.25rem', marginBottom: '1.5rem' }}>
            <div className="admin-card">
              <div className="admin-card-header">
                <h3 className="admin-card-title">Top Viewed Pages</h3>
                <span style={{ fontSize: '0.75rem', color: '#64748B' }}>Real Captured Views</span>
              </div>
              <div style={{ padding: '0 1.25rem 1rem 1.25rem' }}>
                <table className="admin-table">
                  <thead>
                    <tr>
                      <th>Page Route</th>
                      <th style={{ textAlign: 'right' }}>Views</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.topPages?.map((p: any) => (
                      <tr key={p.pageUrl}>
                        <td style={{ fontWeight: 600, color: '#0F172A', fontSize: '0.82rem' }}>
                          <Link href={p.pageUrl} target="_blank" style={{ color: '#01358B', textDecoration: 'none' }}>
                            {p.pageUrl}
                          </Link>
                        </td>
                        <td style={{ textAlign: 'right', fontWeight: 700 }}>{p.views.toLocaleString()}</td>
                      </tr>
                    ))}
                    {(!data.topPages || data.topPages.length === 0) && (
                      <tr>
                        <td colSpan={2} style={{ textAlign: 'center', color: '#94A3B8', padding: '1.5rem' }}>
                          No page views recorded in this period yet.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="admin-card">
              <div className="admin-card-header">
                <h3 className="admin-card-title">Traffic Sources &amp; Channels</h3>
              </div>
              <div style={{ padding: '1.25rem' }}>
                {data.trafficSources?.map((s: any) => {
                  const pct = data.metrics.totalSessions > 0 ? Math.round((s.count / data.metrics.totalSessions) * 100) : 0;
                  return (
                    <div key={s.source} style={{ marginBottom: '0.85rem' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', marginBottom: '4px' }}>
                        <span style={{ fontWeight: 600, textTransform: 'capitalize' }}>{s.source}</span>
                        <span style={{ color: '#64748B' }}>{s.count} ({pct}%)</span>
                      </div>
                      <div style={{ height: 6, width: '100%', backgroundColor: '#F1F5F9', borderRadius: 999, overflow: 'hidden' }}>
                        <div style={{ height: '100%', width: `${pct}%`, backgroundColor: s.source === 'organic' ? '#16A34A' : s.source === 'direct' ? '#01358B' : '#0284C7' }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Recent Real Conversions Table */}
          <div className="admin-card">
            <div className="admin-card-header">
              <h3 className="admin-card-title">Recent Conversion Events &amp; RFQ Enquiries</h3>
            </div>
            <div style={{ padding: '0 1.25rem 1rem 1.25rem' }}>
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Type</th>
                    <th>Label</th>
                    <th>Page Source</th>
                    <th>Channel</th>
                    <th>Device</th>
                    <th>Timestamp</th>
                  </tr>
                </thead>
                <tbody>
                  {data.recentConversions?.map((c: any) => (
                    <tr key={c.id}>
                      <td>
                        <span className="admin-badge admin-badge-success">{c.key}</span>
                      </td>
                      <td style={{ fontWeight: 600 }}>{c.label}</td>
                      <td style={{ fontSize: '0.8rem', color: '#64748B' }}>{c.pageUrl}</td>
                      <td style={{ textTransform: 'capitalize' }}>{c.trafficSource}</td>
                      <td style={{ textTransform: 'capitalize' }}>{c.deviceType}</td>
                      <td style={{ fontSize: '0.78rem', color: '#94A3B8' }}>{new Date(c.createdAt).toLocaleString()}</td>
                    </tr>
                  ))}
                  {(!data.recentConversions || data.recentConversions.length === 0) && (
                    <tr>
                      <td colSpan={6} style={{ textAlign: 'center', color: '#94A3B8', padding: '1.5rem' }}>
                        No conversions recorded in this period yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* =======================================================================
          TAB 2: LIVE MONITOR
          ======================================================================= */}
      {activeTab === 'live' && (
        <div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '1.25rem', marginBottom: '1.5rem' }}>
            {/* Live Stats Summary */}
            <div className="admin-card" style={{ padding: '1.5rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '0.5rem' }}>
                <span style={{ width: 10, height: 10, borderRadius: '50%', backgroundColor: '#22C55E' }} />
                <span style={{ fontSize: '0.85rem', fontWeight: 700, color: '#16A34A', textTransform: 'uppercase' }}>Active Right Now</span>
              </div>
              <div style={{ fontSize: '3rem', fontWeight: 800, color: '#0F172A' }}>
                {liveData?.activeVisitorsCount ?? 0}
              </div>
              <div style={{ fontSize: '0.8rem', color: '#64748B', marginTop: '0.25rem' }}>
                Visitors active within the past 15 minutes.
              </div>

              <div style={{ marginTop: '1.5rem', paddingTop: '1rem', borderTop: '1px solid #E2E8F0' }}>
                <div style={{ fontSize: '0.78rem', fontWeight: 700, color: '#64748B', marginBottom: '0.5rem' }}>ACTIVE DEVICES</div>
                <div style={{ display: 'flex', gap: '0.75rem', fontSize: '0.82rem' }}>
                  <span>🖥️ Desktop: <strong>{liveData?.devices?.desktop ?? 0}</strong></span>
                  <span>📱 Mobile: <strong>{liveData?.devices?.mobile ?? 0}</strong></span>
                  <span>📟 Tablet: <strong>{liveData?.devices?.tablet ?? 0}</strong></span>
                </div>
              </div>

              <div style={{ marginTop: '1.5rem', paddingTop: '1rem', borderTop: '1px solid #E2E8F0' }}>
                <div style={{ fontSize: '0.78rem', fontWeight: 700, color: '#64748B', marginBottom: '0.5rem' }}>PAGES BEING VIEWED</div>
                {liveData?.activePages?.map((p: any) => (
                  <div key={p.pageUrl} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', padding: '4px 0' }}>
                    <span style={{ color: '#01358B', fontWeight: 600 }}>{p.pageUrl}</span>
                    <span className="admin-badge admin-badge-primary">{p.activeVisitors}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Live Event Stream */}
            <div className="admin-card">
              <div className="admin-card-header">
                <h3 className="admin-card-title">Real-Time Event Stream (Telemetry Ticker)</h3>
                <span style={{ fontSize: '0.75rem', color: '#16A34A', fontWeight: 600 }}>Auto-Refreshing</span>
              </div>
              <div style={{ maxHeight: '440px', overflowY: 'auto', padding: '0.75rem 1.25rem' }}>
                {liveData?.recentEvents?.map((e: any) => (
                  <div key={e.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid #F1F5F9', fontSize: '0.82rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <span className={`admin-badge ${e.status === 'error' ? 'admin-badge-danger' : 'admin-badge-primary'}`} style={{ fontSize: '0.7rem' }}>
                        {e.eventName}
                      </span>
                      <span style={{ color: '#0F172A', fontWeight: 500 }}>
                        {e.label || e.elementText || e.pageUrl}
                      </span>
                    </div>
                    <span style={{ color: '#94A3B8', fontSize: '0.75rem' }}>
                      {new Date(e.timestamp).toLocaleTimeString()}
                    </span>
                  </div>
                ))}
                {(!liveData?.recentEvents || liveData.recentEvents.length === 0) && (
                  <div style={{ textAlign: 'center', color: '#94A3B8', padding: '3rem' }}>
                    No events received in the last 15 minutes. Visit any website page in another tab to observe real-time events.
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =======================================================================
          TAB 3: VISITORS EXPLORER
          ======================================================================= */}
      {activeTab === 'visitors' && (
        <div>
          <div className="admin-card">
            <div className="admin-card-header">
              <h3 className="admin-card-title">Visitor Activity Explorer ({data?.totalCount ?? 0} Tracked Visitors)</h3>
              <span style={{ fontSize: '0.75rem', color: '#64748B' }}>Pseudonymous Privacy-Safe Identifiers</span>
            </div>
            <div className="admin-table-container">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Visitor ID</th>
                    <th>Type</th>
                    <th>Device</th>
                    <th>Initial Landing</th>
                    <th>Sessions</th>
                    <th>Total Events</th>
                    <th>First Seen</th>
                    <th>Last Active</th>
                    <th style={{ textAlign: 'right' }}>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {data?.visitors?.map((v: any) => (
                    <tr key={v.id}>
                      <td style={{ fontFamily: 'monospace', fontSize: '0.8rem', fontWeight: 600, color: '#01358B' }}>
                        {v.anonymousId}
                        {v.userEmail && <div style={{ fontSize: '0.7rem', color: '#16A34A' }}>✓ {v.userEmail}</div>}
                      </td>
                      <td>
                        <span className={`admin-badge ${v.visitorType === 'returning' ? 'admin-badge-primary' : 'admin-badge-secondary'}`}>
                          {v.visitorType}
                        </span>
                      </td>
                      <td style={{ fontSize: '0.8rem' }}>
                        {v.deviceType} • {v.browser}
                      </td>
                      <td style={{ fontSize: '0.8rem', color: '#475569', maxWidth: '200px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {v.initialLandingPage || '/'}
                      </td>
                      <td style={{ fontWeight: 700 }}>{v.totalSessions}</td>
                      <td style={{ fontWeight: 700 }}>{v.totalEvents}</td>
                      <td style={{ fontSize: '0.75rem', color: '#94A3B8' }}>{new Date(v.firstSeenAt).toLocaleDateString()}</td>
                      <td style={{ fontSize: '0.75rem', color: '#94A3B8' }}>{new Date(v.lastSeenAt).toLocaleString()}</td>
                      <td style={{ textAlign: 'right' }}>
                        <button
                          type="button"
                          onClick={() => setSelectedVisitor(v)}
                          className="admin-btn admin-btn-secondary admin-btn-sm"
                        >
                          Inspect Profile
                        </button>
                      </td>
                    </tr>
                  ))}
                  {(!data?.visitors || data.visitors.length === 0) && (
                    <tr>
                      <td colSpan={9} style={{ textAlign: 'center', padding: '2rem', color: '#94A3B8' }}>
                        No visitors found in this period.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Visitor Inspection Modal */}
          {selectedVisitor && (
            <div className="admin-modal-overlay" onClick={() => setSelectedVisitor(null)}>
              <div className="admin-modal-card" style={{ maxWidth: '650px' }} onClick={(e) => e.stopPropagation()}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
                  <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 800 }}>Visitor Profile &amp; Audit Card</h3>
                  <button onClick={() => setSelectedVisitor(null)} style={{ background: 'none', border: 'none', fontSize: '1.2rem', cursor: 'pointer', color: '#94A3B8' }}>✕</button>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.85rem', fontSize: '0.82rem', marginBottom: '1rem' }}>
                  <div><strong>Anonymous ID:</strong> <span style={{ fontFamily: 'monospace' }}>{selectedVisitor.anonymousId}</span></div>
                  <div><strong>Visitor Type:</strong> {selectedVisitor.visitorType}</div>
                  <div><strong>Device Context:</strong> {selectedVisitor.deviceType} / {selectedVisitor.browser} / {selectedVisitor.os}</div>
                  <div><strong>Total Sessions:</strong> {selectedVisitor.totalSessions}</div>
                  <div><strong>Total Interactions:</strong> {selectedVisitor.totalEvents} events</div>
                  <div><strong>Conversions:</strong> {selectedVisitor.totalConversions}</div>
                  <div><strong>First Seen:</strong> {new Date(selectedVisitor.firstSeenAt).toLocaleString()}</div>
                  <div><strong>Last Active:</strong> {new Date(selectedVisitor.lastSeenAt).toLocaleString()}</div>
                  <div style={{ gridColumn: 'span 2' }}><strong>First Landing Page:</strong> {selectedVisitor.initialLandingPage || '/'}</div>
                  <div style={{ gridColumn: 'span 2' }}><strong>Initial Referrer:</strong> {selectedVisitor.initialReferrer || 'Direct'}</div>
                </div>
                <button onClick={() => setSelectedVisitor(null)} className="admin-btn admin-btn-primary" style={{ width: '100%' }}>
                  Close Profile
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* =======================================================================
          TAB 4: SESSIONS VIEW
          ======================================================================= */}
      {activeTab === 'sessions' && (
        <div>
          <div className="admin-card">
            <div className="admin-card-header">
              <h3 className="admin-card-title">Session Telemetry ({data?.totalCount ?? 0} Recorded Sessions)</h3>
            </div>
            <div className="admin-table-container">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Session ID</th>
                    <th>Channel</th>
                    <th>Landing Page</th>
                    <th>Exit Page</th>
                    <th>Duration</th>
                    <th>Views</th>
                    <th>Events</th>
                    <th>Bounce?</th>
                    <th>Status</th>
                    <th>Started</th>
                  </tr>
                </thead>
                <tbody>
                  {data?.sessions?.map((s: any) => (
                    <tr key={s.id}>
                      <td style={{ fontFamily: 'monospace', fontSize: '0.8rem', fontWeight: 600, color: '#01358B' }}>
                        {s.sessionId.substring(0, 18)}...
                      </td>
                      <td style={{ textTransform: 'capitalize' }}>{s.trafficSource}</td>
                      <td style={{ fontSize: '0.8rem', color: '#475569' }}>{s.landingPage}</td>
                      <td style={{ fontSize: '0.8rem', color: '#475569' }}>{s.exitPage || s.landingPage}</td>
                      <td style={{ fontWeight: 600 }}>{s.durationSeconds}s</td>
                      <td style={{ fontWeight: 600 }}>{s.pageViewsCount}</td>
                      <td style={{ fontWeight: 600 }}>{s.eventsCount}</td>
                      <td>
                        <span className={`admin-badge ${s.isBounce ? 'admin-badge-danger' : 'admin-badge-success'}`}>
                          {s.isBounce ? 'Yes' : 'No'}
                        </span>
                      </td>
                      <td>
                        <span className={`admin-badge ${s.status === 'converted' ? 'admin-badge-success' : 'admin-badge-primary'}`}>
                          {s.status}
                        </span>
                      </td>
                      <td style={{ fontSize: '0.75rem', color: '#94A3B8' }}>{new Date(s.startedAt).toLocaleString()}</td>
                    </tr>
                  ))}
                  {(!data?.sessions || data.sessions.length === 0) && (
                    <tr>
                      <td colSpan={10} style={{ textAlign: 'center', padding: '2rem', color: '#94A3B8' }}>
                        No sessions recorded in this period.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* =======================================================================
          TAB 5: USER JOURNEYS & VISUAL TIMELINES
          ======================================================================= */}
      {activeTab === 'journeys' && (
        <div>
          <div className="admin-card">
            <div className="admin-card-header">
              <h3 className="admin-card-title">User Journey Visual Reconstruction</h3>
              <span style={{ fontSize: '0.75rem', color: '#64748B' }}>Chronological visitor paths from landing to exit or enquiry</span>
            </div>
            <div style={{ padding: '1.25rem' }}>
              {data?.journeys?.map((j: any) => (
                <div
                  key={j.id}
                  style={{
                    backgroundColor: '#F8FAFC',
                    border: '1px solid #E2E8F0',
                    borderRadius: '10px',
                    padding: '1.25rem',
                    marginBottom: '1rem',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.85rem', flexWrap: 'wrap', gap: '0.5rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                      <span style={{ fontWeight: 800, fontSize: '0.88rem', color: '#0F172A' }}>Session: {j.sessionId.substring(0, 16)}...</span>
                      <span className={`admin-badge ${j.isConverted ? 'admin-badge-success' : 'admin-badge-secondary'}`}>
                        {j.isConverted ? `✓ Converted (${j.conversionType})` : 'Exploratory'}
                      </span>
                      <span className="admin-badge admin-badge-primary">{j.trafficSource}</span>
                      <span style={{ fontSize: '0.75rem', color: '#64748B' }}>{j.deviceType}</span>
                    </div>
                    <span style={{ fontSize: '0.78rem', color: '#94A3B8' }}>
                      Started: {new Date(j.startedAt).toLocaleString()} ({j.durationSeconds}s duration)
                    </span>
                  </div>

                  {/* Flow Steps Breadcrumb Chain */}
                  <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '6px', marginBottom: '0.75rem' }}>
                    {j.pagesVisited?.map((page: string, idx: number) => (
                      <React.Fragment key={idx}>
                        <span style={{
                          padding: '4px 10px',
                          borderRadius: '6px',
                          backgroundColor: idx === 0 ? '#EFF6FF' : idx === j.pagesVisited.length - 1 ? '#F1F5F9' : '#FFFFFF',
                          border: '1px solid #CBD5E1',
                          fontSize: '0.78rem',
                          fontWeight: 600,
                          color: '#0F172A',
                        }}>
                          {idx === 0 ? '🏁 Entry: ' : idx === j.pagesVisited.length - 1 ? '🚪 Exit: ' : '📄 '}
                          {page}
                        </span>
                        {idx < j.pagesVisited.length - 1 && <span style={{ color: '#94A3B8' }}>&rarr;</span>}
                      </React.Fragment>
                    ))}
                  </div>

                  {/* Event Sequence Toggle / Expansion */}
                  <button
                    type="button"
                    onClick={() => setSelectedSessionJourney(selectedSessionJourney?.id === j.id ? null : j)}
                    className="admin-btn admin-btn-secondary admin-btn-sm"
                    style={{ fontSize: '0.75rem' }}
                  >
                    {selectedSessionJourney?.id === j.id ? 'Hide Event Milestones' : `View ${j.eventsSequence?.length ?? 0} Event Milestones`}
                  </button>

                  {selectedSessionJourney?.id === j.id && (
                    <div style={{ marginTop: '0.85rem', padding: '0.85rem', backgroundColor: '#FFFFFF', borderRadius: '8px', border: '1px solid #E2E8F0' }}>
                      <div style={{ fontSize: '0.78rem', fontWeight: 700, color: '#64748B', marginBottom: '0.5rem' }}>CHRONOLOGICAL TELEMETRY TIMELINE</div>
                      {j.eventsSequence?.map((ev: any, evIdx: number) => (
                        <div key={evIdx} style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.78rem', padding: '3px 0' }}>
                          <span style={{ color: '#94A3B8', fontFamily: 'monospace' }}>{new Date(ev.time).toLocaleTimeString()}</span>
                          <span className="admin-badge admin-badge-primary" style={{ fontSize: '0.68rem' }}>{ev.event}</span>
                          <span style={{ color: '#0F172A' }}>{ev.label} on <strong>{ev.page}</strong></span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))}
              {(!data?.journeys || data.journeys.length === 0) && (
                <div style={{ textAlign: 'center', padding: '3rem', color: '#94A3B8' }}>
                  No user journeys recorded in this period yet.
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* =======================================================================
          TAB 6: PAGE-LEVEL ANALYTICS
          ======================================================================= */}
      {activeTab === 'pages' && (
        <div>
          <div className="admin-card">
            <div className="admin-card-header">
              <h3 className="admin-card-title">Page Performance &amp; Engagement Analytics</h3>
              <span style={{ fontSize: '0.75rem', color: '#64748B' }}>Dwell time, scroll depth, and bounce metrics per URL</span>
            </div>
            <div className="admin-table-container">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Page Route</th>
                    <th>Total Views</th>
                    <th>Unique Visitors</th>
                    <th>Avg Dwell Time</th>
                    <th>Avg Scroll Depth</th>
                    <th>Entry Sessions</th>
                    <th>Exit Sessions</th>
                    <th>Bounce Rate</th>
                  </tr>
                </thead>
                <tbody>
                  {data?.pages?.map((p: any) => (
                    <tr key={p.pageUrl}>
                      <td style={{ fontWeight: 600, color: '#01358B', fontSize: '0.82rem' }}>
                        <Link href={p.pageUrl} target="_blank" style={{ color: '#01358B', textDecoration: 'none' }}>
                          {p.pageUrl}
                        </Link>
                      </td>
                      <td style={{ fontWeight: 700 }}>{p.views.toLocaleString()}</td>
                      <td>{p.uniqueVisitors.toLocaleString()}</td>
                      <td>{p.avgDwellSeconds}s</td>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <div style={{ width: 50, height: 6, backgroundColor: '#E2E8F0', borderRadius: 3, overflow: 'hidden' }}>
                            <div style={{ width: `${p.avgScrollDepth}%`, height: '100%', backgroundColor: '#0284C7' }} />
                          </div>
                          <span>{p.avgScrollDepth}%</span>
                        </div>
                      </td>
                      <td>{p.entrySessions}</td>
                      <td>{p.exitSessions}</td>
                      <td>
                        <span className={`admin-badge ${p.bounceRate > 60 ? 'admin-badge-danger' : 'admin-badge-success'}`}>
                          {p.bounceRate}%
                        </span>
                      </td>
                    </tr>
                  ))}
                  {(!data?.pages || data.pages.length === 0) && (
                    <tr>
                      <td colSpan={8} style={{ textAlign: 'center', padding: '2rem', color: '#94A3B8' }}>
                        No page data recorded in this period.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* =======================================================================
          TAB 7: FEATURE USAGE ANALYTICS
          ======================================================================= */}
      {activeTab === 'features' && (
        <div>
          <div className="admin-card">
            <div className="admin-card-header">
              <h3 className="admin-card-title">Website Feature Inventory &amp; Engagement</h3>
              <span style={{ fontSize: '0.75rem', color: '#64748B' }}>Distinguishing active feature engagement from un-instrumented components</span>
            </div>
            <div className="admin-table-container">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Feature Name</th>
                    <th>Category</th>
                    <th>Expected Event</th>
                    <th>Total Clicks / Uses</th>
                    <th>Unique Sessions</th>
                    <th>Conversions</th>
                    <th>Conversion Rate</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {data?.features?.map((f: any) => (
                    <tr key={f.featureKey}>
                      <td style={{ fontWeight: 700, color: '#0F172A' }}>
                        {f.name}
                        <div style={{ fontSize: '0.72rem', color: '#64748B' }}>{f.description}</div>
                      </td>
                      <td><span className="admin-badge admin-badge-primary">{f.category}</span></td>
                      <td style={{ fontFamily: 'monospace', fontSize: '0.75rem' }}>{f.expectedEvent}</td>
                      <td style={{ fontWeight: 700 }}>{f.interactions.toLocaleString()}</td>
                      <td>{f.uniqueSessionsCount.toLocaleString()}</td>
                      <td style={{ color: '#16A34A', fontWeight: 700 }}>{f.conversionsCount}</td>
                      <td>{f.conversionRate}%</td>
                      <td>
                        <span className={`admin-badge ${f.interactions > 0 ? 'admin-badge-success' : 'admin-badge-secondary'}`}>
                          {f.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* =======================================================================
          TAB 8: CLICK & SCROLL HEATMAPS
          ======================================================================= */}
      {activeTab === 'heatmaps' && (
        <div>
          <div className="admin-card" style={{ marginBottom: '1.5rem' }}>
            <div className="admin-card-header">
              <h3 className="admin-card-title">Click &amp; Scroll Heatmap Explorer</h3>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <label style={{ fontSize: '0.8rem', color: '#64748B', fontWeight: 600 }}>Select Page:</label>
                <select
                  value={heatmapPageUrl}
                  onChange={(e) => setHeatmapPageUrl(e.target.value)}
                  className="admin-select"
                  style={{ maxWidth: '280px', padding: '4px 8px' }}
                >
                  <option value="/">Homepage (/)</option>
                  {data?.availablePages?.map((p: any) => (
                    <option key={p.pageUrl} value={p.pageUrl}>
                      {p.pageUrl} ({p.pointsCount} clicks)
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div style={{ padding: '1.25rem' }}>
              <div style={{ display: 'flex', gap: '1.5rem', marginBottom: '1rem', fontSize: '0.82rem' }}>
                <div>Total Recorded Clicks: <strong>{data?.totalPoints ?? 0}</strong></div>
                <div style={{ color: '#DC2626' }}>Dead Clicks Detected: <strong>{data?.deadClicksCount ?? 0}</strong></div>
              </div>

              {/* Responsive Normalized Heatmap Canvas Simulation */}
              <div style={{
                position: 'relative',
                height: '420px',
                backgroundColor: '#F8FAFC',
                border: '2px dashed #CBD5E1',
                borderRadius: '8px',
                overflow: 'hidden',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}>
                <div style={{ position: 'absolute', top: 12, left: 16, fontSize: '0.78rem', color: '#94A3B8', fontWeight: 600 }}>
                  Normalized Coordinate Space ({heatmapPageUrl})
                </div>

                {data?.points?.map((pt: any, i: number) => (
                  <div
                    key={i}
                    title={`${pt.elementTag || 'Element'}: "${pt.elementText || ''}" (${Math.round(pt.xPercent)}%, ${Math.round(pt.yPercent)}%) ${pt.isDeadClick ? '⚠️ Dead Click' : ''}`}
                    style={{
                      position: 'absolute',
                      left: `${pt.xPercent}%`,
                      top: `${pt.yPercent}%`,
                      width: 14,
                      height: 14,
                      borderRadius: '50%',
                      backgroundColor: pt.isDeadClick ? 'rgba(239, 68, 68, 0.75)' : 'rgba(1, 53, 139, 0.65)',
                      boxShadow: pt.isDeadClick ? '0 0 10px rgba(239, 68, 68, 0.8)' : '0 0 8px rgba(1, 53, 139, 0.6)',
                      transform: 'translate(-50%, -50%)',
                      cursor: 'pointer',
                    }}
                  />
                ))}

                {(!data?.points || data.points.length === 0) && (
                  <div style={{ textAlign: 'center', color: '#94A3B8' }}>
                    No click coordinate telemetry on <strong>{heatmapPageUrl}</strong> yet. Browse the site to populate interaction density.
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =======================================================================
          TAB 9: FORM ANALYTICS & ABANDONMENT
          ======================================================================= */}
      {activeTab === 'forms' && (
        <div>
          <div className="admin-card">
            <div className="admin-card-header">
              <h3 className="admin-card-title">Form Lifecycle, Validation &amp; Drop-Off Analytics</h3>
              <span style={{ fontSize: '0.75rem', color: '#64748B' }}>Strictly field metadata only — ZERO passwords or sensitive personal data</span>
            </div>
            <div className="admin-table-container">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Form Slug</th>
                    <th>Started</th>
                    <th>Submitted</th>
                    <th>Abandoned</th>
                    <th>Validation Errors</th>
                    <th>Completion Rate</th>
                    <th>Avg Time</th>
                    <th>Top Drop-Off Field</th>
                  </tr>
                </thead>
                <tbody>
                  {data?.forms?.map((f: any) => (
                    <tr key={f.formSlug}>
                      <td style={{ fontWeight: 700, color: '#01358B' }}>{f.formSlug}</td>
                      <td style={{ fontWeight: 600 }}>{f.starts}</td>
                      <td style={{ color: '#16A34A', fontWeight: 700 }}>{f.submits}</td>
                      <td style={{ color: '#DC2626', fontWeight: 600 }}>{f.abandons}</td>
                      <td style={{ color: '#D97706' }}>{f.validationErrors}</td>
                      <td>
                        <span className={`admin-badge ${f.completionRate >= 50 ? 'admin-badge-success' : 'admin-badge-warning'}`}>
                          {f.completionRate}%
                        </span>
                      </td>
                      <td>{f.avgTimeToCompleteSeconds}s</td>
                      <td style={{ color: '#DC2626', fontWeight: 600 }}>
                        {f.topDropOffFields?.[0]?.field || 'N/A'}
                      </td>
                    </tr>
                  ))}
                  {(!data?.forms || data.forms.length === 0) && (
                    <tr>
                      <td colSpan={8} style={{ textAlign: 'center', padding: '2rem', color: '#94A3B8' }}>
                        No form activity recorded in this period.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* =======================================================================
          TAB 10: SEARCH ANALYTICS
          ======================================================================= */}
      {activeTab === 'search' && (
        <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: '1.25rem' }}>
          <div className="admin-card">
            <div className="admin-card-header">
              <h3 className="admin-card-title">Popular Internal Search Queries</h3>
              <span style={{ fontSize: '0.75rem', color: '#64748B' }}>
                Search Conversion Rate: <strong>{data?.searchConversionRate ?? 0}%</strong>
              </span>
            </div>
            <div className="admin-table-container">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Query</th>
                    <th>Searches</th>
                    <th>Avg Results</th>
                  </tr>
                </thead>
                <tbody>
                  {data?.topQueries?.map((q: any) => (
                    <tr key={q.query}>
                      <td style={{ fontWeight: 600 }}>"{q.query}"</td>
                      <td style={{ fontWeight: 700 }}>{q.searches}</td>
                      <td>{q.avgResults}</td>
                    </tr>
                  ))}
                  {(!data?.topQueries || data.topQueries.length === 0) && (
                    <tr>
                      <td colSpan={3} style={{ textAlign: 'center', padding: '1.5rem', color: '#94A3B8' }}>
                        No searches recorded yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          <div className="admin-card">
            <div className="admin-card-header">
              <h3 className="admin-card-title">Zero-Result Searches (Catalog Gaps)</h3>
            </div>
            <div className="admin-table-container">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Query</th>
                    <th style={{ textAlign: 'right' }}>Misses</th>
                  </tr>
                </thead>
                <tbody>
                  {data?.zeroResultQueries?.map((z: any) => (
                    <tr key={z.query}>
                      <td style={{ color: '#DC2626', fontWeight: 600 }}>"{z.query}"</td>
                      <td style={{ textAlign: 'right', fontWeight: 700 }}>{z.count}</td>
                    </tr>
                  ))}
                  {(!data?.zeroResultQueries || data.zeroResultQueries.length === 0) && (
                    <tr>
                      <td colSpan={2} style={{ textAlign: 'center', padding: '1.5rem', color: '#94A3B8' }}>
                        No zero-result searches detected.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* =======================================================================
          TAB 11: AI SPECIALIST CHATBOT ANALYTICS
          ======================================================================= */}
      {activeTab === 'ai' && (
        <div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem', marginBottom: '1.5rem' }}>
            <div className="admin-card" style={{ padding: '1.25rem' }}>
              <div style={{ fontSize: '0.78rem', fontWeight: 700, color: '#64748B' }}>CHAT SESSIONS OPENED</div>
              <div style={{ fontSize: '1.75rem', fontWeight: 800, color: '#0F172A', marginTop: '0.3rem' }}>
                {data?.metrics?.totalOpens ?? 0}
              </div>
            </div>
            <div className="admin-card" style={{ padding: '1.25rem' }}>
              <div style={{ fontSize: '0.78rem', fontWeight: 700, color: '#64748B' }}>TOTAL MESSAGES</div>
              <div style={{ fontSize: '1.75rem', fontWeight: 800, color: '#0F172A', marginTop: '0.3rem' }}>
                {data?.metrics?.totalMessages ?? 0}
              </div>
            </div>
            <div className="admin-card" style={{ padding: '1.25rem' }}>
              <div style={{ fontSize: '0.78rem', fontWeight: 700, color: '#64748B' }}>LEADS CAPTURED</div>
              <div style={{ fontSize: '1.75rem', fontWeight: 800, color: '#16A34A', marginTop: '0.3rem' }}>
                {data?.metrics?.leadsCaptured ?? 0}
              </div>
              <div style={{ fontSize: '0.72rem', color: '#16A34A' }}>{data?.metrics?.leadConversionRate ?? 0}% of openers</div>
            </div>
            <div className="admin-card" style={{ padding: '1.25rem' }}>
              <div style={{ fontSize: '0.78rem', fontWeight: 700, color: '#64748B' }}>RECOMMENDATION CLICKS</div>
              <div style={{ fontSize: '1.75rem', fontWeight: 800, color: '#01358B', marginTop: '0.3rem' }}>
                {data?.metrics?.recommendationClicks ?? 0}
              </div>
            </div>
          </div>

          <div className="admin-card">
            <div className="admin-card-header">
              <h3 className="admin-card-title">Top AI Product Recommendation Links Clicked</h3>
            </div>
            <div className="admin-table-container">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Recommendation Option</th>
                    <th style={{ textAlign: 'right' }}>Clicks</th>
                  </tr>
                </thead>
                <tbody>
                  {data?.topRecommendations?.map((r: any) => (
                    <tr key={r.label}>
                      <td style={{ fontWeight: 600 }}>{r.label}</td>
                      <td style={{ textAlign: 'right', fontWeight: 700 }}>{r.clicks}</td>
                    </tr>
                  ))}
                  {(!data?.topRecommendations || data.topRecommendations.length === 0) && (
                    <tr>
                      <td colSpan={2} style={{ textAlign: 'center', padding: '1.5rem', color: '#94A3B8' }}>
                        No recommendation clicks recorded yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* =======================================================================
          TAB 12: CONVERSION FUNNELS
          ======================================================================= */}
      {activeTab === 'funnels' && (
        <div>
          <div className="admin-card" style={{ marginBottom: '1.5rem' }}>
            <div className="admin-card-header">
              <h3 className="admin-card-title">5-Stage Turnkey Conversion Funnel</h3>
              <span style={{ fontSize: '0.75rem', color: '#64748B' }}>Calculated strictly from real chronological database telemetry</span>
            </div>
            <div style={{ padding: '1.5rem' }}>
              {data?.funnel?.map((step: any) => (
                <div key={step.step} style={{ marginBottom: '1.25rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.85rem', marginBottom: '6px' }}>
                    <span style={{ fontWeight: 700, color: '#0F172A' }}>
                      Step {step.step}: {step.label}
                    </span>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                      <span><strong>{step.count.toLocaleString()}</strong> sessions</span>
                      <span className="admin-badge admin-badge-primary">{step.conversionRate}%</span>
                    </div>
                  </div>
                  <div style={{ height: 12, width: '100%', backgroundColor: '#F1F5F9', borderRadius: 999, overflow: 'hidden' }}>
                    <div
                      style={{
                        height: '100%',
                        width: `${step.conversionRate}%`,
                        backgroundColor: step.step === 5 ? '#16A34A' : step.step === 1 ? '#01358B' : '#0284C7',
                        transition: 'width 0.4s ease',
                      }}
                    />
                  </div>
                  {step.dropOff > 0 && (
                    <div style={{ fontSize: '0.72rem', color: '#DC2626', marginTop: '3px' }}>
                      ↓ {step.dropOff.toLocaleString()} visitors dropped off before next step
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* =======================================================================
          TAB 13: TECHNICAL ERROR MONITORING
          ======================================================================= */}
      {activeTab === 'errors' && (
        <div>
          <div className="admin-card">
            <div className="admin-card-header">
              <h3 className="admin-card-title">Technical Error Telemetry ({data?.totalErrors ?? 0} Tracked Issues)</h3>
            </div>
            <div className="admin-table-container">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Type</th>
                    <th>Severity</th>
                    <th>Error Message</th>
                    <th>Page URL</th>
                    <th>Occurrences</th>
                    <th>Last Seen</th>
                  </tr>
                </thead>
                <tbody>
                  {data?.errors?.map((err: any) => (
                    <tr key={err.id}>
                      <td><span className="admin-badge admin-badge-primary">{err.type}</span></td>
                      <td>
                        <span className={`admin-badge ${err.severity === 'critical' || err.severity === 'high' ? 'admin-badge-danger' : 'admin-badge-warning'}`}>
                          {err.severity}
                        </span>
                      </td>
                      <td style={{ fontWeight: 600, color: '#0F172A', maxWidth: '300px' }}>
                        {err.message}
                      </td>
                      <td style={{ fontSize: '0.8rem', color: '#64748B' }}>{err.pageUrl}</td>
                      <td style={{ fontWeight: 700 }}>{err.occurrenceCount}</td>
                      <td style={{ fontSize: '0.75rem', color: '#94A3B8' }}>{new Date(err.lastSeenAt).toLocaleString()}</td>
                    </tr>
                  ))}
                  {(!data?.errors || data.errors.length === 0) && (
                    <tr>
                      <td colSpan={6} style={{ textAlign: 'center', padding: '2rem', color: '#16A34A', fontWeight: 600 }}>
                        ✓ Zero client-side or API runtime errors detected in this period.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* =======================================================================
          TAB 14: SETTINGS & COVERAGE MONITOR
          ======================================================================= */}
      {activeTab === 'settings' && (
        <div style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: '1.5rem' }}>
          {/* Tracking Settings Form */}
          <div className="admin-card">
            <div className="admin-card-header">
              <h3 className="admin-card-title">Telemetry Configuration &amp; Controls</h3>
            </div>
            <div style={{ padding: '1.25rem' }}>
              <div className="admin-form-group">
                <label className="admin-label">Telemetry Ingestion Status</label>
                <select
                  value={settingsForm.tracking_enabled}
                  onChange={(e) => setSettingsForm({ ...settingsForm, tracking_enabled: e.target.value })}
                  className="admin-select"
                >
                  <option value="true">Enabled (Collecting Real Events)</option>
                  <option value="false">Disabled (Pause Ingestion)</option>
                </select>
              </div>

              <div className="admin-form-group">
                <label className="admin-label">Session Inactivity Timeout (Minutes)</label>
                <input
                  type="number"
                  value={settingsForm.session_timeout_minutes}
                  onChange={(e) => setSettingsForm({ ...settingsForm, session_timeout_minutes: e.target.value })}
                  className="admin-input"
                />
              </div>

              <div className="admin-form-group">
                <label className="admin-label">Data Retention (Days)</label>
                <input
                  type="number"
                  value={settingsForm.retention_days}
                  onChange={(e) => setSettingsForm({ ...settingsForm, retention_days: e.target.value })}
                  className="admin-input"
                />
              </div>

              <div className="admin-form-group">
                <label className="admin-label">IP Anonymization Protocol</label>
                <select
                  value={settingsForm.anonymize_ip}
                  onChange={(e) => setSettingsForm({ ...settingsForm, anonymize_ip: e.target.value })}
                  className="admin-select"
                >
                  <option value="true">Enabled (SHA-256 Cryptographic Salted Hash - No Plain IP)</option>
                  <option value="false">Disabled</option>
                </select>
              </div>

              <div className="admin-form-group">
                <label className="admin-label">Excluded Routes (Comma Separated)</label>
                <input
                  type="text"
                  value={settingsForm.excluded_paths}
                  onChange={(e) => setSettingsForm({ ...settingsForm, excluded_paths: e.target.value })}
                  className="admin-input"
                />
              </div>

              <button
                type="button"
                onClick={handleSaveSettings}
                disabled={savingSettings}
                className="admin-btn admin-btn-primary"
                style={{ width: '100%', marginTop: '1rem' }}
              >
                {savingSettings ? 'Saving...' : 'Save Telemetry Configuration'}
              </button>
            </div>
          </div>

          {/* Tracking Coverage Monitor */}
          <div className="admin-card">
            <div className="admin-card-header">
              <h3 className="admin-card-title">Tracking Coverage Monitor</h3>
              <div className="admin-badge admin-badge-success">
                {settingsData?.overallCoveragePercent ?? 100}% COVERAGE
              </div>
            </div>
            <div style={{ padding: '1.25rem' }}>
              <p style={{ fontSize: '0.8rem', color: '#64748B', margin: '0 0 1rem 0' }}>
                Automated health audit validating live database event activity against registered interactive website features.
              </p>
              {settingsData?.coverageReport?.map((cov: any) => (
                <div
                  key={cov.featureKey}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '8px 0',
                    borderBottom: '1px solid #F1F5F9',
                    fontSize: '0.82rem',
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 700, color: '#0F172A' }}>{cov.name}</div>
                    <div style={{ fontSize: '0.72rem', color: '#64748B' }}>Event: {cov.expectedEvent}</div>
                  </div>
                  <span className={`admin-badge ${cov.healthScore === 100 ? 'admin-badge-success' : 'admin-badge-primary'}`}>
                    {cov.trackedStatus}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function AdminAnalyticsPage() {
  return (
    <Suspense fallback={<div style={{ padding: '2rem', color: '#64748B' }}>Loading analytics workspace...</div>}>
      <AdminAnalyticsPageInner />
    </Suspense>
  );
}
