'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { adminFetch } from '@/lib/adminApi';
import LlmsTxtManagerPanel from '@/components/admin/seo/LlmsTxtManagerPanel';

interface RedirectItem {
  id: string;
  sourceUrl: string;
  targetUrl: string;
  statusCode: number;
  hits: number;
  createdAt: string;
}

interface AuditRow {
  id: string;
  type: string;
  typeLabel: string;
  title: string;
  slug: string;
  url: string;
  overallScore: number | null;
  analysisStatus?: string;
  classification: string;
  color: string;
  passedChecks: number;
  warningChecks: number;
  failedChecks: number;
  wordCount: number;
  readabilityScore: number | null;
  focusKeyword: string;
  hasSchema: boolean;
  schemaType: string;
  hasMetaDesc?: boolean;
  hasDuplicateMeta?: boolean;
  missingAltCount?: number;
  imagesMissingAlt?: { src: string; alt: string; index: number }[];
  checks?: any[];
  updatedAt: string;
}

export default function AdminSeoPage() {
  const [activeTab, setActiveTab] = useState<'audit' | 'history' | 'meta' | 'redirects' | 'sitemap' | 'llms'>('audit');
  const [redirects, setRedirects] = useState<RedirectItem[]>([]);
  const [loading, setLoading] = useState(true);

  // Bulk Audit State
  const [auditData, setAuditData] = useState<{ summary?: any; items?: AuditRow[] }>({});
  const [auditLoading, setAuditLoading] = useState(false);
  const [runningFullAudit, setRunningFullAudit] = useState(false);
  const [auditFilter, setAuditFilter] = useState<
    | 'all'
    | 'critical'
    | 'needs_work'
    | 'good'
    | 'not_analyzed'
    | 'missing_schema'
    | 'missing_meta'
    | 'missing_keyword'
    | 'missing_alt'
    | 'duplicate_meta'
  >('all');
  const [auditTypeFilter, setAuditTypeFilter] = useState<string>('all');
  const [auditSearch, setAuditSearch] = useState('');

  // History & Comparison State
  const [historyRuns, setHistoryRuns] = useState<any[]>([]);
  const [trendPoints, setTrendPoints] = useState<any[]>([]);
  const [compareRunA, setCompareRunA] = useState('');
  const [compareRunB, setCompareRunB] = useState('');
  const [compareResult, setCompareResult] = useState<any>(null);
  const [globalTemplates, setGlobalTemplates] = useState<any>(null);
  const [savingTemplates, setSavingTemplates] = useState(false);

  // Issue Fix Modal State
  const [inspectRow, setInspectRow] = useState<AuditRow | null>(null);
  const [altEdits, setAltEdits] = useState<Record<string, string>>({});
  const [fixingAltSrc, setFixingAltSrc] = useState<string | null>(null);
  const [linkSuggestions, setLinkSuggestions] = useState<any[]>([]);
  const [loadingLinks, setLoadingLinks] = useState(false);

  // Global SEO Form
  const [metaTitle, setMetaTitle] = useState('Neptune Automatic | Industrial Automation & High-Security Systems');
  const [metaDesc, setMetaDesc] = useState('Leading manufacturer of automatic tyre washing systems, smart boom barriers, bollards, and parking management solutions in India.');
  const [focusKeyword, setFocusKeyword] = useState('automatic boom barrier, wheel washing system');
  const [ogImage, setOgImage] = useState('/assets/images/logo.png');
  const [canonicalUrl, setCanonicalUrl] = useState('https://www.neptuneautomatic.com');
  const [savingMeta, setSavingMeta] = useState(false);
  const [metaFeedback, setMetaFeedback] = useState('');

  // Add Redirect Form
  const [sourceUrl, setSourceUrl] = useState('');
  const [targetUrl, setTargetUrl] = useState('');
  const [statusCode, setStatusCode] = useState(301);
  const [addingRedirect, setAddingRedirect] = useState(false);

  // Crawl Files (sitemap.xml & robots.txt) State
  const [sitemapMode, setSitemapMode] = useState<'auto' | 'custom'>('auto');
  const [sitemapDraft, setSitemapDraft] = useState('');
  const [sitemapAutoPreview, setSitemapAutoPreview] = useState('');
  const [sitemapUrlCount, setSitemapUrlCount] = useState(0);
  const [robotsMode, setRobotsMode] = useState<'auto' | 'custom'>('auto');
  const [robotsDraft, setRobotsDraft] = useState('');
  const [robotsAutoPreview, setRobotsAutoPreview] = useState('');
  const [savingCrawl, setSavingCrawl] = useState<'sitemap' | 'robots' | null>(null);
  const [crawlMsg, setCrawlMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const fetchSeoData = async () => {
    try {
      setLoading(true);
      const res = await adminFetch('/api/seo/');
      if (res.ok) {
        const data = await res.json();
        setRedirects(data.redirects || []);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const fetchAuditData = async () => {
    try {
      setAuditLoading(true);
      const res = await adminFetch('/api/seo/?section=audit');
      if (res.ok) {
        const data = await res.json();
        setAuditData(data);
      }
    } catch (e) {
      console.error('Failed to load SEO audit:', e);
    } finally {
      setAuditLoading(false);
    }
  };

  const fetchCrawlFiles = async () => {
    try {
      const res = await adminFetch('/api/seo/crawl-files/');
      if (res.ok) {
        const data = await res.json();
        if (data.sitemap) {
          setSitemapMode(data.sitemap.mode || 'auto');
          setSitemapDraft(data.sitemap.content || '');
          setSitemapAutoPreview(data.sitemap.autoPreview || '');
          setSitemapUrlCount(data.sitemap.urlCount || 0);
        }
        if (data.robots) {
          setRobotsMode(data.robots.mode || 'auto');
          setRobotsDraft(data.robots.content || '');
          setRobotsAutoPreview(data.robots.autoPreview || '');
        }
      }
    } catch (e) {
      console.error('Failed to load crawl files:', e);
    }
  };

  const fetchHistoryData = async (runA = compareRunA, runB = compareRunB) => {
    try {
      const qs = new URLSearchParams();
      if (runA && runB) {
        qs.set('runA', runA);
        qs.set('runB', runB);
      }
      const res = await adminFetch(`/api/seo/history/?${qs.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setHistoryRuns(data.runs || []);
        setTrendPoints(data.trend || []);
        if (data.globalTemplates) setGlobalTemplates(data.globalTemplates);
        if (data.comparison) setCompareResult(data.comparison);
      }
    } catch (e) {
      console.error('Failed to load SEO history:', e);
    }
  };

  useEffect(() => {
    fetchSeoData();
    fetchAuditData();
    fetchCrawlFiles();
    fetchHistoryData();
  }, []);

  const handleRunFullPersistedAudit = async () => {
    setRunningFullAudit(true);
    try {
      const res = await adminFetch('/api/seo/history/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'run_full_audit' }),
      });
      if (res.ok) {
        await Promise.all([fetchAuditData(), fetchHistoryData()]);
      } else {
        const d = await res.json();
        alert(d.error || 'Full audit failed');
      }
    } finally {
      setRunningFullAudit(false);
    }
  };

  const handleOpenIssueInspector = async (row: AuditRow) => {
    setInspectRow(row);
    const initialAlts: Record<string, string> = {};
    (row.imagesMissingAlt || []).forEach((img) => {
      initialAlts[img.src] = img.alt || '';
    });
    setAltEdits(initialAlts);
    setLinkSuggestions([]);
    setLoadingLinks(true);
    try {
      const res = await adminFetch('/api/seo/history/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'suggest_links', title: row.title, currentSlug: row.slug }),
      });
      if (res.ok) {
        const d = await res.json();
        setLinkSuggestions(d.suggestions || []);
      }
    } finally {
      setLoadingLinks(false);
    }
  };

  const handleFixAlt = async (imgSrc: string) => {
    if (!inspectRow) return;
    const newAlt = (altEdits[imgSrc] || '').trim();
    if (!newAlt) return;
    setFixingAltSrc(imgSrc);
    try {
      const res = await adminFetch('/api/seo/history/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'fix_image_alt',
          entityType: inspectRow.type,
          entityId: inspectRow.id,
          imgSrc,
          newAlt,
        }),
      });
      if (res.ok) {
        await fetchAuditData();
        setInspectRow((prev) =>
          prev
            ? {
                ...prev,
                imagesMissingAlt: (prev.imagesMissingAlt || []).filter((i) => i.src !== imgSrc),
              }
            : null
        );
      } else {
        const d = await res.json();
        alert(d.error || 'Failed updating ALT text');
      }
    } finally {
      setFixingAltSrc(null);
    }
  };

  const handleSaveGlobalTemplates = async () => {
    if (!globalTemplates) return;
    setSavingTemplates(true);
    setMetaFeedback('');
    try {
      const res = await adminFetch('/api/seo/history/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'save_global_templates', templates: globalTemplates }),
      });
      if (res.ok) {
        setMetaFeedback('Content-type SEO templates saved successfully!');
      } else {
        const d = await res.json();
        setMetaFeedback(d.error || 'Failed to save templates');
      }
    } finally {
      setSavingTemplates(false);
      setTimeout(() => setMetaFeedback(''), 3000);
    }
  };

  const applyCrawlResponse = (data: any) => {
    if (data.sitemap) {
      setSitemapMode(data.sitemap.mode || 'auto');
      setSitemapDraft(data.sitemap.content || '');
      setSitemapAutoPreview(data.sitemap.autoPreview || '');
      setSitemapUrlCount(data.sitemap.urlCount || 0);
    }
    if (data.robots) {
      setRobotsMode(data.robots.mode || 'auto');
      setRobotsDraft(data.robots.content || '');
      setRobotsAutoPreview(data.robots.autoPreview || '');
    }
  };

  const handleSaveCrawlFile = async (target: 'sitemap' | 'robots') => {
    setSavingCrawl(target);
    setCrawlMsg(null);
    try {
      const content = target === 'sitemap' ? sitemapDraft : robotsDraft;
      const res = await adminFetch('/api/seo/crawl-files/', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ target, action: 'save_custom', content }),
      });
      const data = await res.json();
      if (!res.ok) {
        setCrawlMsg({ type: 'error', text: data.error || `Failed to save ${target}` });
      } else {
        applyCrawlResponse(data);
        setCrawlMsg({ type: 'success', text: data.message || `${target} updated successfully.` });
      }
    } catch (e: any) {
      setCrawlMsg({ type: 'error', text: e.message || 'Network error' });
    } finally {
      setSavingCrawl(null);
    }
  };

  const handleUploadCrawlFile = async (
    target: 'sitemap' | 'robots',
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setSavingCrawl(target);
    setCrawlMsg(null);
    try {
      const formData = new FormData();
      formData.append('target', target);
      formData.append('file', file);

      const res = await adminFetch('/api/seo/crawl-files/', {
        method: 'POST',
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        setCrawlMsg({ type: 'error', text: data.error || `Failed to upload ${file.name}` });
      } else {
        applyCrawlResponse(data);
        setCrawlMsg({ type: 'success', text: data.message || `Uploaded ${file.name} and published live.` });
      }
    } catch (err: any) {
      setCrawlMsg({ type: 'error', text: err.message || 'Upload failed' });
    } finally {
      setSavingCrawl(null);
    }
  };

  const handleResetCrawlFile = async (target: 'sitemap' | 'robots') => {
    if (!confirm(`Reset ${target === 'sitemap' ? 'sitemap.xml' : 'robots.txt'} back to auto-generated dynamic output?`)) {
      return;
    }
    setSavingCrawl(target);
    setCrawlMsg(null);
    try {
      const res = await adminFetch('/api/seo/crawl-files/', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ target, action: 'reset_auto' }),
      });
      const data = await res.json();
      if (!res.ok) {
        setCrawlMsg({ type: 'error', text: data.error || 'Failed to reset' });
      } else {
        applyCrawlResponse(data);
        setCrawlMsg({ type: 'success', text: data.message || 'Reset to auto-generated mode.' });
      }
    } catch (e: any) {
      setCrawlMsg({ type: 'error', text: e.message || 'Network error' });
    } finally {
      setSavingCrawl(null);
    }
  };

  const handleDownloadCrawlFile = (target: 'sitemap' | 'robots') => {
    const content = target === 'sitemap' ? sitemapDraft : robotsDraft;
    const blob = new Blob([content], {
      type: target === 'sitemap' ? 'application/xml;charset=utf-8' : 'text/plain;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = target === 'sitemap' ? 'sitemap.xml' : 'robots.txt';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleSaveMetadata = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingMeta(true);
    setMetaFeedback('');

    try {
      const res = await adminFetch('/api/seo/', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'save_metadata',
          seo: {
            entityType: 'global',
            entitySlug: 'site',
            title: metaTitle,
            description: metaDesc,
            focusKeyword,
            canonicalUrl,
            ogTitle: metaTitle,
            ogDescription: metaDesc,
            ogImage,
          },
        }),
      });

      if (res.ok) {
        setMetaFeedback('SEO Metadata saved successfully!');
      } else {
        const d = await res.json();
        setMetaFeedback(d.error || 'Failed to save SEO settings');
      }
    } catch {
      setMetaFeedback('Error connecting to server');
    } finally {
      setSavingMeta(false);
      setTimeout(() => setMetaFeedback(''), 3000);
    }
  };

  const handleAddRedirect = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sourceUrl.trim() || !targetUrl.trim()) return;
    setAddingRedirect(true);

    try {
      const res = await adminFetch('/api/seo/', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'save_redirect',
          redirect: {
            sourceUrl: sourceUrl.trim(),
            targetUrl: targetUrl.trim(),
            statusCode: Number(statusCode),
            isActive: true,
          },
        }),
      });

      if (res.ok) {
        setSourceUrl('');
        setTargetUrl('');
        fetchSeoData();
      } else {
        const d = await res.json();
        alert(d.error || 'Failed to add redirect');
      }
    } catch {
      alert('Network error while saving redirect');
    } finally {
      setAddingRedirect(false);
    }
  };

  const handleDeleteRedirect = async (id: string) => {
    if (!confirm('Are you sure you want to delete this redirect rule?')) return;
    try {
      const res = await adminFetch('/api/seo/', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'delete_redirect',
          redirect: { id },
        }),
      });
      if (res.ok) {
        fetchSeoData();
      }
    } catch (e) {
      console.error(e);
    }
  };

  // CSV Export for Bulk Audit
  const handleExportCsv = () => {
    const items = auditData.items || [];
    if (items.length === 0) return;

    const headers = [
      'Type',
      'Title',
      'URL',
      'SEO Score',
      'Classification',
      'Passed Checks',
      'Warnings',
      'Errors',
      'Focus Keyword',
      'Schema Type',
      'Readability Score',
      'Word Count',
    ];

    const rows = items.map((r) => [
      `"${r.typeLabel}"`,
      `"${(r.title || '').replace(/"/g, '""')}"`,
      `"${r.url}"`,
      r.overallScore ?? 'Not Analyzed',
      `"${r.classification}"`,
      r.passedChecks,
      r.warningChecks,
      r.failedChecks,
      `"${r.focusKeyword}"`,
      `"${r.schemaType}"`,
      r.readabilityScore ?? 'N/A',
      r.wordCount,
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `neptune-seo-audit-${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Filtered Audit Items
  const filteredAuditItems = (auditData.items || []).filter((item) => {
    if (auditTypeFilter !== 'all' && item.type !== auditTypeFilter) return false;
    if (auditFilter === 'not_analyzed' && typeof item.overallScore === 'number') return false;
    if (auditFilter === 'critical' && (typeof item.overallScore !== 'number' || item.overallScore >= 40)) return false;
    if (auditFilter === 'needs_work' && (typeof item.overallScore !== 'number' || item.overallScore >= 80)) return false;
    if (auditFilter === 'good' && (typeof item.overallScore !== 'number' || item.overallScore < 80)) return false;
    if (auditFilter === 'missing_schema' && item.hasSchema) return false;
    if (auditFilter === 'missing_meta' && item.hasMetaDesc) return false;
    if (auditFilter === 'missing_keyword' && item.focusKeyword !== '—') return false;
    if (auditFilter === 'missing_alt' && !(item.missingAltCount && item.missingAltCount > 0)) return false;
    if (auditFilter === 'duplicate_meta' && !item.hasDuplicateMeta) return false;

    if (auditSearch) {
      const q = auditSearch.toLowerCase();
      return (
        item.title.toLowerCase().includes(q) ||
        item.url.toLowerCase().includes(q) ||
        item.focusKeyword.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const summary = auditData.summary || {};

  return (
    <div>
      {/* Page Title */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h2 style={{ fontSize: '1.45rem', fontWeight: 800, color: '#111827', margin: 0 }}>
            SEO &amp; Search Engine Optimization Engine
          </h2>
          <p style={{ fontSize: '0.85rem', color: '#6B7280', margin: '2px 0 0 0' }}>
            Enterprise on-page SEO checklist, Google Rich Snippet JSON-LD generation, bulk audit scoring, and 301 redirect management.
          </p>
        </div>
        <div style={{ display: 'flex', gap: '0.75rem' }}>
          {activeTab === 'audit' && (
            <>
              <button
                onClick={fetchAuditData}
                disabled={auditLoading}
                className="admin-btn admin-btn-secondary"
              >
                {auditLoading ? 'Scanning...' : '🔄 Refresh Scan'}
              </button>
              <button
                onClick={handleRunFullPersistedAudit}
                disabled={runningFullAudit}
                className="admin-btn admin-btn-secondary"
                style={{ borderColor: '#01358b', color: '#01358b' }}
              >
                {runningFullAudit ? 'Saving Snapshot...' : '💾 Run & Save Full Audit'}
              </button>
              <button
                onClick={handleExportCsv}
                className="admin-btn admin-btn-primary"
              >
                📥 Export Audit CSV
              </button>
            </>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1.5rem', borderBottom: '1px solid #E5E7EB', paddingBottom: '0.5rem', flexWrap: 'wrap' }}>
        <button
          onClick={() => setActiveTab('audit')}
          style={{
            padding: '0.65rem 1.15rem',
            border: 'none',
            background: 'none',
            fontSize: '0.9rem',
            fontWeight: activeTab === 'audit' ? 800 : 500,
            color: activeTab === 'audit' ? '#01358b' : '#6B7280',
            borderBottom: activeTab === 'audit' ? '2px solid #01358b' : '2px solid transparent',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '0.45rem',
          }}
        >
          📊 Bulk On-Page SEO Audit ({auditData.items?.length || 0})
        </button>
        <button
          onClick={() => { setActiveTab('history'); fetchHistoryData(); }}
          style={{
            padding: '0.65rem 1.15rem',
            border: 'none',
            background: 'none',
            fontSize: '0.9rem',
            fontWeight: activeTab === 'history' ? 800 : 500,
            color: activeTab === 'history' ? '#01358b' : '#6B7280',
            borderBottom: activeTab === 'history' ? '2px solid #01358b' : '2px solid transparent',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '0.45rem',
          }}
        >
          📈 Audit History &amp; Compare ({historyRuns.length})
        </button>
        <button
          onClick={() => setActiveTab('meta')}
          style={{
            padding: '0.65rem 1.15rem',
            border: 'none',
            background: 'none',
            fontSize: '0.9rem',
            fontWeight: activeTab === 'meta' ? 800 : 500,
            color: activeTab === 'meta' ? '#01358b' : '#6B7280',
            borderBottom: activeTab === 'meta' ? '2px solid #01358b' : '2px solid transparent',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '0.45rem',
          }}
        >
          ⚙️ Global Metadata Settings
        </button>
        <button
          onClick={() => setActiveTab('redirects')}
          style={{
            padding: '0.65rem 1.15rem',
            border: 'none',
            background: 'none',
            fontSize: '0.9rem',
            fontWeight: activeTab === 'redirects' ? 800 : 500,
            color: activeTab === 'redirects' ? '#01358b' : '#6B7280',
            borderBottom: activeTab === 'redirects' ? '2px solid #01358b' : '2px solid transparent',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '0.45rem',
          }}
        >
          🔀 URL Redirects Manager ({redirects.length})
        </button>
        <button
          onClick={() => setActiveTab('sitemap')}
          style={{
            padding: '0.65rem 1.15rem',
            border: 'none',
            background: 'none',
            fontSize: '0.9rem',
            fontWeight: activeTab === 'sitemap' ? 800 : 500,
            color: activeTab === 'sitemap' ? '#01358b' : '#6B7280',
            borderBottom: activeTab === 'sitemap' ? '2px solid #01358b' : '2px solid transparent',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '0.45rem',
          }}
        >
          🗺️ XML Sitemap &amp; Robots.txt
        </button>
        <button
          onClick={() => setActiveTab('llms')}
          style={{
            padding: '0.65rem 1.15rem',
            border: 'none',
            background: 'none',
            fontSize: '0.9rem',
            fontWeight: activeTab === 'llms' ? 800 : 500,
            color: activeTab === 'llms' ? '#01358b' : '#6B7280',
            borderBottom: activeTab === 'llms' ? '2px solid #01358b' : '2px solid transparent',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '0.45rem',
          }}
        >
          🤖 llms.txt (AI Discoverability)
        </button>
      </div>

      {/* ==================================================================== */}
      {/* TAB 1: BULK ON-PAGE SEO AUDIT */}
      {/* ==================================================================== */}
      {activeTab === 'audit' && (
        <div>
          {/* Clickable Audit KPI Cards */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(165px, 1fr))', gap: '0.85rem', marginBottom: '1.25rem' }}>
            <div onClick={() => setAuditFilter('all')} className="admin-card" style={{ padding: '1rem', borderLeft: '4px solid #01358b', cursor: 'pointer' }}>
              <div style={{ fontSize: '0.72rem', color: '#64748B', fontWeight: 700, textTransform: 'uppercase' }}>Avg Analyzed Score</div>
              <div style={{ fontSize: '1.7rem', fontWeight: 800, color: '#0F172A', marginTop: '0.2rem' }}>
                {summary.avgScore ?? '—'} <span style={{ fontSize: '0.85rem', color: '#94A3B8' }}>/ 100</span>
              </div>
              <div style={{ fontSize: '0.72rem', color: '#059669', fontWeight: 600 }}>{summary.analyzedCount ?? 0} scored · {summary.notAnalyzedCount ?? 0} N/A</div>
            </div>

            <div onClick={() => setAuditFilter('good')} className="admin-card" style={{ padding: '1rem', borderLeft: '4px solid #10B981', cursor: 'pointer' }}>
              <div style={{ fontSize: '0.72rem', color: '#64748B', fontWeight: 700, textTransform: 'uppercase' }}>Good / Excellent</div>
              <div style={{ fontSize: '1.7rem', fontWeight: 800, color: '#10B981', marginTop: '0.2rem' }}>{(summary.excellent || 0) + (summary.good || 0)}</div>
              <div style={{ fontSize: '0.72rem', color: '#64748B' }}>Score 80+ (Click to filter)</div>
            </div>

            <div onClick={() => setAuditFilter('critical')} className="admin-card" style={{ padding: '1rem', borderLeft: '4px solid #DC2626', cursor: 'pointer' }}>
              <div style={{ fontSize: '0.72rem', color: '#64748B', fontWeight: 700, textTransform: 'uppercase' }}>Critical (&lt;40)</div>
              <div style={{ fontSize: '1.7rem', fontWeight: 800, color: '#DC2626', marginTop: '0.2rem' }}>{summary.critical || 0}</div>
              <div style={{ fontSize: '0.72rem', color: '#64748B' }}>Click to inspect</div>
            </div>

            <div onClick={() => setAuditFilter('not_analyzed')} className="admin-card" style={{ padding: '1rem', borderLeft: '4px solid #64748B', cursor: 'pointer' }}>
              <div style={{ fontSize: '0.72rem', color: '#64748B', fontWeight: 700, textTransform: 'uppercase' }}>Not Analyzed / Empty</div>
              <div style={{ fontSize: '1.7rem', fontWeight: 800, color: '#475569', marginTop: '0.2rem' }}>{summary.notAnalyzedCount || 0}</div>
              <div style={{ fontSize: '0.72rem', color: '#64748B' }}>Insufficient copy</div>
            </div>

            <div onClick={() => setAuditFilter('missing_meta')} className="admin-card" style={{ padding: '1rem', borderLeft: '4px solid #D97706', cursor: 'pointer' }}>
              <div style={{ fontSize: '0.72rem', color: '#64748B', fontWeight: 700, textTransform: 'uppercase' }}>Missing Meta Desc</div>
              <div style={{ fontSize: '1.7rem', fontWeight: 800, color: '#D97706', marginTop: '0.2rem' }}>{summary.missingMetaCount || 0}</div>
              <div style={{ fontSize: '0.72rem', color: '#64748B' }}>Click to filter</div>
            </div>

            <div onClick={() => setAuditFilter('missing_keyword')} className="admin-card" style={{ padding: '1rem', borderLeft: '4px solid #0284C7', cursor: 'pointer' }}>
              <div style={{ fontSize: '0.72rem', color: '#64748B', fontWeight: 700, textTransform: 'uppercase' }}>Missing Keyword</div>
              <div style={{ fontSize: '1.7rem', fontWeight: 800, color: '#0284C7', marginTop: '0.2rem' }}>{summary.missingKeywordCount || 0}</div>
              <div style={{ fontSize: '0.72rem', color: '#64748B' }}>Click to filter</div>
            </div>

            <div onClick={() => setAuditFilter('missing_alt')} className="admin-card" style={{ padding: '1rem', borderLeft: '4px solid #EA580C', cursor: 'pointer' }}>
              <div style={{ fontSize: '0.72rem', color: '#64748B', fontWeight: 700, textTransform: 'uppercase' }}>Missing Img ALT</div>
              <div style={{ fontSize: '1.7rem', fontWeight: 800, color: '#EA580C', marginTop: '0.2rem' }}>{summary.missingAltCount || 0}</div>
              <div style={{ fontSize: '0.72rem', color: '#64748B' }}>Click to fix ALT inline</div>
            </div>

            <div onClick={() => setAuditFilter('duplicate_meta')} className="admin-card" style={{ padding: '1rem', borderLeft: '4px solid #7C3AED', cursor: 'pointer' }}>
              <div style={{ fontSize: '0.72rem', color: '#64748B', fontWeight: 700, textTransform: 'uppercase' }}>Duplicate Meta</div>
              <div style={{ fontSize: '1.7rem', fontWeight: 800, color: '#7C3AED', marginTop: '0.2rem' }}>{summary.duplicateMetaCount || 0}</div>
              <div style={{ fontSize: '0.72rem', color: '#64748B' }}>Shared titles/descs</div>
            </div>
          </div>

          {/* Filter Bar */}
          <div className="admin-card" style={{ padding: '1rem 1.25rem', marginBottom: '1.25rem' }}>
            <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center', flexWrap: 'wrap' }}>
              <div style={{ flex: 1, minWidth: '220px' }}>
                <input
                  type="text"
                  placeholder="Search URLs by title, slug, or keyword..."
                  value={auditSearch}
                  onChange={(e) => setAuditSearch(e.target.value)}
                  className="admin-input"
                />
              </div>

              {/* Status Filter */}
              <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
                {[
                  { key: 'all', label: 'All' },
                  { key: 'critical', label: 'Critical (<40)' },
                  { key: 'needs_work', label: 'Needs Work (<80)' },
                  { key: 'good', label: 'Good (80+)' },
                  { key: 'not_analyzed', label: 'Not Analyzed' },
                  { key: 'missing_meta', label: 'Missing Meta' },
                  { key: 'missing_alt', label: 'Missing ALT' },
                  { key: 'duplicate_meta', label: 'Duplicate Meta' },
                  { key: 'missing_schema', label: 'Missing Schema' },
                ].map((f) => (
                  <button
                    key={f.key}
                    onClick={() => setAuditFilter(f.key as any)}
                    style={{
                      padding: '0.45rem 0.7rem',
                      borderRadius: 6,
                      fontSize: '0.75rem',
                      fontWeight: auditFilter === f.key ? 700 : 500,
                      backgroundColor: auditFilter === f.key ? '#0F172A' : '#F1F5F9',
                      color: auditFilter === f.key ? '#FFFFFF' : '#334155',
                      border: 'none',
                      cursor: 'pointer',
                    }}
                  >
                    {f.label}
                  </button>
                ))}
              </div>

              {/* Content Type Filter */}
              <select
                value={auditTypeFilter}
                onChange={(e) => setAuditTypeFilter(e.target.value)}
                className="admin-select"
                style={{ width: 'auto', minWidth: '150px' }}
              >
                <option value="all">All Content Types</option>
                <option value="page">Pages Only</option>
                <option value="product">Products Only</option>
                <option value="post">Blog Posts Only</option>
                <option value="event">Events Only</option>
                <option value="product_category">Product Categories</option>
                <option value="blog_category">Blog Categories</option>
              </select>
            </div>
          </div>

          {/* Audit Table */}
          <div className="admin-table-container">
            <table className="admin-table">
              <thead>
                <tr>
                  <th style={{ width: '35%' }}>URL &amp; Page Title</th>
                  <th>Type</th>
                  <th>SEO Score</th>
                  <th>Passed / Warn / Err</th>
                  <th>Focus Keyword</th>
                  <th>Schema Type</th>
                  <th>Readability</th>
                  <th style={{ textAlign: 'right' }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {auditLoading ? (
                  <tr>
                    <td colSpan={8} style={{ textAlign: 'center', padding: '3rem', color: '#6B7280' }}>
                      Auditing site content and calculating on-page SEO scores...
                    </td>
                  </tr>
                ) : filteredAuditItems.length === 0 ? (
                  <tr>
                    <td colSpan={8} style={{ textAlign: 'center', padding: '3rem', color: '#9CA3AF' }}>
                      No items match the selected filter.
                    </td>
                  </tr>
                ) : (
                  filteredAuditItems.map((item) => (
                    <tr key={`${item.type}-${item.id}`}>
                      <td>
                        <div style={{ fontWeight: 600, color: '#111827', fontSize: '0.88rem' }}>
                          {item.title}
                        </div>
                        <div style={{ fontSize: '0.75rem', color: '#6B7280', fontFamily: 'monospace' }}>
                          {item.url}
                        </div>
                      </td>
                      <td>
                        <span
                          style={{
                            fontSize: '0.72rem',
                            padding: '0.15rem 0.5rem',
                            borderRadius: '4px',
                            fontWeight: 700,
                            backgroundColor:
                              item.type === 'product'
                                ? '#EFF6FF'
                                : item.type === 'post'
                                ? '#FEF3C7'
                                : item.type === 'page'
                                ? '#DCFCE7'
                                : '#F1F5F9',
                            color:
                              item.type === 'product'
                                ? '#01358b'
                                : item.type === 'post'
                                ? '#B45309'
                                : item.type === 'page'
                                ? '#15803D'
                                : '#475569',
                          }}
                        >
                          {item.typeLabel}
                        </span>
                      </td>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                          <span
                            style={{
                              fontSize: '0.92rem',
                              fontWeight: 800,
                              color: item.color,
                            }}
                          >
                            {item.overallScore !== null ? item.overallScore : '—'}
                          </span>
                          <span
                            style={{
                              fontSize: '0.68rem',
                              padding: '0.1rem 0.4rem',
                              borderRadius: '4px',
                              fontWeight: 700,
                              backgroundColor: `${item.color}15`,
                              color: item.color,
                              border: `1px solid ${item.color}30`,
                            }}
                          >
                            {item.classification}
                          </span>
                        </div>
                      </td>
                      <td style={{ fontSize: '0.75rem' }}>
                        <span style={{ color: '#15803D', fontWeight: 600 }}>✓ {item.passedChecks}</span>
                        {' · '}
                        <span style={{ color: '#D97706', fontWeight: 600 }}>⚠ {item.warningChecks}</span>
                        {' · '}
                        <span style={{ color: '#DC2626', fontWeight: 600 }}>✕ {item.failedChecks}</span>
                      </td>
                      <td style={{ fontSize: '0.78rem', color: item.focusKeyword === '—' ? '#9CA3AF' : '#1E293B', fontWeight: item.focusKeyword === '—' ? 400 : 600 }}>
                        {item.focusKeyword}
                      </td>
                      <td>
                        {item.hasSchema ? (
                          <span
                            style={{
                              fontSize: '0.72rem',
                              backgroundColor: '#EEF2FF',
                              color: '#4F46E5',
                              padding: '0.15rem 0.45rem',
                              borderRadius: '4px',
                              fontWeight: 700,
                            }}
                          >
                            {item.schemaType}
                          </span>
                        ) : (
                          <span style={{ fontSize: '0.72rem', color: '#DC2626', backgroundColor: '#FEE2E2', padding: '0.15rem 0.45rem', borderRadius: '4px', fontWeight: 600 }}>
                            Missing
                          </span>
                        )}
                      </td>
                      <td style={{ fontSize: '0.8rem', fontWeight: 600, color: (item.readabilityScore ?? 0) >= 50 ? '#15803D' : '#64748B' }}>
                        {item.readabilityScore !== null ? `${item.readabilityScore} / 100` : 'N/A'}
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <div style={{ display: 'inline-flex', gap: '0.4rem' }}>
                          <button
                            type="button"
                            onClick={() => handleOpenIssueInspector(item)}
                            className="admin-btn admin-btn-secondary admin-btn-sm"
                          >
                            Issues &amp; Fix
                          </button>
                          <Link
                            href={
                              item.type === 'product'
                                ? '/admin/products'
                                : item.type === 'post'
                                ? '/admin/posts'
                                : item.type === 'page'
                                ? '/admin/pages'
                                : item.type === 'event'
                                ? '/admin/events'
                                : '/admin/categories'
                            }
                            className="admin-btn admin-btn-secondary admin-btn-sm"
                          >
                            Open →
                          </Link>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* TAB 1B: AUDIT HISTORY, SCORE TREND & RUN COMPARISON */}
      {/* ==================================================================== */}
      {activeTab === 'history' && (
        <div>
          <div className="admin-card" style={{ padding: '1.25rem', marginBottom: '1.25rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.85rem', flexWrap: 'wrap', gap: '0.75rem' }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '1.08rem', fontWeight: 800 }}>SEO Score Progression Over Time</h3>
                <p style={{ margin: '2px 0 0 0', fontSize: '0.8rem', color: '#64748B' }}>Persisted audit snapshots logged whenever administrators run a full audit.</p>
              </div>
              <button onClick={handleRunFullPersistedAudit} disabled={runningFullAudit} className="admin-btn admin-btn-primary">
                {runningFullAudit ? 'Running Audit...' : '💾 Record New Audit Snapshot'}
              </button>
            </div>

            {trendPoints.length > 0 ? (
              <svg viewBox="0 0 700 160" style={{ width: '100%', maxHeight: 170, backgroundColor: '#F8FAFC', borderRadius: 8, padding: '0.5rem', border: '1px solid #E2E8F0' }}>
                <polyline
                  fill="none"
                  stroke="#01358b"
                  strokeWidth="3"
                  points={trendPoints
                    .map((pt, idx) => {
                      const x = trendPoints.length === 1 ? 350 : 30 + (idx / (trendPoints.length - 1)) * 640;
                      const y = 135 - ((pt.avgScore || 0) / 100) * 110;
                      return `${x},${y}`;
                    })
                    .join(' ')}
                />
                {trendPoints.map((pt, idx) => {
                  const x = trendPoints.length === 1 ? 350 : 30 + (idx / (trendPoints.length - 1)) * 640;
                  const y = 135 - ((pt.avgScore || 0) / 100) * 110;
                  return (
                    <g key={pt.date}>
                      <circle cx={x} cy={y} r="5" fill="#01358b" />
                      <text x={x} y={y - 10} textAnchor="middle" fontSize="11" fontWeight="700" fill="#0F172A">
                        {pt.avgScore}
                      </text>
                      <text x={x} y={153} textAnchor="middle" fontSize="10" fill="#64748B">
                        {pt.date}
                      </text>
                    </g>
                  );
                })}
              </svg>
            ) : (
              <div style={{ padding: '2rem', textAlign: 'center', color: '#64748B', backgroundColor: '#F8FAFC', borderRadius: 8 }}>
                No persisted audit snapshots recorded yet. Click &quot;Record New Audit Snapshot&quot; above to save baseline SEO metrics.
              </div>
            )}
          </div>

          {/* Compare Two Runs */}
          {historyRuns.length >= 2 && (
            <div className="admin-card" style={{ padding: '1.25rem', marginBottom: '1.25rem' }}>
              <h4 style={{ margin: '0 0 0.75rem 0', fontSize: '0.96rem', fontWeight: 800 }}>Compare Audit Runs</h4>
              <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', alignItems: 'center' }}>
                <select value={compareRunA} onChange={(e) => setCompareRunA(e.target.value)} className="admin-select" style={{ flex: 1, minWidth: 220 }}>
                  <option value="">Select Earlier Run (A)...</option>
                  {historyRuns.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.entityTitle} · Score: {r.overallScore ?? 'N/A'} · {new Date(r.createdAt).toLocaleString()}
                    </option>
                  ))}
                </select>
                <select value={compareRunB} onChange={(e) => setCompareRunB(e.target.value)} className="admin-select" style={{ flex: 1, minWidth: 220 }}>
                  <option value="">Select Later Run (B)...</option>
                  {historyRuns.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.entityTitle} · Score: {r.overallScore ?? 'N/A'} · {new Date(r.createdAt).toLocaleString()}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  disabled={!compareRunA || !compareRunB}
                  onClick={() => fetchHistoryData(compareRunA, compareRunB)}
                  className="admin-btn admin-btn-primary admin-btn-sm"
                >
                  Compare Runs
                </button>
              </div>
              {compareResult && (
                <div style={{ marginTop: '1rem', padding: '0.85rem', backgroundColor: '#F8FAFC', borderRadius: 8, fontSize: '0.84rem' }}>
                  <div>
                    <strong>Run A Score:</strong> {compareResult.runA.score ?? 'N/A'} vs <strong>Run B Score:</strong> {compareResult.runB.score ?? 'N/A'}{' '}
                    {compareResult.scoreDelta !== null && (
                      <span style={{ fontWeight: 800, color: compareResult.scoreDelta <= 0 ? '#15803D' : '#DC2626' }}>
                        (Delta: {compareResult.runB.score - compareResult.runA.score >= 0 ? '+' : ''}
                        {compareResult.runB.score - compareResult.runA.score})
                      </span>
                    )}
                  </div>
                  <div style={{ marginTop: '0.35rem', color: '#15803D' }}>
                    <strong>Issues Resolved:</strong> {compareResult.resolvedIssues?.length || 0} |{' '}
                    <span style={{ color: '#DC2626' }}>
                      <strong>New Issues:</strong> {compareResult.newIssues?.length || 0}
                    </span>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Runs Table */}
          <div className="admin-table-container">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Content</th>
                  <th>Status</th>
                  <th>Score</th>
                  <th>Passed / Warn / Err</th>
                  <th>Audited By</th>
                  <th>Date</th>
                </tr>
              </thead>
              <tbody>
                {historyRuns.slice(0, 60).map((r) => (
                  <tr key={r.id}>
                    <td>
                      <div style={{ fontWeight: 700, fontSize: '0.85rem' }}>{r.entityTitle}</div>
                      <div style={{ fontSize: '0.73rem', color: '#64748B' }}>{r.urlPath} ({r.entityType})</div>
                    </td>
                    <td><span className="admin-badge admin-badge-primary">{r.status}</span></td>
                    <td style={{ fontWeight: 800 }}>{r.overallScore ?? 'N/A'}</td>
                    <td style={{ fontSize: '0.78rem' }}>
                      <span style={{ color: '#15803D' }}>✓ {r.passedChecks}</span> ·{' '}
                      <span style={{ color: '#D97706' }}>⚠ {r.warningChecks}</span> ·{' '}
                      <span style={{ color: '#DC2626' }}>✕ {r.failedChecks}</span>
                    </td>
                    <td style={{ fontSize: '0.8rem' }}>{r.analyzedByName || 'System'}</td>
                    <td style={{ fontSize: '0.76rem', color: '#64748B' }}>{new Date(r.createdAt).toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* TAB 2: GLOBAL METADATA & CONTENT-TYPE TEMPLATES */}
      {/* ==================================================================== */}
      {activeTab === 'meta' && (
        <div className="admin-card" style={{ maxWidth: '820px', padding: '1.5rem' }}>
          <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: '#111827', marginBottom: '0.5rem' }}>
            Site-Wide Meta Tags &amp; Fallbacks
          </h3>
          <p style={{ fontSize: '0.82rem', color: '#6B7280', marginBottom: '1.5rem' }}>
            Global fallback values applied when a specific page or article does not have custom SEO metadata.
          </p>

          {metaFeedback && (
            <div style={{
              padding: '0.75rem',
              borderRadius: 6,
              marginBottom: '1rem',
              fontSize: '0.85rem',
              backgroundColor: metaFeedback.includes('success') ? '#DCFCE7' : '#FEE2E2',
              color: metaFeedback.includes('success') ? '#15803D' : '#B91C1C'
            }}>
              {metaFeedback}
            </div>
          )}

          <form onSubmit={handleSaveMetadata}>
            <div className="admin-form-group">
              <label className="admin-label">Global Default Meta Title</label>
              <input
                type="text"
                required
                value={metaTitle}
                onChange={(e) => setMetaTitle(e.target.value)}
                className="admin-input"
              />
              <span style={{ fontSize: '0.75rem', color: '#6B7280' }}>
                Length: {metaTitle.length} / 60 characters
              </span>
            </div>

            <div className="admin-form-group">
              <label className="admin-label">Global Default Meta Description</label>
              <textarea
                rows={3}
                required
                value={metaDesc}
                onChange={(e) => setMetaDesc(e.target.value)}
                className="admin-textarea"
              />
              <span style={{ fontSize: '0.75rem', color: '#6B7280' }}>
                Length: {metaDesc.length} / 160 characters
              </span>
            </div>

            <div className="admin-form-group">
              <label className="admin-label">Primary Brand Focus Keywords</label>
              <input
                type="text"
                value={focusKeyword}
                onChange={(e) => setFocusKeyword(e.target.value)}
                className="admin-input"
                placeholder="automatic boom barrier, tire killers, parking management system..."
              />
            </div>

            <div className="admin-form-group">
              <label className="admin-label">Authoritative Canonical Domain</label>
              <input
                type="text"
                value={canonicalUrl}
                onChange={(e) => setCanonicalUrl(e.target.value)}
                className="admin-input"
              />
            </div>

            <div className="admin-form-group">
              <label className="admin-label">Default Social Share / OpenGraph Image URL</label>
              <input
                type="text"
                value={ogImage}
                onChange={(e) => setOgImage(e.target.value)}
                className="admin-input"
              />
            </div>

            <button
              type="submit"
              disabled={savingMeta}
              className="admin-btn admin-btn-primary"
            >
              {savingMeta ? 'Saving...' : 'Save Global SEO Settings'}
            </button>
          </form>

          {globalTemplates && (
            <div style={{ marginTop: '2rem', paddingTop: '1.5rem', borderTop: '1px solid #E2E8F0' }}>
              <h3 style={{ fontSize: '1.05rem', fontWeight: 800, marginBottom: '0.4rem' }}>
                Content-Type Default SEO Templates
              </h3>
              <p style={{ fontSize: '0.8rem', color: '#64748B', marginBottom: '1rem' }}>
                Configure default title patterns, indexing rules, and Schema types separately for Pages, Blogs, Products, Events, and Categories.
              </p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                {Object.entries(globalTemplates.perType || {}).map(([typeKey, cfg]: [string, any]) => (
                  <div key={typeKey} style={{ padding: '0.85rem', backgroundColor: '#F8FAFC', borderRadius: 8, border: '1px solid #E2E8F0' }}>
                    <div style={{ fontWeight: 800, fontSize: '0.84rem', textTransform: 'uppercase', color: '#01358b', marginBottom: '0.5rem' }}>
                      {typeKey.replace('_', ' ')}
                    </div>
                    <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr auto', gap: '0.65rem', alignItems: 'center' }}>
                      <input
                        type="text"
                        className="admin-input"
                        value={cfg.titleTemplate || ''}
                        onChange={(e) =>
                          setGlobalTemplates({
                            ...globalTemplates,
                            perType: {
                              ...globalTemplates.perType,
                              [typeKey]: { ...cfg, titleTemplate: e.target.value },
                            },
                          })
                        }
                        placeholder="%title% | Neptune Automatic"
                      />
                      <select
                        className="admin-select"
                        value={cfg.defaultSchemaType || 'WebPage'}
                        onChange={(e) =>
                          setGlobalTemplates({
                            ...globalTemplates,
                            perType: {
                              ...globalTemplates.perType,
                              [typeKey]: { ...cfg, defaultSchemaType: e.target.value },
                            },
                          })
                        }
                      >
                        <option value="WebPage">WebPage</option>
                        <option value="BlogPosting">BlogPosting</option>
                        <option value="Article">Article</option>
                        <option value="Product">Product</option>
                        <option value="Event">Event</option>
                        <option value="BreadcrumbList">BreadcrumbList</option>
                        <option value="Person">Person</option>
                      </select>
                      <label style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.78rem', fontWeight: 600 }}>
                        <input
                          type="checkbox"
                          checked={cfg.defaultRobotsIndex !== false}
                          onChange={(e) =>
                            setGlobalTemplates({
                              ...globalTemplates,
                              perType: {
                                ...globalTemplates.perType,
                                [typeKey]: { ...cfg, defaultRobotsIndex: e.target.checked },
                              },
                            })
                          }
                        />
                        Indexable
                      </label>
                    </div>
                  </div>
                ))}
              </div>
              <button
                type="button"
                disabled={savingTemplates}
                onClick={handleSaveGlobalTemplates}
                className="admin-btn admin-btn-primary"
                style={{ marginTop: '1rem' }}
              >
                {savingTemplates ? 'Saving Templates...' : 'Save Content-Type SEO Templates'}
              </button>
            </div>
          )}
        </div>
      )}

      {/* ==================================================================== */}
      {/* TAB 3: URL REDIRECTS */}
      {/* ==================================================================== */}
      {activeTab === 'redirects' && (
        <div>
          {/* Add Redirect Card */}
          <div className="admin-card" style={{ marginBottom: '1.5rem', padding: '1.25rem' }}>
            <h4 style={{ fontSize: '0.95rem', fontWeight: 700, color: '#111827', margin: '0 0 0.85rem 0' }}>
              Create Permanent / Temporary URL Redirect
            </h4>
            <form onSubmit={handleAddRedirect} style={{ display: 'grid', gridTemplateColumns: '2fr 2fr 1fr auto', gap: '0.75rem', alignItems: 'end' }}>
              <div>
                <label className="admin-label" style={{ fontSize: '0.78rem' }}>Source Path (Old URL)</label>
                <input
                  type="text"
                  required
                  placeholder="/old-product-name"
                  value={sourceUrl}
                  onChange={(e) => setSourceUrl(e.target.value)}
                  className="admin-input"
                />
              </div>

              <div>
                <label className="admin-label" style={{ fontSize: '0.78rem' }}>Target Path (New Destination)</label>
                <input
                  type="text"
                  required
                  placeholder="/products/solutions/new-name"
                  value={targetUrl}
                  onChange={(e) => setTargetUrl(e.target.value)}
                  className="admin-input"
                />
              </div>

              <div>
                <label className="admin-label" style={{ fontSize: '0.78rem' }}>Status Code</label>
                <select
                  value={statusCode}
                  onChange={(e) => setStatusCode(Number(e.target.value))}
                  className="admin-select"
                >
                  <option value={301}>301 Permanent</option>
                  <option value={302}>302 Temporary</option>
                  <option value={307}>307 Temporary</option>
                  <option value={308}>308 Permanent</option>
                </select>
              </div>

              <button
                type="submit"
                disabled={addingRedirect}
                className="admin-btn admin-btn-primary"
                style={{ height: '38px', whiteSpace: 'nowrap' }}
              >
                {addingRedirect ? 'Adding...' : '+ Add Redirect'}
              </button>
            </form>
          </div>

          {/* Redirects Table */}
          <div className="admin-table-container">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Old Source Path</th>
                  <th>New Destination</th>
                  <th>Type</th>
                  <th>Hits</th>
                  <th>Created</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {redirects.length === 0 ? (
                  <tr>
                    <td colSpan={6} style={{ textAlign: 'center', padding: '3rem', color: '#9CA3AF' }}>
                      No redirects created yet.
                    </td>
                  </tr>
                ) : (
                  redirects.map((red) => (
                    <tr key={red.id}>
                      <td style={{ fontFamily: 'monospace', fontWeight: 600, color: '#DC2626' }}>
                        {red.sourceUrl}
                      </td>
                      <td style={{ fontFamily: 'monospace', color: '#15803D' }}>
                        → {red.targetUrl}
                      </td>
                      <td>
                        <span className="admin-badge admin-badge-primary">
                          {red.statusCode}
                        </span>
                      </td>
                      <td style={{ fontSize: '0.82rem', color: '#374151' }}>
                        {red.hits} visits
                      </td>
                      <td style={{ fontSize: '0.78rem', color: '#6B7280' }}>
                        {new Date(red.createdAt).toLocaleDateString()}
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <button
                          onClick={() => handleDeleteRedirect(red.id)}
                          className="admin-btn admin-btn-danger admin-btn-sm"
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* TAB 4: SITEMAP & ROBOTS */}
      {/* ==================================================================== */}
      {activeTab === 'sitemap' && (
        <div>
          {crawlMsg && (
            <div
              style={{
                padding: '0.8rem 1rem',
                borderRadius: 8,
                marginBottom: '1.25rem',
                fontSize: '0.84rem',
                fontWeight: 600,
                backgroundColor: crawlMsg.type === 'success' ? '#DCFCE7' : '#FEF2F2',
                border: `1px solid ${crawlMsg.type === 'success' ? '#86EFAC' : '#FCA5A5'}`,
                color: crawlMsg.type === 'success' ? '#15803D' : '#B91C1C',
              }}
            >
              {crawlMsg.text}
            </div>
          )}

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
            {/* XML SITEMAP EDITOR & UPLOAD */}
            <div className="admin-card" style={{ padding: '1.5rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem', marginBottom: '0.5rem' }}>
                <h3 style={{ fontSize: '1.05rem', fontWeight: 700, color: '#111827', margin: 0 }}>
                  XML Sitemap Editor &amp; Upload
                </h3>
                <span className={`admin-badge ${sitemapMode === 'custom' ? 'admin-badge-warning' : 'admin-badge-success'}`}>
                  {sitemapMode === 'custom' ? 'Custom Uploaded / Edited' : `Auto-Generated (${sitemapUrlCount} URLs)`}
                </span>
              </div>
              <p style={{ fontSize: '0.8rem', color: '#6B7280', margin: '0 0 0.85rem 0' }}>
                Edit raw XML directly or upload a custom <code>sitemap.xml</code> file served live at <code>/sitemap.xml</code>.
              </p>

              <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '0.85rem' }}>
                <label className="admin-btn admin-btn-secondary admin-btn-sm" style={{ cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
                  <span>Upload .xml File</span>
                  <input
                    type="file"
                    accept=".xml,text/xml,application/xml"
                    onChange={(e) => handleUploadCrawlFile('sitemap', e)}
                    style={{ display: 'none' }}
                  />
                </label>

                <button
                  type="button"
                  onClick={() => setSitemapDraft(sitemapAutoPreview)}
                  className="admin-btn admin-btn-secondary admin-btn-sm"
                >
                  Load Auto-Generated XML
                </button>

                <button
                  type="button"
                  onClick={() => handleDownloadCrawlFile('sitemap')}
                  className="admin-btn admin-btn-secondary admin-btn-sm"
                >
                  Download .xml
                </button>

                <Link
                  href="/sitemap.xml"
                  target="_blank"
                  className="admin-btn admin-btn-secondary admin-btn-sm"
                  style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem', textDecoration: 'none' }}
                >
                  Open Live ↗
                </Link>
              </div>

              <textarea
                value={sitemapDraft}
                onChange={(e) => setSitemapDraft(e.target.value)}
                rows={18}
                spellCheck={false}
                placeholder='<?xml version="1.0" encoding="UTF-8"?>...'
                className="admin-input"
                style={{
                  fontFamily: 'monospace',
                  fontSize: '0.76rem',
                  lineHeight: 1.45,
                  backgroundColor: '#0F172A',
                  color: '#E2E8F0',
                  borderColor: '#334155',
                  resize: 'vertical',
                  marginBottom: '0.9rem',
                }}
              />

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  onClick={() => handleSaveCrawlFile('sitemap')}
                  disabled={savingCrawl !== null}
                  className="admin-btn admin-btn-primary"
                >
                  {savingCrawl === 'sitemap' ? 'Publishing...' : 'Save & Publish Sitemap.xml'}
                </button>
                {sitemapMode === 'custom' && (
                  <button
                    type="button"
                    onClick={() => handleResetCrawlFile('sitemap')}
                    disabled={savingCrawl !== null}
                    className="admin-btn admin-btn-secondary admin-btn-sm"
                    style={{ color: '#DC2626', borderColor: '#FCA5A5' }}
                  >
                    Reset to Auto-Generated
                  </button>
                )}
              </div>
            </div>

            {/* ROBOTS.TXT EDITOR & UPLOAD */}
            <div className="admin-card" style={{ padding: '1.5rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem', marginBottom: '0.5rem' }}>
                <h3 style={{ fontSize: '1.05rem', fontWeight: 700, color: '#111827', margin: 0 }}>
                  Robots.txt Editor &amp; Upload
                </h3>
                <span className={`admin-badge ${robotsMode === 'custom' ? 'admin-badge-warning' : 'admin-badge-success'}`}>
                  {robotsMode === 'custom' ? 'Custom Uploaded / Edited' : 'Auto-Generated + AI Protected'}
                </span>
              </div>
              <p style={{ fontSize: '0.8rem', color: '#6B7280', margin: '0 0 0.85rem 0' }}>
                Edit crawler and AI bot directives directly or upload a <code>robots.txt</code> file served live at <code>/robots.txt</code>.
              </p>

              <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '0.85rem' }}>
                <label className="admin-btn admin-btn-secondary admin-btn-sm" style={{ cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
                  <span>Upload .txt File</span>
                  <input
                    type="file"
                    accept=".txt,text/plain"
                    onChange={(e) => handleUploadCrawlFile('robots', e)}
                    style={{ display: 'none' }}
                  />
                </label>

                <button
                  type="button"
                  onClick={() => setRobotsDraft(robotsAutoPreview)}
                  className="admin-btn admin-btn-secondary admin-btn-sm"
                >
                  Load Default Protected Rules
                </button>

                <button
                  type="button"
                  onClick={() => handleDownloadCrawlFile('robots')}
                  className="admin-btn admin-btn-secondary admin-btn-sm"
                >
                  Download .txt
                </button>

                <Link
                  href="/robots.txt"
                  target="_blank"
                  className="admin-btn admin-btn-secondary admin-btn-sm"
                  style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem', textDecoration: 'none' }}
                >
                  Open Live ↗
                </Link>
              </div>

              <textarea
                value={robotsDraft}
                onChange={(e) => setRobotsDraft(e.target.value)}
                rows={18}
                spellCheck={false}
                placeholder={'User-agent: *\nAllow: /\nDisallow: /admin/\nDisallow: /api/'}
                className="admin-input"
                style={{
                  fontFamily: 'monospace',
                  fontSize: '0.76rem',
                  lineHeight: 1.45,
                  backgroundColor: '#0F172A',
                  color: '#E2E8F0',
                  borderColor: '#334155',
                  resize: 'vertical',
                  marginBottom: '0.9rem',
                }}
              />

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  onClick={() => handleSaveCrawlFile('robots')}
                  disabled={savingCrawl !== null}
                  className="admin-btn admin-btn-primary"
                >
                  {savingCrawl === 'robots' ? 'Publishing...' : 'Save & Publish Robots.txt'}
                </button>
                {robotsMode === 'custom' && (
                  <button
                    type="button"
                    onClick={() => handleResetCrawlFile('robots')}
                    disabled={savingCrawl !== null}
                    className="admin-btn admin-btn-secondary admin-btn-sm"
                    style={{ color: '#DC2626', borderColor: '#FCA5A5' }}
                  >
                    Reset to Auto-Generated
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
      {/* ==================================================================== */}
      {/* TAB 5: LLMS.TXT & AI DISCOVERABILITY */}
      {/* ==================================================================== */}
      {activeTab === 'llms' && <LlmsTxtManagerPanel />}

      {/* Issue Inspector & Inline ALT / Internal Link Fixer Modal */}
      {inspectRow && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(15, 23, 42, 0.55)', zIndex: 1000, overflowY: 'auto', padding: '2rem 1rem' }}>
          <div style={{ maxWidth: 780, margin: '0 auto', backgroundColor: '#fff', borderRadius: 12, padding: '1.5rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #E2E8F0', paddingBottom: '0.75rem', marginBottom: '1rem' }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 800 }}>SEO Issues &amp; Quick Fixes: {inspectRow.title}</h3>
                <div style={{ fontSize: '0.78rem', color: '#64748B' }}>{inspectRow.url} · Score: {inspectRow.overallScore ?? 'N/A'} ({inspectRow.classification})</div>
              </div>
              <button onClick={() => setInspectRow(null)} className="admin-btn admin-btn-secondary admin-btn-sm">Close</button>
            </div>

            {/* Direct Image ALT Fixer */}
            {inspectRow.imagesMissingAlt && inspectRow.imagesMissingAlt.length > 0 && (
              <div style={{ marginBottom: '1.25rem', padding: '1rem', backgroundColor: '#FFF7ED', border: '1px solid #FDBA74', borderRadius: 8 }}>
                <h4 style={{ margin: '0 0 0.5rem 0', fontSize: '0.9rem', fontWeight: 800, color: '#9A3412' }}>
                  Images Missing ALT Text ({inspectRow.imagesMissingAlt.length})
                </h4>
                {inspectRow.imagesMissingAlt.map((img) => (
                  <div key={img.src} style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', marginBottom: '0.5rem', flexWrap: 'wrap' }}>
                    <span style={{ fontSize: '0.75rem', fontFamily: 'monospace', maxWidth: 320, wordBreak: 'break-all' }}>
                      {img.src}
                    </span>
                    <input
                      type="text"
                      className="admin-input"
                      placeholder="Enter accurate descriptive ALT text..."
                      value={altEdits[img.src] || ''}
                      onChange={(e) => setAltEdits({ ...altEdits, [img.src]: e.target.value })}
                      style={{ flex: 1 }}
                    />
                    <button
                      type="button"
                      disabled={fixingAltSrc === img.src || !(altEdits[img.src] || '').trim()}
                      onClick={() => handleFixAlt(img.src)}
                      className="admin-btn admin-btn-primary admin-btn-sm"
                    >
                      {fixingAltSrc === img.src ? 'Saving...' : 'Save ALT'}
                    </button>
                  </div>
                ))}
              </div>
            )}

            {/* Internal Link Recommendations */}
            <div style={{ marginBottom: '1.25rem', padding: '1rem', backgroundColor: '#EFF6FF', border: '1px solid #BFDBFE', borderRadius: 8 }}>
              <h4 style={{ margin: '0 0 0.5rem 0', fontSize: '0.9rem', fontWeight: 800, color: '#1E40AF' }}>
                Recommended Internal Links (Published Live Routes)
              </h4>
              {loadingLinks ? (
                <div style={{ fontSize: '0.8rem', color: '#64748B' }}>Finding relevant internal pages...</div>
              ) : linkSuggestions.length === 0 ? (
                <div style={{ fontSize: '0.8rem', color: '#64748B' }}>No related suggestions matched.</div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                  {linkSuggestions.map((s) => (
                    <div key={s.url} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.8rem', backgroundColor: '#fff', padding: '0.45rem 0.65rem', borderRadius: 6 }}>
                      <span><strong>[{s.type}]</strong> {s.title} — <code style={{ color: '#01358b' }}>{s.url}</code></span>
                      <button
                        type="button"
                        onClick={() => navigator.clipboard?.writeText(`<a href="${s.url}">${s.title}</a>`)}
                        className="admin-btn admin-btn-secondary admin-btn-sm"
                      >
                        Copy Link HTML
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Flagged Checks List */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', maxHeight: 300, overflowY: 'auto' }}>
              {(inspectRow.checks || []).map((c: any) => (
                <div key={c.id} style={{ padding: '0.65rem', border: '1px solid #E2E8F0', borderRadius: 6, fontSize: '0.82rem' }}>
                  <div style={{ fontWeight: 700, color: c.status === 'failed' ? '#DC2626' : '#B45309' }}>
                    [{c.severity?.toUpperCase() || c.status}] {c.name}
                  </div>
                  <div style={{ color: '#475569', marginTop: '0.2rem' }}>{c.recommendation}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
