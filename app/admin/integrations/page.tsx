'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { adminFetch } from '@/lib/adminApi';

type IntegrationTab = 'overview' | 'gsc' | 'ga4' | 'ads' | 'setup';
type DateRange = '7d' | '28d' | '30d' | '90d';

export default function GoogleIntegrationsPage() {
  const [activeTab, setActiveTab] = useState<IntegrationTab>('overview');
  const [range, setRange] = useState<DateRange>('30d');
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState<string | null>(null);
  const [savingConfig, setSavingConfig] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const [config, setConfig] = useState<any>({});
  const [snapshots, setSnapshots] = useState<any>({ gsc: {}, ga4: {}, ads: {} });
  const [syncLogs, setSyncLogs] = useState<any[]>([]);
  const [gscSites, setGscSites] = useState<any[]>([]);
  const [fetchingSites, setFetchingSites] = useState(false);
  const [manualAuthCode, setManualAuthCode] = useState('');
  const [gscSearchFilter, setGscSearchFilter] = useState('');
  const [inspectUrlInput, setInspectUrlInput] = useState('');
  const [inspectingUrl, setInspectingUrl] = useState(false);
  const [inspectionResult, setInspectionResult] = useState<any>(null);
  const [credTarget, setCredTarget] = useState<'auto' | 'gsc' | 'ga4' | 'ads'>('auto');
  const [uploadingJson, setUploadingJson] = useState(false);
  const [jsonUploadMsg, setJsonUploadMsg] = useState<{ type: 'success' | 'error'; text: string; warnings?: string[] } | null>(null);
  const [testingPlatform, setTestingPlatform] = useState<string | null>(null);
  const [syncIntervalHours, setSyncIntervalHours] = useState('0');

  // Editable Config Form
  const [form, setForm] = useState({
    google_analytics_oauth_client_id: '',
    google_analytics_oauth_client_secret: '',
    google_analytics_oauth_redirect_uri:
      typeof window !== 'undefined'
        ? `${window.location.origin}/api/integrations/google/callback`
        : '',
    gsc_site_url: '',
    gsc_verification_code: '',
    ga4_property_id: '',
    ga4_measurement_id: '',
    gtm_id: '',
    google_ads_developer_token: '',
    google_ads_customer_id: '',
    google_ads_login_customer_id: '',
    google_ads_api_version: 'v26',
    google_ads_conversion_id: '',
  });

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const tab = params.get('tab') as IntegrationTab | null;
      if (tab && ['overview', 'gsc', 'ga4', 'ads', 'setup'].includes(tab)) {
        setActiveTab(tab);
      }
      if (params.get('google_connected') === 'true') {
        setFeedback({
          type: 'success',
          text: 'Google Cloud OAuth connected! Search Console, GA4 & Google Ads scopes authorized.',
        });
      } else if (params.get('oauth_error')) {
        setFeedback({
          type: 'error',
          text: `Google OAuth error: ${params.get('oauth_error')}`,
        });
      }
    }
  }, []);

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      const res = await adminFetch(`/api/integrations/google/?range=${range}`);
      if (res.ok) {
        const json = await res.json();
        setConfig(json.config || {});
        setSnapshots(json.snapshots || { gsc: {}, ga4: {}, ads: {} });
        setSyncLogs(json.syncLogs || []);

        const c = json.config || {};
        setForm((prev) => ({
          ...prev,
          google_analytics_oauth_client_id: c.oauthClientId || '',
          google_analytics_oauth_client_secret: c.oauthClientSecretSet ? '••••••••' : '',
          google_analytics_oauth_redirect_uri:
            c.oauthRedirectUri ||
            (typeof window !== 'undefined'
              ? `${window.location.origin}/api/integrations/google/callback`
              : 'http://localhost:8080/api/integrations/google/callback'),
          gsc_site_url: c.gscSiteUrl || '',
          gsc_verification_code: c.gscVerificationCode || '',
          ga4_property_id: c.ga4PropertyId || '',
          ga4_measurement_id: c.ga4MeasurementId || '',
          gtm_id: c.gtmId || '',
          google_ads_developer_token: c.adsDeveloperTokenSet ? '••••••••' : '',
          google_ads_customer_id: c.adsCustomerId || '',
          google_ads_login_customer_id: c.adsLoginCustomerId || '',
          google_ads_api_version: c.adsApiVersion || 'v26',
          google_ads_conversion_id: c.adsConversionId || '',
        }));
        if (c.syncIntervalHours !== undefined) {
          setSyncIntervalHours(String(c.syncIntervalHours || '0'));
        }
      }
    } catch (err) {
      console.error('Failed to load Google integrations:', err);
    } finally {
      setLoading(false);
    }
  }, [range]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSaveConfig = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setSavingConfig(true);
    setFeedback(null);
    try {
      const res = await adminFetch('/api/integrations/google/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'save_config',
          settings: { ...form, google_sync_interval_hours: syncIntervalHours },
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setFeedback({ type: 'error', text: json.error || 'Failed to save configuration' });
      } else {
        setFeedback({
          type: 'success',
          text: 'Google API credentials & tracking IDs saved to backend.',
        });
        await loadData();
      }
    } catch (err: any) {
      setFeedback({ type: 'error', text: err.message || 'Network error saving config' });
    } finally {
      setSavingConfig(false);
    }
  };

  const handleAuthorizeGoogle = async () => {
    await handleSaveConfig();
    try {
      const redirectUri =
        form.google_analytics_oauth_redirect_uri ||
        (typeof window !== 'undefined'
          ? `${window.location.origin}/api/integrations/google/callback`
          : 'http://localhost:8080/api/integrations/google/callback');
      const res = await adminFetch(
        `/api/integrations/google/oauth?clientId=${encodeURIComponent(
          form.google_analytics_oauth_client_id
        )}&redirectUri=${encodeURIComponent(redirectUri)}`
      );
      const data = await res.json();
      if (!res.ok || !data.authUrl) {
        setFeedback({
          type: 'error',
          text: data.error || 'Enter a valid Google Cloud Client ID first.',
        });
        return;
      }
      window.location.href = data.authUrl;
    } catch (err: any) {
      setFeedback({ type: 'error', text: err.message || 'OAuth request failed' });
    }
  };

  const handleManualCodeExchange = async () => {
    if (!manualAuthCode.trim()) return;
    setFeedback(null);
    try {
      const res = await adminFetch('/api/integrations/google/oauth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          code: manualAuthCode.trim(),
          clientId: form.google_analytics_oauth_client_id,
          clientSecret:
            form.google_analytics_oauth_client_secret === '••••••••'
              ? undefined
              : form.google_analytics_oauth_client_secret,
          redirectUri: form.google_analytics_oauth_redirect_uri,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedback({ type: 'error', text: data.error || 'Failed to exchange code' });
      } else {
        setManualAuthCode('');
        setFeedback({
          type: 'success',
          text: `Google OAuth connected${data.connectedEmail ? ` as ${data.connectedEmail}` : ''}!`,
        });
        loadData();
      }
    } catch (err: any) {
      setFeedback({ type: 'error', text: err.message });
    }
  };

  const handleFetchGscSites = async () => {
    setFetchingSites(true);
    setFeedback(null);
    try {
      const res = await adminFetch('/api/integrations/google/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'list_gsc_sites' }),
      });
      const json = await res.json();
      if (!res.ok) {
        setFeedback({ type: 'error', text: json.error || 'Failed to fetch GSC properties' });
      } else {
        setGscSites(json.sites || []);
        if ((json.sites || []).length === 0) {
          setFeedback({ type: 'error', text: 'No verified Search Console sites found for this Google account.' });
        }
      }
    } catch (err: any) {
      setFeedback({ type: 'error', text: err.message });
    } finally {
      setFetchingSites(false);
    }
  };

  const handleSync = async (platform: 'all' | 'gsc' | 'ga4' | 'ads') => {
    setSyncing(platform);
    setFeedback(null);
    try {
      const res = await adminFetch('/api/integrations/google/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'sync', platform, range }),
      });
      const json = await res.json();
      if (!res.ok) {
        setFeedback({ type: 'error', text: json.error || 'Sync failed' });
      } else {
        const errs = Object.entries(json.errors || {})
          .map(([k, v]) => `${k.toUpperCase()}: ${v}`)
          .join(' | ');
        setFeedback({
          type: errs ? (json.status === 'error' ? 'error' : 'success') : 'success',
          text: errs
            ? `Synced ${json.totalRecords || 0} records with notices — ${errs}`
            : `Live Google data synced (${json.totalRecords || 0} records saved for ${range}).`,
        });
        await loadData();
      }
    } catch (err: any) {
      setFeedback({ type: 'error', text: err.message || 'Sync error' });
    } finally {
      setSyncing(null);
    }
  };

  const handleJsonUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploadingJson(true);
    setJsonUploadMsg(null);
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('targetIntegration', credTarget);
      const res = await adminFetch('/api/integrations/google/credentials/', {
        method: 'POST',
        body: fd,
      });
      const json = await res.json();
      if (!res.ok) {
        setJsonUploadMsg({ type: 'error', text: json.error || 'Credential validation failed.' });
      } else {
        setJsonUploadMsg({ type: 'success', text: json.message, warnings: json.warnings });
        await loadData();
      }
    } catch (err: any) {
      setJsonUploadMsg({ type: 'error', text: err.message || 'Upload failed' });
    } finally {
      setUploadingJson(false);
    }
  };

  const handleTestConnection = async (platform: 'gsc' | 'ga4' | 'ads') => {
    setTestingPlatform(platform);
    setFeedback(null);
    try {
      const res = await adminFetch('/api/integrations/google/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'test_connection', platform }),
      });
      const json = await res.json();
      setFeedback({
        type: res.ok && json.success ? 'success' : 'error',
        text: json.message || json.error || `${platform.toUpperCase()} connection test failed`,
      });
    } finally {
      setTestingPlatform(null);
    }
  };

  const handleDisconnectAuth = async (target: 'oauth' | 'service_account' | 'all') => {
    if (!confirm(`Disconnect stored ${target === 'service_account' ? 'Service Account credentials' : target === 'oauth' ? 'OAuth tokens' : 'all Google credentials'}?`)) return;
    const res = await adminFetch('/api/integrations/google/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'disconnect_platform', target }),
    });
    if (res.ok) {
      setFeedback({ type: 'success', text: `Disconnected (${target}).` });
      loadData();
    }
  };

  const handleInspectUrl = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inspectUrlInput.trim()) return;
    setInspectingUrl(true);
    setInspectionResult(null);
    try {
      const res = await adminFetch('/api/integrations/google/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'inspect_url', inspectionUrl: inspectUrlInput.trim() }),
      });
      const json = await res.json();
      if (!res.ok) {
        setFeedback({ type: 'error', text: json.error || 'URL inspection failed' });
      } else {
        setInspectionResult(json.inspection);
      }
    } finally {
      setInspectingUrl(false);
    }
  };

  const handleExportReportCsv = (name: string, rows: any[]) => {
    if (!rows || rows.length === 0) return;
    const keys = Object.keys(rows[0]);
    const csv = [
      keys.join(','),
      ...rows.map((r) => keys.map((k) => `"${String(r[k] ?? '').replace(/"/g, '""')}"`).join(',')),
    ].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `neptune-${name}-${range}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleClearSnapshots = async () => {
    if (!confirm('Clear all persisted Google API snapshots & sync logs from backend?')) return;
    const res = await adminFetch('/api/integrations/google/?target=snapshots', {
      method: 'DELETE',
    });
    if (res.ok) {
      setFeedback({ type: 'success', text: 'All stored Google API snapshots cleared.' });
      loadData();
    }
  };

  const gscOverview = snapshots?.gsc?.overview?.data;
  const gscQueries = snapshots?.gsc?.queries?.data || [];
  const gscPages = snapshots?.gsc?.pages?.data || [];
  const gscDevices = snapshots?.gsc?.devices?.data || [];
  const gscCountries = snapshots?.gsc?.countries?.data || [];
  const gscSitemaps = snapshots?.gsc?.sitemaps?.data || [];

  const ga4Overview = snapshots?.ga4?.overview?.data;
  const ga4Pages = snapshots?.ga4?.pages?.data || [];
  const ga4Channels = snapshots?.ga4?.channels?.data || [];
  const ga4Countries = snapshots?.ga4?.countries?.data || [];
  const ga4Devices = snapshots?.ga4?.devices?.data || [];
  const ga4Events = snapshots?.ga4?.events?.data || [];
  const ga4Realtime = snapshots?.ga4?.realtime?.data;

  const adsOverview = snapshots?.ads?.overview?.data;
  const adsCampaigns = snapshots?.ads?.campaigns?.data || [];
  const adsAdGroups = snapshots?.ads?.ad_groups?.data || [];
  const adsKeywords = snapshots?.ads?.keywords?.data || [];

  return (
    <div style={{ paddingBottom: '3rem' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem', marginBottom: '1.25rem' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', flexWrap: 'wrap' }}>
            <h2 style={{ fontSize: '1.3rem', fontWeight: 700, color: '#0F172A', margin: 0 }}>
              Google Analytics
            </h2>
            <span className={`admin-badge ${config.hasRefreshToken ? 'admin-badge-success' : 'admin-badge-warning'}`}>
              {config.hasRefreshToken
                ? `Connected${config.connectedEmail ? `: ${config.connectedEmail}` : ''}`
                : 'OAuth Not Connected'}
            </span>
          </div>
          <p style={{ fontSize: '0.82rem', color: '#64748B', margin: '3px 0 0 0' }}>
            Live API telemetry from Search Console, Google Analytics 4, and Google Ads synced &amp; stored in backend
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', backgroundColor: '#FFFFFF', border: '1px solid #E2E8F0', borderRadius: '8px', padding: '3px' }}>
            {(['7d', '28d', '30d', '90d'] as DateRange[]).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRange(r)}
                style={{
                  padding: '5px 11px',
                  fontSize: '0.78rem',
                  fontWeight: range === r ? 700 : 500,
                  backgroundColor: range === r ? '#01358B' : 'transparent',
                  color: range === r ? '#FFFFFF' : '#64748B',
                  border: 'none',
                  borderRadius: '6px',
                  cursor: 'pointer',
                }}
              >
                {r}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => handleSync('all')}
            disabled={syncing !== null}
            className="admin-btn admin-btn-primary admin-btn-sm"
          >
            {syncing === 'all' ? 'Syncing Google APIs...' : '↻ Sync All Live Data'}
          </button>

          <Link href="/admin/analytics" className="admin-btn admin-btn-secondary admin-btn-sm">
            First-Party Analytics
          </Link>
        </div>
      </div>

      {feedback && (
        <div
          style={{
            padding: '0.8rem 1rem',
            borderRadius: 8,
            marginBottom: '1.25rem',
            fontSize: '0.84rem',
            fontWeight: 600,
            backgroundColor: feedback.type === 'success' ? '#DCFCE7' : '#FEF2F2',
            border: `1px solid ${feedback.type === 'success' ? '#86EFAC' : '#FCA5A5'}`,
            color: feedback.type === 'success' ? '#15803D' : '#B91C1C',
          }}
        >
          {feedback.text}
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="admin-tabs" style={{ marginBottom: '1.5rem' }}>
        <button onClick={() => setActiveTab('overview')} className={`admin-tab ${activeTab === 'overview' ? 'is-active' : ''}`}>
          Unified Performance
        </button>
        <button onClick={() => setActiveTab('gsc')} className={`admin-tab ${activeTab === 'gsc' ? 'is-active' : ''}`}>
          Search Console (GSC)
        </button>
        <button onClick={() => setActiveTab('ga4')} className={`admin-tab ${activeTab === 'ga4' ? 'is-active' : ''}`}>
          Google Analytics 4
        </button>
        <button onClick={() => setActiveTab('ads')} className={`admin-tab ${activeTab === 'ads' ? 'is-active' : ''}`}>
          Google Ads
        </button>
        <button onClick={() => setActiveTab('setup')} className={`admin-tab ${activeTab === 'setup' ? 'is-active' : ''}`}>
          API Setup &amp; OAuth
        </button>
      </div>

      {loading ? (
        <div className="admin-card" style={{ textAlign: 'center', padding: '3rem', color: '#64748B' }}>
          Loading Google integration telemetry...
        </div>
      ) : (
        <>
          {/* ===============================================================
              TAB 1: UNIFIED OVERVIEW
              =============================================================== */}
          {activeTab === 'overview' && (
            <div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '1.25rem', marginBottom: '1.5rem' }}>
                {/* GSC Card */}
                <div className="admin-card">
                  <div className="admin-card-header">
                    <div>
                      <h3 className="admin-card-title">Search Console ({range})</h3>
                      <div style={{ fontSize: '0.72rem', color: '#64748B' }}>
                        {config.gscSiteUrl || 'No site property selected'} ·{' '}
                        {config.hasRefreshToken ? 'OAuth 2.0' : config.serviceAccountConfigured ? 'Service Account' : 'Unauthenticated'}
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: '0.35rem' }}>
                      <button onClick={() => handleTestConnection('gsc')} disabled={testingPlatform !== null} className="admin-btn admin-btn-secondary admin-btn-sm">
                        {testingPlatform === 'gsc' ? '...' : 'Test'}
                      </button>
                      <button onClick={() => handleSync('gsc')} disabled={syncing !== null} className="admin-btn admin-btn-secondary admin-btn-sm">
                        {syncing === 'gsc' ? 'Syncing...' : 'Sync'}
                      </button>
                    </div>
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                    <div>
                      <div style={{ fontSize: '0.72rem', color: '#64748B', fontWeight: 700 }}>ORGANIC CLICKS</div>
                      <div style={{ fontSize: '1.5rem', fontWeight: 800, color: '#01358B' }}>{gscOverview?.totalClicks ?? 0}</div>
                    </div>
                    <div>
                      <div style={{ fontSize: '0.72rem', color: '#64748B', fontWeight: 700 }}>IMPRESSIONS</div>
                      <div style={{ fontSize: '1.5rem', fontWeight: 800 }}>{gscOverview?.totalImpressions ?? 0}</div>
                    </div>
                    <div>
                      <div style={{ fontSize: '0.72rem', color: '#64748B', fontWeight: 700 }}>AVG CTR</div>
                      <div style={{ fontSize: '1.15rem', fontWeight: 700 }}>{gscOverview?.avgCtr ?? 0}%</div>
                    </div>
                    <div>
                      <div style={{ fontSize: '0.72rem', color: '#64748B', fontWeight: 700 }}>AVG POSITION</div>
                      <div style={{ fontSize: '1.15rem', fontWeight: 700 }}>{gscOverview?.avgPosition ?? 0}</div>
                    </div>
                  </div>
                </div>

                {/* GA4 Card */}
                <div className="admin-card">
                  <div className="admin-card-header">
                    <div>
                      <h3 className="admin-card-title">Google Analytics 4 ({range})</h3>
                      <div style={{ fontSize: '0.72rem', color: '#64748B' }}>
                        Property: {config.ga4PropertyId || 'Not set'} ·{' '}
                        {config.hasRefreshToken ? 'OAuth 2.0' : config.serviceAccountConfigured ? 'Service Account' : 'Unauthenticated'}
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: '0.35rem' }}>
                      <button onClick={() => handleTestConnection('ga4')} disabled={testingPlatform !== null} className="admin-btn admin-btn-secondary admin-btn-sm">
                        {testingPlatform === 'ga4' ? '...' : 'Test'}
                      </button>
                      <button onClick={() => handleSync('ga4')} disabled={syncing !== null} className="admin-btn admin-btn-secondary admin-btn-sm">
                        {syncing === 'ga4' ? 'Syncing...' : 'Sync'}
                      </button>
                    </div>
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                    <div>
                      <div style={{ fontSize: '0.72rem', color: '#64748B', fontWeight: 700 }}>ACTIVE USERS</div>
                      <div style={{ fontSize: '1.5rem', fontWeight: 800, color: '#16A34A' }}>{ga4Overview?.activeUsers ?? 0}</div>
                    </div>
                    <div>
                      <div style={{ fontSize: '0.72rem', color: '#64748B', fontWeight: 700 }}>SESSIONS</div>
                      <div style={{ fontSize: '1.5rem', fontWeight: 800 }}>{ga4Overview?.sessions ?? 0}</div>
                    </div>
                    <div>
                      <div style={{ fontSize: '0.72rem', color: '#64748B', fontWeight: 700 }}>PAGEVIEWS</div>
                      <div style={{ fontSize: '1.15rem', fontWeight: 700 }}>{ga4Overview?.pageViews ?? 0}</div>
                    </div>
                    <div>
                      <div style={{ fontSize: '0.72rem', color: '#64748B', fontWeight: 700 }}>REALTIME ACTIVE</div>
                      <div style={{ fontSize: '1.15rem', fontWeight: 700, color: '#16A34A' }}>{ga4Realtime?.totalActiveUsers ?? ga4Overview?.realtimeActiveUsers ?? 0}</div>
                    </div>
                  </div>
                </div>

                {/* Google Ads Card */}
                <div className="admin-card">
                  <div className="admin-card-header">
                    <div>
                      <h3 className="admin-card-title">Google Ads ({range})</h3>
                      <div style={{ fontSize: '0.72rem', color: '#64748B' }}>
                        Customer: {config.adsCustomerId || 'Not set'} ·{' '}
                        {config.hasRefreshToken && config.adsDeveloperTokenSet ? 'OAuth + Dev Token' : 'OAuth + Dev Token Required'}
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: '0.35rem' }}>
                      <button onClick={() => handleTestConnection('ads')} disabled={testingPlatform !== null} className="admin-btn admin-btn-secondary admin-btn-sm">
                        {testingPlatform === 'ads' ? '...' : 'Test'}
                      </button>
                      <button onClick={() => handleSync('ads')} disabled={syncing !== null} className="admin-btn admin-btn-secondary admin-btn-sm">
                        {syncing === 'ads' ? 'Syncing...' : 'Sync'}
                      </button>
                    </div>
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                    <div>
                      <div style={{ fontSize: '0.72rem', color: '#64748B', fontWeight: 700 }}>AD SPEND</div>
                      <div style={{ fontSize: '1.5rem', fontWeight: 800, color: '#D32628' }}>{adsOverview?.cost ?? 0}</div>
                    </div>
                    <div>
                      <div style={{ fontSize: '0.72rem', color: '#64748B', fontWeight: 700 }}>AD CLICKS</div>
                      <div style={{ fontSize: '1.5rem', fontWeight: 800 }}>{adsOverview?.clicks ?? 0}</div>
                    </div>
                    <div>
                      <div style={{ fontSize: '0.72rem', color: '#64748B', fontWeight: 700 }}>CONVERSIONS</div>
                      <div style={{ fontSize: '1.15rem', fontWeight: 700, color: '#16A34A' }}>{adsOverview?.conversions ?? 0}</div>
                    </div>
                    <div>
                      <div style={{ fontSize: '0.72rem', color: '#64748B', fontWeight: 700 }}>ROAS</div>
                      <div style={{ fontSize: '1.15rem', fontWeight: 700 }}>{adsOverview?.roas ?? 0}x</div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Recent API Sync Logs */}
              <div className="admin-card">
                <div className="admin-card-header">
                  <h3 className="admin-card-title">API Sync History</h3>
                  <button onClick={() => setActiveTab('setup')} className="admin-btn admin-btn-secondary admin-btn-sm">
                    Configure API Keys
                  </button>
                </div>
                <div className="admin-table-container">
                  <table className="admin-table">
                    <thead>
                      <tr>
                        <th>Timestamp</th>
                        <th>Platform</th>
                        <th>Range</th>
                        <th>Status</th>
                        <th>Records Stored</th>
                        <th>Details / Errors</th>
                      </tr>
                    </thead>
                    <tbody>
                      {syncLogs.length === 0 ? (
                        <tr>
                          <td colSpan={6} style={{ textAlign: 'center', color: '#94A3B8', padding: '1.75rem' }}>
                            No Google API sync has been run yet. Configure your credentials in &quot;API Setup &amp; OAuth&quot; and click &quot;Sync All Live Data&quot;.
                          </td>
                        </tr>
                      ) : (
                        syncLogs.map((log) => (
                          <tr key={log.id}>
                            <td style={{ fontSize: '0.76rem', color: '#64748B' }}>{new Date(log.startedAt).toLocaleString()}</td>
                            <td style={{ fontWeight: 700, textTransform: 'uppercase' }}>{log.platform}</td>
                            <td>{log.dateRange}</td>
                            <td>
                              <span className={`admin-badge ${log.status === 'success' ? 'admin-badge-success' : log.status === 'partial' ? 'admin-badge-warning' : 'admin-badge-danger'}`}>
                                {log.status}
                              </span>
                            </td>
                            <td>{log.recordsFetched}</td>
                            <td style={{ fontSize: '0.75rem', color: '#475569', maxWidth: 340, wordBreak: 'break-word' }}>
                              {log.errorMessage || 'Completed cleanly'}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* ===============================================================
              TAB 2: SEARCH CONSOLE (GSC)
              =============================================================== */}
          {activeTab === 'gsc' && (
            <div>
              {/* Filter & URL Inspection Strip */}
              <div className="admin-card" style={{ padding: '1rem 1.25rem', marginBottom: '1.25rem' }}>
                <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between' }}>
                  <input
                    type="text"
                    className="admin-input"
                    placeholder="Filter GSC queries or landing pages..."
                    value={gscSearchFilter}
                    onChange={(e) => setGscSearchFilter(e.target.value)}
                    style={{ maxWidth: 280 }}
                  />
                  <form onSubmit={handleInspectUrl} style={{ display: 'flex', gap: '0.5rem', flex: 1, minWidth: 280, maxWidth: 540 }}>
                    <input
                      type="url"
                      className="admin-input"
                      placeholder="Inspect full URL (e.g. https://www.neptuneautomatic.com/...)"
                      value={inspectUrlInput}
                      onChange={(e) => setInspectUrlInput(e.target.value)}
                    />
                    <button type="submit" disabled={inspectingUrl} className="admin-btn admin-btn-primary admin-btn-sm" style={{ whiteSpace: 'nowrap' }}>
                      {inspectingUrl ? 'Inspecting...' : 'Inspect URL Index'}
                    </button>
                  </form>
                  <button type="button" onClick={() => handleExportReportCsv('gsc-queries', gscQueries)} className="admin-btn admin-btn-secondary admin-btn-sm">
                    Export Queries CSV
                  </button>
                </div>
                {inspectionResult && (
                  <div style={{ marginTop: '0.85rem', padding: '0.75rem', backgroundColor: '#F8FAFC', borderRadius: 8, border: '1px solid #E2E8F0', fontSize: '0.8rem' }}>
                    <strong>Verdict:</strong> {inspectionResult.indexStatusResult?.verdict || 'N/A'} ·{' '}
                    <strong>Coverage:</strong> {inspectionResult.indexStatusResult?.coverageState || 'Unknown'} ·{' '}
                    <strong>Last Crawl:</strong> {inspectionResult.indexStatusResult?.lastCrawlTime || 'N/A'}
                  </div>
                )}
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem', marginBottom: '1.5rem' }}>
                <div className="admin-card">
                  <div className="admin-card-header">
                    <h3 className="admin-card-title">Top Search Queries</h3>
                    <button onClick={() => handleSync('gsc')} disabled={syncing !== null} className="admin-btn admin-btn-secondary admin-btn-sm">
                      {syncing === 'gsc' ? 'Syncing...' : 'Sync GSC'}
                    </button>
                  </div>
                  <div className="admin-table-container">
                    <table className="admin-table">
                      <thead><tr><th>Query</th><th>Clicks</th><th>Impr.</th><th>CTR</th><th>Pos</th></tr></thead>
                      <tbody>
                        {gscQueries.filter((q: any) => !gscSearchFilter || String(q.query).toLowerCase().includes(gscSearchFilter.toLowerCase())).length === 0 ? (
                          <tr><td colSpan={5} style={{ textAlign: 'center', color: '#94A3B8', padding: '1.5rem' }}>No live GSC query data synced yet.</td></tr>
                        ) : gscQueries.filter((q: any) => !gscSearchFilter || String(q.query).toLowerCase().includes(gscSearchFilter.toLowerCase())).slice(0, 25).map((q: any, i: number) => (
                          <tr key={i}>
                            <td style={{ fontWeight: 600 }}>{q.query}</td>
                            <td>{q.clicks}</td>
                            <td>{q.impressions}</td>
                            <td>{q.ctr}%</td>
                            <td>{q.position}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                <div className="admin-card">
                  <div className="admin-card-header">
                    <h3 className="admin-card-title">Top Organic Landing Pages</h3>
                  </div>
                  <div className="admin-table-container">
                    <table className="admin-table">
                      <thead><tr><th>URL</th><th>Clicks</th><th>Impr.</th><th>Pos</th></tr></thead>
                      <tbody>
                        {gscPages.length === 0 ? (
                          <tr><td colSpan={4} style={{ textAlign: 'center', color: '#94A3B8', padding: '1.5rem' }}>No live GSC page data synced yet.</td></tr>
                        ) : gscPages.slice(0, 25).map((p: any, i: number) => (
                          <tr key={i}>
                            <td style={{ fontSize: '0.78rem', wordBreak: 'break-all' }}>{p.page}</td>
                            <td>{p.clicks}</td>
                            <td>{p.impressions}</td>
                            <td>{p.position}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '1.25rem' }}>
                <div className="admin-card">
                  <div className="admin-card-header"><h3 className="admin-card-title">Devices</h3></div>
                  <table className="admin-table">
                    <thead><tr><th>Device</th><th>Clicks</th><th>CTR</th></tr></thead>
                    <tbody>
                      {gscDevices.length === 0 ? (
                        <tr><td colSpan={3} style={{ textAlign: 'center', color: '#94A3B8' }}>No data</td></tr>
                      ) : gscDevices.map((d: any, i: number) => (
                        <tr key={i}><td>{d.device}</td><td>{d.clicks}</td><td>{d.ctr}%</td></tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="admin-card">
                  <div className="admin-card-header"><h3 className="admin-card-title">Top Countries</h3></div>
                  <table className="admin-table">
                    <thead><tr><th>Country</th><th>Clicks</th><th>Impr.</th></tr></thead>
                    <tbody>
                      {gscCountries.length === 0 ? (
                        <tr><td colSpan={3} style={{ textAlign: 'center', color: '#94A3B8' }}>No data</td></tr>
                      ) : gscCountries.slice(0, 10).map((c: any, i: number) => (
                        <tr key={i}><td>{c.country?.toUpperCase()}</td><td>{c.clicks}</td><td>{c.impressions}</td></tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="admin-card">
                  <div className="admin-card-header"><h3 className="admin-card-title">Submitted Sitemaps</h3></div>
                  <table className="admin-table">
                    <thead><tr><th>Sitemap</th><th>Errors</th></tr></thead>
                    <tbody>
                      {gscSitemaps.length === 0 ? (
                        <tr><td colSpan={2} style={{ textAlign: 'center', color: '#94A3B8' }}>No sitemaps synced</td></tr>
                      ) : gscSitemaps.map((s: any, i: number) => (
                        <tr key={i}><td style={{ fontSize: '0.75rem', wordBreak: 'break-all' }}>{s.path}</td><td>{s.errors}</td></tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* ===============================================================
              TAB 3: GOOGLE ANALYTICS 4 (GA4)
              =============================================================== */}
          {activeTab === 'ga4' && (
            <div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '1rem', marginBottom: '1.5rem' }}>
                <div className="admin-card"><div style={{ fontSize: '0.72rem', color: '#64748B', fontWeight: 700 }}>ACTIVE USERS</div><div style={{ fontSize: '1.6rem', fontWeight: 800 }}>{ga4Overview?.activeUsers ?? 0}</div></div>
                <div className="admin-card"><div style={{ fontSize: '0.72rem', color: '#64748B', fontWeight: 700 }}>NEW USERS</div><div style={{ fontSize: '1.6rem', fontWeight: 800 }}>{ga4Overview?.newUsers ?? 0}</div></div>
                <div className="admin-card"><div style={{ fontSize: '0.72rem', color: '#64748B', fontWeight: 700 }}>ENGAGEMENT RATE</div><div style={{ fontSize: '1.6rem', fontWeight: 800, color: '#16A34A' }}>{ga4Overview?.engagementRate ?? 0}%</div></div>
                <div className="admin-card"><div style={{ fontSize: '0.72rem', color: '#64748B', fontWeight: 700 }}>BOUNCE RATE</div><div style={{ fontSize: '1.6rem', fontWeight: 800 }}>{ga4Overview?.bounceRate ?? 0}%</div></div>
                <div className="admin-card"><div style={{ fontSize: '0.72rem', color: '#64748B', fontWeight: 700 }}>CONVERSIONS</div><div style={{ fontSize: '1.6rem', fontWeight: 800, color: '#01358B' }}>{ga4Overview?.conversions ?? 0}</div></div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem', marginBottom: '1.5rem' }}>
                <div className="admin-card">
                  <div className="admin-card-header">
                    <h3 className="admin-card-title">Acquisition Channels (Source / Medium)</h3>
                    <button onClick={() => handleSync('ga4')} disabled={syncing !== null} className="admin-btn admin-btn-secondary admin-btn-sm">
                      {syncing === 'ga4' ? 'Syncing...' : 'Sync GA4'}
                    </button>
                  </div>
                  <div className="admin-table-container">
                    <table className="admin-table">
                      <thead><tr><th>Channel</th><th>Source / Medium</th><th>Sessions</th><th>Conv.</th></tr></thead>
                      <tbody>
                        {ga4Channels.length === 0 ? (
                          <tr><td colSpan={4} style={{ textAlign: 'center', color: '#94A3B8', padding: '1.5rem' }}>No GA4 channel data synced yet.</td></tr>
                        ) : ga4Channels.map((ch: any, i: number) => (
                          <tr key={i}>
                            <td style={{ fontWeight: 600 }}>{ch.channelGroup}</td>
                            <td style={{ fontSize: '0.78rem' }}>{ch.sourceMedium}</td>
                            <td>{ch.sessions}</td>
                            <td>{ch.conversions}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                <div className="admin-card">
                  <div className="admin-card-header"><h3 className="admin-card-title">Top Pages (GA4)</h3></div>
                  <div className="admin-table-container">
                    <table className="admin-table">
                      <thead><tr><th>Path</th><th>Views</th><th>Users</th><th>Avg Time</th></tr></thead>
                      <tbody>
                        {ga4Pages.length === 0 ? (
                          <tr><td colSpan={4} style={{ textAlign: 'center', color: '#94A3B8', padding: '1.5rem' }}>No GA4 page telemetry synced yet.</td></tr>
                        ) : ga4Pages.slice(0, 20).map((p: any, i: number) => (
                          <tr key={i}>
                            <td style={{ fontSize: '0.78rem' }}>{p.pagePath}</td>
                            <td>{p.pageViews}</td>
                            <td>{p.activeUsers}</td>
                            <td>{p.avgSessionDuration}s</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '1.25rem' }}>
                <div className="admin-card">
                  <div className="admin-card-header"><h3 className="admin-card-title">Top Events</h3></div>
                  <table className="admin-table">
                    <thead><tr><th>Event</th><th>Count</th><th>Conv.</th></tr></thead>
                    <tbody>
                      {ga4Events.length === 0 ? (
                        <tr><td colSpan={3} style={{ textAlign: 'center', color: '#94A3B8' }}>No events</td></tr>
                      ) : ga4Events.slice(0, 12).map((ev: any, i: number) => (
                        <tr key={i}><td style={{ fontWeight: 600 }}>{ev.eventName}</td><td>{ev.eventCount}</td><td>{ev.conversions}</td></tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className="admin-card">
                  <div className="admin-card-header"><h3 className="admin-card-title">Cities &amp; Countries</h3></div>
                  <table className="admin-table">
                    <thead><tr><th>Location</th><th>Users</th></tr></thead>
                    <tbody>
                      {ga4Countries.length === 0 ? (
                        <tr><td colSpan={2} style={{ textAlign: 'center', color: '#94A3B8' }}>No geo data</td></tr>
                      ) : ga4Countries.slice(0, 12).map((g: any, i: number) => (
                        <tr key={i}><td>{g.city}, {g.country}</td><td>{g.activeUsers}</td></tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div className="admin-card">
                  <div className="admin-card-header"><h3 className="admin-card-title">Devices &amp; Browsers</h3></div>
                  <table className="admin-table">
                    <thead><tr><th>Device / Browser</th><th>Sessions</th></tr></thead>
                    <tbody>
                      {ga4Devices.length === 0 ? (
                        <tr><td colSpan={2} style={{ textAlign: 'center', color: '#94A3B8' }}>No device data</td></tr>
                      ) : ga4Devices.slice(0, 12).map((d: any, i: number) => (
                        <tr key={i}><td>{d.device} ({d.browser})</td><td>{d.sessions}</td></tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* ===============================================================
              TAB 4: GOOGLE ADS
              =============================================================== */}
          {activeTab === 'ads' && (
            <div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '1rem', marginBottom: '1.5rem' }}>
                <div className="admin-card"><div style={{ fontSize: '0.72rem', color: '#64748B', fontWeight: 700 }}>IMPRESSIONS</div><div style={{ fontSize: '1.6rem', fontWeight: 800 }}>{adsOverview?.impressions ?? 0}</div></div>
                <div className="admin-card"><div style={{ fontSize: '0.72rem', color: '#64748B', fontWeight: 700 }}>CLICKS</div><div style={{ fontSize: '1.6rem', fontWeight: 800 }}>{adsOverview?.clicks ?? 0}</div></div>
                <div className="admin-card"><div style={{ fontSize: '0.72rem', color: '#64748B', fontWeight: 700 }}>AVG CPC</div><div style={{ fontSize: '1.6rem', fontWeight: 800 }}>{adsOverview?.avgCpc ?? 0}</div></div>
                <div className="admin-card"><div style={{ fontSize: '0.72rem', color: '#64748B', fontWeight: 700 }}>SPEND</div><div style={{ fontSize: '1.6rem', fontWeight: 800, color: '#D32628' }}>{adsOverview?.cost ?? 0}</div></div>
                <div className="admin-card"><div style={{ fontSize: '0.72rem', color: '#64748B', fontWeight: 700 }}>CONVERSIONS</div><div style={{ fontSize: '1.6rem', fontWeight: 800, color: '#16A34A' }}>{adsOverview?.conversions ?? 0}</div></div>
                <div className="admin-card"><div style={{ fontSize: '0.72rem', color: '#64748B', fontWeight: 700 }}>COST / CONV.</div><div style={{ fontSize: '1.6rem', fontWeight: 800 }}>{adsOverview?.costPerConversion ?? 0}</div></div>
              </div>

              <div className="admin-card" style={{ marginBottom: '1.5rem' }}>
                <div className="admin-card-header">
                  <h3 className="admin-card-title">Google Ads Campaigns</h3>
                  <div style={{ display: 'flex', gap: '0.4rem' }}>
                    <button type="button" onClick={() => handleExportReportCsv('google-ads-campaigns', adsCampaigns)} className="admin-btn admin-btn-secondary admin-btn-sm">
                      Export CSV
                    </button>
                    <button onClick={() => handleSync('ads')} disabled={syncing !== null} className="admin-btn admin-btn-secondary admin-btn-sm">
                      {syncing === 'ads' ? 'Syncing...' : 'Sync Google Ads'}
                    </button>
                  </div>
                </div>
                <div className="admin-table-container">
                  <table className="admin-table">
                    <thead><tr><th>Campaign</th><th>Channel</th><th>Status</th><th>Impr.</th><th>Clicks</th><th>CTR</th><th>Spend</th><th>Conv.</th></tr></thead>
                    <tbody>
                      {adsCampaigns.length === 0 ? (
                        <tr><td colSpan={8} style={{ textAlign: 'center', color: '#94A3B8', padding: '1.75rem' }}>No Google Ads campaigns synced yet.</td></tr>
                      ) : adsCampaigns.map((c: any) => (
                        <tr key={c.id || c.name}>
                          <td style={{ fontWeight: 700 }}>{c.name}</td>
                          <td>{c.channelType}</td>
                          <td><span className={`admin-badge ${c.status === 'ENABLED' ? 'admin-badge-success' : 'admin-badge-secondary'}`}>{c.status}</span></td>
                          <td>{c.impressions}</td>
                          <td>{c.clicks}</td>
                          <td>{c.ctr}%</td>
                          <td>{c.cost}</td>
                          <td>{c.conversions}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
                <div className="admin-card">
                  <div className="admin-card-header"><h3 className="admin-card-title">Ad Groups</h3></div>
                  <div className="admin-table-container">
                    <table className="admin-table">
                      <thead><tr><th>Ad Group</th><th>Campaign</th><th>Clicks</th><th>Spend</th></tr></thead>
                      <tbody>
                        {adsAdGroups.length === 0 ? (
                          <tr><td colSpan={4} style={{ textAlign: 'center', color: '#94A3B8' }}>No ad group data</td></tr>
                        ) : adsAdGroups.slice(0, 20).map((g: any, i: number) => (
                          <tr key={i}><td style={{ fontWeight: 600 }}>{g.name}</td><td style={{ fontSize: '0.78rem' }}>{g.campaignName}</td><td>{g.clicks}</td><td>{g.cost}</td></tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                <div className="admin-card">
                  <div className="admin-card-header"><h3 className="admin-card-title">Top Search Keywords</h3></div>
                  <div className="admin-table-container">
                    <table className="admin-table">
                      <thead><tr><th>Keyword</th><th>Match</th><th>Clicks</th><th>Conv.</th></tr></thead>
                      <tbody>
                        {adsKeywords.length === 0 ? (
                          <tr><td colSpan={4} style={{ textAlign: 'center', color: '#94A3B8' }}>No keyword data</td></tr>
                        ) : adsKeywords.slice(0, 20).map((k: any, i: number) => (
                          <tr key={i}><td style={{ fontWeight: 600 }}>{k.keyword}</td><td>{k.matchType}</td><td>{k.clicks}</td><td>{k.conversions}</td></tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ===============================================================
              TAB 5: API SETUP & OAUTH
              =============================================================== */}
          {activeTab === 'setup' && (
            <div>
              {/* Secure JSON Credential File Uploader (Service Account / OAuth Client) */}
              <div className="admin-card" style={{ marginBottom: '1.5rem', padding: '1.25rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '0.75rem' }}>
                  <div>
                    <h3 className="admin-card-title" style={{ margin: 0 }}>Upload Google Cloud Credential JSON File</h3>
                    <p style={{ fontSize: '0.78rem', color: '#64748B', margin: '2px 0 0 0' }}>
                      Upload either an <strong>OAuth 2.0 Client JSON</strong> (<code>web</code>/<code>installed</code>) or a <strong>Service Account Key JSON</strong> (for GSC &amp; GA4 read access). Google Ads additionally requires interactive OAuth 2.0 consent + a Developer Token.
                    </p>
                  </div>
                  {config.serviceAccountConfigured && (
                    <span className="admin-badge admin-badge-success">
                      Service Account: {config.serviceAccountEmail}
                    </span>
                  )}
                </div>

                <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center', flexWrap: 'wrap' }}>
                  <select value={credTarget} onChange={(e) => setCredTarget(e.target.value as any)} className="admin-select" style={{ width: 210 }}>
                    <option value="auto">Auto-detect Integration</option>
                    <option value="gsc">Search Console (GSC)</option>
                    <option value="ga4">Google Analytics 4 (GA4)</option>
                    <option value="ads">Google Ads (OAuth Required)</option>
                  </select>
                  <label className="admin-btn admin-btn-primary admin-btn-sm" style={{ cursor: 'pointer' }}>
                    {uploadingJson ? 'Validating JSON...' : 'Select .json Credential File'}
                    <input type="file" accept=".json,application/json" style={{ display: 'none' }} onChange={handleJsonUpload} />
                  </label>
                  {config.serviceAccountConfigured && (
                    <button type="button" onClick={() => handleDisconnectAuth('service_account')} className="admin-btn admin-btn-secondary admin-btn-sm" style={{ color: '#DC2626' }}>
                      Remove Service Account
                    </button>
                  )}
                  {config.hasRefreshToken && (
                    <button type="button" onClick={() => handleDisconnectAuth('oauth')} className="admin-btn admin-btn-secondary admin-btn-sm" style={{ color: '#DC2626' }}>
                      Disconnect OAuth
                    </button>
                  )}
                </div>

                {jsonUploadMsg && (
                  <div
                    style={{
                      marginTop: '0.85rem',
                      padding: '0.75rem 1rem',
                      borderRadius: 8,
                      fontSize: '0.82rem',
                      backgroundColor: jsonUploadMsg.type === 'success' ? '#DCFCE7' : '#FEE2E2',
                      color: jsonUploadMsg.type === 'success' ? '#15803D' : '#B91C1C',
                    }}
                  >
                    <div style={{ fontWeight: 700 }}>{jsonUploadMsg.text}</div>
                    {(jsonUploadMsg.warnings || []).map((w, idx) => (
                      <div key={idx} style={{ fontSize: '0.76rem', marginTop: '0.25rem' }}>Notice: {w}</div>
                    ))}
                  </div>
                )}
              </div>

              <form onSubmit={handleSaveConfig} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
              <div className="admin-card">
                <div className="admin-card-header">
                  <h3 className="admin-card-title">1. Google Cloud OAuth 2.0 Connection</h3>
                </div>
                <p style={{ fontSize: '0.78rem', color: '#64748B', marginTop: 0 }}>
                  Authorizes backend read access to <strong>Search Console</strong>, <strong>Google Analytics 4</strong>, and <strong>Google Ads</strong> APIs using a persistent OAuth refresh token.
                </p>

                <div className="admin-form-group">
                  <label className="admin-label">Google OAuth Client ID</label>
                  <input
                    type="text"
                    value={form.google_analytics_oauth_client_id}
                    onChange={(e) => setForm({ ...form, google_analytics_oauth_client_id: e.target.value })}
                    placeholder="xxxxxxxxxxxx.apps.googleusercontent.com"
                    className="admin-input"
                  />
                </div>

                <div className="admin-form-group">
                  <label className="admin-label">Google OAuth Client Secret</label>
                  <input
                    type="password"
                    value={form.google_analytics_oauth_client_secret}
                    onChange={(e) => setForm({ ...form, google_analytics_oauth_client_secret: e.target.value })}
                    placeholder="GOCSPX-..."
                    className="admin-input"
                  />
                </div>

                <div className="admin-form-group">
                  <label className="admin-label">Authorized Redirect URI (Add in Google Cloud Console)</label>
                  <input
                    type="text"
                    value={form.google_analytics_oauth_redirect_uri}
                    onChange={(e) => setForm({ ...form, google_analytics_oauth_redirect_uri: e.target.value })}
                    className="admin-input"
                    style={{ fontFamily: 'monospace', fontSize: '0.8rem' }}
                  />
                </div>

                <div style={{ display: 'flex', gap: '0.65rem', flexWrap: 'wrap', marginBottom: '1rem' }}>
                  <button type="button" onClick={handleAuthorizeGoogle} className="admin-btn admin-btn-primary">
                    Authorize Google APIs (OAuth)
                  </button>
                  <button type="submit" disabled={savingConfig} className="admin-btn admin-btn-secondary">
                    {savingConfig ? 'Saving...' : 'Save Credentials'}
                  </button>
                </div>

                <div style={{ borderTop: '1px dashed #E2E8F0', paddingTop: '0.9rem' }}>
                  <label className="admin-label">Manual OAuth Code Exchange (Optional)</label>
                  <div style={{ display: 'flex', gap: '0.5rem' }}>
                    <input
                      type="text"
                      value={manualAuthCode}
                      onChange={(e) => setManualAuthCode(e.target.value)}
                      placeholder="Paste Google OAuth code..."
                      className="admin-input"
                    />
                    <button type="button" onClick={handleManualCodeExchange} className="admin-btn admin-btn-secondary admin-btn-sm">
                      Exchange
                    </button>
                  </div>
                </div>
              </div>

              <div className="admin-card">
                <div className="admin-card-header">
                  <h3 className="admin-card-title">2. Property IDs, Tracking Tags &amp; Google Ads</h3>
                </div>

                <div className="admin-form-group">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <label className="admin-label">Search Console Site URL</label>
                    <button type="button" onClick={handleFetchGscSites} disabled={fetchingSites} style={{ background: 'none', border: 'none', color: '#01358B', fontSize: '0.75rem', fontWeight: 700, cursor: 'pointer' }}>
                      {fetchingSites ? 'Loading Sites...' : '↻ Fetch Verified Sites'}
                    </button>
                  </div>
                  <input
                    type="text"
                    value={form.gsc_site_url}
                    onChange={(e) => setForm({ ...form, gsc_site_url: e.target.value })}
                    placeholder="https://www.neptuneautomatic.com/ or sc-domain:neptuneautomatic.com"
                    className="admin-input"
                  />
                  {gscSites.length > 0 && (
                    <select
                      className="admin-select"
                      style={{ marginTop: '0.4rem' }}
                      value={form.gsc_site_url}
                      onChange={(e) => setForm({ ...form, gsc_site_url: e.target.value })}
                    >
                      <option value="">Select verified GSC property...</option>
                      {gscSites.map((s: any) => (
                        <option key={s.siteUrl} value={s.siteUrl}>{s.siteUrl} ({s.permissionLevel})</option>
                      ))}
                    </select>
                  )}
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                  <div className="admin-form-group">
                    <label className="admin-label">GA4 Numeric Property ID</label>
                    <input
                      type="text"
                      value={form.ga4_property_id}
                      onChange={(e) => setForm({ ...form, ga4_property_id: e.target.value })}
                      placeholder="e.g. 412345678"
                      className="admin-input"
                    />
                  </div>
                  <div className="admin-form-group">
                    <label className="admin-label">GA4 Measurement ID (Live Site Tag)</label>
                    <input
                      type="text"
                      value={form.ga4_measurement_id}
                      onChange={(e) => setForm({ ...form, ga4_measurement_id: e.target.value })}
                      placeholder="G-XXXXXXXXXX"
                      className="admin-input"
                    />
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                  <div className="admin-form-group">
                    <label className="admin-label">GTM Container ID (Optional)</label>
                    <input
                      type="text"
                      value={form.gtm_id}
                      onChange={(e) => setForm({ ...form, gtm_id: e.target.value })}
                      placeholder="GTM-XXXXXXX"
                      className="admin-input"
                    />
                  </div>
                  <div className="admin-form-group">
                    <label className="admin-label">GSC Meta Verification Code</label>
                    <input
                      type="text"
                      value={form.gsc_verification_code}
                      onChange={(e) => setForm({ ...form, gsc_verification_code: e.target.value })}
                      placeholder="google-site-verification token"
                      className="admin-input"
                    />
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                  <div className="admin-form-group">
                    <label className="admin-label">Google Ads Developer Token</label>
                    <input
                      type="password"
                      value={form.google_ads_developer_token}
                      onChange={(e) => setForm({ ...form, google_ads_developer_token: e.target.value })}
                      placeholder="Developer token from API Center"
                      className="admin-input"
                    />
                  </div>
                  <div className="admin-form-group">
                    <label className="admin-label">Google Ads Customer ID</label>
                    <input
                      type="text"
                      value={form.google_ads_customer_id}
                      onChange={(e) => setForm({ ...form, google_ads_customer_id: e.target.value })}
                      placeholder="123-456-7890"
                      className="admin-input"
                    />
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '0.75rem' }}>
                  <div className="admin-form-group">
                    <label className="admin-label">MCC Login ID (Optional)</label>
                    <input
                      type="text"
                      value={form.google_ads_login_customer_id}
                      onChange={(e) => setForm({ ...form, google_ads_login_customer_id: e.target.value })}
                      placeholder="Manager ID"
                      className="admin-input"
                    />
                  </div>
                  <div className="admin-form-group">
                    <label className="admin-label">Ads API Version</label>
                    <input
                      type="text"
                      value={form.google_ads_api_version}
                      onChange={(e) => setForm({ ...form, google_ads_api_version: e.target.value })}
                      placeholder="v26"
                      className="admin-input"
                    />
                  </div>
                  <div className="admin-form-group">
                    <label className="admin-label">Ads Conv. Tag (Optional)</label>
                    <input
                      type="text"
                      value={form.google_ads_conversion_id}
                      onChange={(e) => setForm({ ...form, google_ads_conversion_id: e.target.value })}
                      placeholder="AW-XXXXXXXXX"
                      className="admin-input"
                    />
                  </div>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '0.5rem', gap: '0.6rem', flexWrap: 'wrap' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <label style={{ fontSize: '0.76rem', fontWeight: 700, color: '#475569' }}>Sync Interval:</label>
                    <select value={syncIntervalHours} onChange={(e) => setSyncIntervalHours(e.target.value)} className="admin-select" style={{ width: 135 }}>
                      <option value="0">Manual Only</option>
                      <option value="6">Every 6 Hours</option>
                      <option value="12">Every 12 Hours</option>
                      <option value="24">Daily (24h)</option>
                    </select>
                  </div>
                  <div style={{ display: 'flex', gap: '0.5rem' }}>
                    <button type="submit" disabled={savingConfig} className="admin-btn admin-btn-primary">
                      {savingConfig ? 'Saving...' : 'Save Configuration & Apply Tags'}
                    </button>
                    <button type="button" onClick={handleClearSnapshots} className="admin-btn admin-btn-secondary admin-btn-sm" style={{ color: '#DC2626', borderColor: '#FCA5A5' }}>
                      Clear Stored Snapshots
                    </button>
                  </div>
                </div>
              </div>
            </form>
            </div>
          )}
        </>
      )}
    </div>
  );
}
