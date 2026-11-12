'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { adminFetch } from '@/lib/adminApi';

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
  overallScore: number;
  classification: string;
  color: string;
  passedChecks: number;
  warningChecks: number;
  failedChecks: number;
  wordCount: number;
  readabilityScore: number;
  focusKeyword: string;
  hasSchema: boolean;
  schemaType: string;
  updatedAt: string;
}

export default function AdminSeoPage() {
  const [activeTab, setActiveTab] = useState<'audit' | 'meta' | 'redirects' | 'sitemap'>('audit');
  const [redirects, setRedirects] = useState<RedirectItem[]>([]);
  const [loading, setLoading] = useState(true);

  // Bulk Audit State
  const [auditData, setAuditData] = useState<{ summary?: any; items?: AuditRow[] }>({});
  const [auditLoading, setAuditLoading] = useState(false);
  const [auditFilter, setAuditFilter] = useState<'all' | 'critical' | 'needs_work' | 'good' | 'missing_schema'>('all');
  const [auditTypeFilter, setAuditTypeFilter] = useState<string>('all');
  const [auditSearch, setAuditSearch] = useState('');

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

  useEffect(() => {
    fetchSeoData();
    fetchAuditData();
  }, []);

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
      r.overallScore,
      `"${r.classification}"`,
      r.passedChecks,
      r.warningChecks,
      r.failedChecks,
      `"${r.focusKeyword}"`,
      `"${r.schemaType}"`,
      r.readabilityScore,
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
    if (auditFilter === 'critical' && item.overallScore >= 40) return false;
    if (auditFilter === 'needs_work' && item.overallScore >= 80) return false;
    if (auditFilter === 'good' && item.overallScore < 80) return false;
    if (auditFilter === 'missing_schema' && item.hasSchema) return false;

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
                {auditLoading ? 'Scanning...' : '🔄 Re-scan All Content'}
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
      </div>

      {/* ==================================================================== */}
      {/* TAB 1: BULK ON-PAGE SEO AUDIT */}
      {/* ==================================================================== */}
      {activeTab === 'audit' && (
        <div>
          {/* Audit KPI Cards */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '1rem', marginBottom: '1.5rem' }}>
            <div className="admin-card" style={{ padding: '1.25rem', borderLeft: '4px solid #01358b' }}>
              <div style={{ fontSize: '0.75rem', color: '#64748B', fontWeight: 600, textTransform: 'uppercase' }}>
                Average Site SEO Score
              </div>
              <div style={{ fontSize: '1.85rem', fontWeight: 800, color: '#0F172A', marginTop: '0.25rem' }}>
                {summary.avgScore ?? '—'} <span style={{ fontSize: '0.9rem', color: '#94A3B8' }}>/ 100</span>
              </div>
              <div style={{ fontSize: '0.75rem', color: '#059669', fontWeight: 600, marginTop: '0.2rem' }}>
                Across {summary.totalAudited ?? 0} published URLs
              </div>
            </div>

            <div className="admin-card" style={{ padding: '1.25rem', borderLeft: '4px solid #10B981' }}>
              <div style={{ fontSize: '0.75rem', color: '#64748B', fontWeight: 600, textTransform: 'uppercase' }}>
                Good &amp; Excellent (80+)
              </div>
              <div style={{ fontSize: '1.85rem', fontWeight: 800, color: '#10B981', marginTop: '0.25rem' }}>
                {(summary.excellent || 0) + (summary.good || 0)}
              </div>
              <div style={{ fontSize: '0.75rem', color: '#64748B', marginTop: '0.2rem' }}>
                Fully optimized pages &amp; products
              </div>
            </div>

            <div className="admin-card" style={{ padding: '1.25rem', borderLeft: '4px solid #D97706' }}>
              <div style={{ fontSize: '0.75rem', color: '#64748B', fontWeight: 600, textTransform: 'uppercase' }}>
                Needs Work (60–79)
              </div>
              <div style={{ fontSize: '1.85rem', fontWeight: 800, color: '#D97706', marginTop: '0.25rem' }}>
                {summary.needsImprovement || 0}
              </div>
              <div style={{ fontSize: '0.75rem', color: '#64748B', marginTop: '0.2rem' }}>
                Missing keyword in titles or meta
              </div>
            </div>

            <div className="admin-card" style={{ padding: '1.25rem', borderLeft: '4px solid #DC2626' }}>
              <div style={{ fontSize: '0.75rem', color: '#64748B', fontWeight: 600, textTransform: 'uppercase' }}>
                Critical Attention (&lt;60)
              </div>
              <div style={{ fontSize: '1.85rem', fontWeight: 800, color: '#DC2626', marginTop: '0.25rem' }}>
                {(summary.poor || 0) + (summary.critical || 0)}
              </div>
              <div style={{ fontSize: '0.75rem', color: '#64748B', marginTop: '0.2rem' }}>
                Needs immediate SEO overhaul
              </div>
            </div>

            <div className="admin-card" style={{ padding: '1.25rem', borderLeft: '4px solid #7C3AED' }}>
              <div style={{ fontSize: '0.75rem', color: '#64748B', fontWeight: 600, textTransform: 'uppercase' }}>
                Missing Schema Markup
              </div>
              <div style={{ fontSize: '1.85rem', fontWeight: 800, color: '#7C3AED', marginTop: '0.25rem' }}>
                {summary.missingSchemaCount || 0}
              </div>
              <div style={{ fontSize: '0.75rem', color: '#64748B', marginTop: '0.2rem' }}>
                No JSON-LD snippet configured
              </div>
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
                  { key: 'all', label: 'All Items' },
                  { key: 'critical', label: '🚨 Critical (<40)' },
                  { key: 'needs_work', label: '⚠️ Needs Work (<80)' },
                  { key: 'good', label: '✅ Good (80+)' },
                  { key: 'missing_schema', label: '🏷️ Missing Schema' },
                ].map((f) => (
                  <button
                    key={f.key}
                    onClick={() => setAuditFilter(f.key as any)}
                    style={{
                      padding: '0.45rem 0.75rem',
                      borderRadius: 6,
                      fontSize: '0.78rem',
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
                            {item.overallScore}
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
                      <td style={{ fontSize: '0.8rem', fontWeight: 600, color: item.readabilityScore >= 60 ? '#15803D' : '#D97706' }}>
                        {item.readabilityScore} / 100
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <Link
                          href={
                            item.type === 'product'
                              ? '/admin/products'
                              : item.type === 'post'
                              ? '/admin/posts'
                              : item.type === 'page'
                              ? '/admin/pages'
                              : '/admin/categories'
                          }
                          className="admin-btn admin-btn-secondary admin-btn-sm"
                        >
                          Optimize →
                        </Link>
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
      {/* TAB 2: GLOBAL METADATA */}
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
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1.5rem' }}>
          <div className="admin-card" style={{ padding: '1.5rem' }}>
            <h3 style={{ fontSize: '1.05rem', fontWeight: 700, color: '#111827', margin: '0 0 0.5rem 0' }}>
              XML Sitemap Status
            </h3>
            <p style={{ fontSize: '0.82rem', color: '#6B7280', margin: '0 0 1.25rem 0' }}>
              Dynamic XML sitemap auto-generated from database pages, products, categories, and published articles.
            </p>

            <div style={{ backgroundColor: '#F9FAFB', border: '1px solid #E5E7EB', borderRadius: 8, padding: '1rem', marginBottom: '1.25rem' }}>
              <div style={{ fontSize: '0.85rem', fontWeight: 600, color: '#111827', marginBottom: '0.35rem' }}>
                Public Sitemap Endpoint:
              </div>
              <code style={{ fontSize: '0.82rem', color: '#01358b' }}>
                https://www.neptuneautomatic.com/sitemap.xml
              </code>
            </div>

            <Link
              href="/sitemap.xml"
              target="_blank"
              className="admin-btn admin-btn-secondary"
              style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}
            >
              Open Live Sitemap.xml ↗
            </Link>
          </div>

          <div className="admin-card" style={{ padding: '1.5rem' }}>
            <h3 style={{ fontSize: '1.05rem', fontWeight: 700, color: '#111827', margin: '0 0 0.5rem 0' }}>
              Robots.txt Directives
            </h3>
            <p style={{ fontSize: '0.82rem', color: '#6B7280', margin: '0 0 1.25rem 0' }}>
              Instructions delivered to Googlebot, Bingbot, and other web crawlers.
            </p>

            <div style={{ backgroundColor: '#F9FAFB', border: '1px solid #E5E7EB', borderRadius: 8, padding: '1rem', marginBottom: '1.25rem' }}>
              <pre style={{ margin: 0, fontSize: '0.78rem', color: '#374151', fontFamily: 'monospace', lineHeight: 1.5 }}>
{`User-agent: *
Allow: /
Disallow: /admin/
Disallow: /api/

Sitemap: https://www.neptuneautomatic.com/sitemap.xml`}
              </pre>
            </div>

            <Link
              href="/robots.txt"
              target="_blank"
              className="admin-btn admin-btn-secondary"
              style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}
            >
              Open Live Robots.txt ↗
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
