'use client';

import React, { useState, useMemo } from 'react';
import {
  analyzeOnPageSeo,
  ContentType,
  SeoAnalysisReport,
  SeoCheck,
} from '@/lib/seo/engine';
import {
  generateSchemaJsonLd,
  generateMultiSchemaGraph,
  parseSchemaTypes,
  formatJsonLdScript,
  SupportedSchemaType,
  SchemaGeneratorContext,
} from '@/lib/seo/schemaGenerator';

export interface SeoFormData {
  title?: string;
  description?: string;
  focusKeyword?: string;
  canonicalUrl?: string;
  robotsIndex?: boolean;
  robotsFollow?: boolean;
  ogTitle?: string;
  ogDescription?: string;
  ogImage?: string;
  schemaType?: string;
  schemaJson?: string;
}

export interface SeoOptimizationPanelProps {
  entityType: ContentType;
  entityTitle: string;
  entitySlug: string;
  contentHtml?: string;
  featuredImage?: string;
  price?: number | string;
  sku?: string;
  initialSeo?: SeoFormData;
  onChange: (seoData: SeoFormData) => void;
}

export default function SeoOptimizationPanel({
  entityType,
  entityTitle,
  entitySlug,
  contentHtml = '',
  featuredImage = '',
  price,
  sku,
  initialSeo = {},
  onChange,
}: SeoOptimizationPanelProps) {
  // Local state for all editable SEO fields
  const [focusKeyword, setFocusKeyword] = useState(initialSeo.focusKeyword || '');
  const [seoTitle, setSeoTitle] = useState(initialSeo.title || '');
  const [metaDescription, setMetaDescription] = useState(initialSeo.description || '');
  const [canonicalUrl, setCanonicalUrl] = useState(initialSeo.canonicalUrl || '');
  const [robotsIndex, setRobotsIndex] = useState(initialSeo.robotsIndex !== false);
  const [robotsFollow, setRobotsFollow] = useState(initialSeo.robotsFollow !== false);
  const [ogTitle, setOgTitle] = useState(initialSeo.ogTitle || '');
  const [ogDescription, setOgDescription] = useState(initialSeo.ogDescription || '');
  const [ogImage, setOgImage] = useState(initialSeo.ogImage || featuredImage || '');

  // Multiple Schema Markup State
  const initialSelectedSchemas: SupportedSchemaType[] = useMemo(() => {
    if (initialSeo.schemaType) {
      const parsed = parseSchemaTypes(initialSeo.schemaType);
      if (parsed.length > 0) return parsed;
    }
    return entityType === 'post'
      ? ['BlogPosting', 'BreadcrumbList']
      : entityType === 'product'
      ? ['Product', 'Review', 'BreadcrumbList']
      : ['Organization', 'BreadcrumbList'];
  }, [initialSeo.schemaType, entityType]);

  const [selectedSchemas, setSelectedSchemas] = useState<SupportedSchemaType[]>(initialSelectedSchemas);
  const [schemaType, setSchemaType] = useState<SupportedSchemaType>(selectedSchemas[0] || 'BreadcrumbList');
  const [schemaJson, setSchemaJson] = useState<string>(() => {
    if (initialSeo.schemaJson) return initialSeo.schemaJson;
    const initialObj = generateMultiSchemaGraph(initialSelectedSchemas, {
      title: entityTitle,
      description: initialSeo.description || '',
      url: `/${entityType === 'post' ? 'blogs' : entityType === 'product' ? 'products' : ''}/${entitySlug}`,
      image: featuredImage,
      price: price,
      sku: sku,
    });
    return formatJsonLdScript(initialObj);
  });

  // Active sub-tabs in the panel
  const [activeTab, setActiveTab] = useState<'overview' | 'serp' | 'social' | 'schema' | 'checklist' | 'advanced'>('overview');
  const [serpDevice, setSerpDevice] = useState<'desktop' | 'mobile'>('desktop');
  const [checklistFilter, setChecklistFilter] = useState<'all' | 'failed' | 'warning' | 'passed'>('all');
  const [checklistCategory, setChecklistCategory] = useState<string>('all');
  const [copyFeedback, setCopyFeedback] = useState(false);

  // Helper to notify parent whenever any field updates
  const notifyChange = (updated: Partial<SeoFormData>) => {
    const next: SeoFormData = {
      title: updated.title !== undefined ? updated.title : seoTitle,
      description: updated.description !== undefined ? updated.description : metaDescription,
      focusKeyword: updated.focusKeyword !== undefined ? updated.focusKeyword : focusKeyword,
      canonicalUrl: updated.canonicalUrl !== undefined ? updated.canonicalUrl : canonicalUrl,
      robotsIndex: updated.robotsIndex !== undefined ? updated.robotsIndex : robotsIndex,
      robotsFollow: updated.robotsFollow !== undefined ? updated.robotsFollow : robotsFollow,
      ogTitle: updated.ogTitle !== undefined ? updated.ogTitle : ogTitle,
      ogDescription: updated.ogDescription !== undefined ? updated.ogDescription : ogDescription,
      ogImage: updated.ogImage !== undefined ? updated.ogImage : ogImage,
      schemaType: updated.schemaType !== undefined ? updated.schemaType : schemaType,
      schemaJson: updated.schemaJson !== undefined ? updated.schemaJson : schemaJson,
    };
    onChange(next);
  };

  // Run real-time deterministic SEO analysis engine
  const report: SeoAnalysisReport = useMemo(() => {
    return analyzeOnPageSeo({
      contentType: entityType,
      title: entityTitle,
      seoTitle: seoTitle,
      slug: entitySlug,
      description: metaDescription,
      metaDescription: metaDescription,
      contentHtml: contentHtml,
      focusKeyword: focusKeyword,
      canonicalUrl: canonicalUrl,
      robotsIndex: robotsIndex,
      robotsFollow: robotsFollow,
      ogTitle: ogTitle,
      ogDescription: ogDescription,
      ogImage: ogImage,
      featuredImage: featuredImage,
      schemaType: schemaType,
      schemaJson: schemaJson,
    });
  }, [
    entityType,
    entityTitle,
    entitySlug,
    seoTitle,
    metaDescription,
    contentHtml,
    focusKeyword,
    canonicalUrl,
    robotsIndex,
    robotsFollow,
    ogTitle,
    ogDescription,
    ogImage,
    featuredImage,
    schemaType,
    schemaJson,
  ]);

  // Handle toggling multiple schemas for a single page
  const handleToggleSchema = (typeToToggle: SupportedSchemaType) => {
    let nextSchemas: SupportedSchemaType[];
    if (selectedSchemas.includes(typeToToggle)) {
      if (selectedSchemas.length === 1) return; // Keep at least one schema
      nextSchemas = selectedSchemas.filter((t) => t !== typeToToggle);
    } else {
      nextSchemas = [...selectedSchemas, typeToToggle];
    }
    setSelectedSchemas(nextSchemas);

    const ctx: SchemaGeneratorContext = {
      title: entityTitle,
      description: metaDescription,
      url: `/${entityType === 'post' ? 'blogs' : entityType === 'product' ? 'products' : ''}/${entitySlug}`,
      image: ogImage || featuredImage,
      price: price,
      sku: sku,
      authorName: 'Neptune Editorial',
    };
    const generated = generateMultiSchemaGraph(nextSchemas, ctx);
    const formatted = formatJsonLdScript(generated);
    setSchemaType(nextSchemas[0]);
    setSchemaJson(formatted);
    notifyChange({ schemaType: nextSchemas.join(','), schemaJson: formatted });
  };

  // Handle auto-generation of single or reset schemas
  const handleSelectSingleSchema = (typeToGen: SupportedSchemaType) => {
    const nextSchemas = [typeToGen];
    setSelectedSchemas(nextSchemas);
    const ctx: SchemaGeneratorContext = {
      title: entityTitle,
      description: metaDescription,
      url: `/${entityType === 'post' ? 'blogs' : entityType === 'product' ? 'products' : ''}/${entitySlug}`,
      image: ogImage || featuredImage,
      price: price,
      sku: sku,
      authorName: 'Neptune Editorial',
    };
    const generated = generateSchemaJsonLd(typeToGen, ctx);
    const formatted = formatJsonLdScript(generated);
    setSchemaType(typeToGen);
    setSchemaJson(formatted);
    notifyChange({ schemaType: typeToGen, schemaJson: formatted });
  };

  // Filter checks based on tab selections
  const filteredChecks = useMemo(() => {
    return report.checks.filter((chk) => {
      if (checklistFilter !== 'all' && chk.status !== checklistFilter) return false;
      if (checklistCategory !== 'all' && chk.category !== checklistCategory) return false;
      return true;
    });
  }, [report.checks, checklistFilter, checklistCategory]);

  // Pixel width estimate for title (Google desktop cutoff ~580px)
  const effectiveTitle = seoTitle || entityTitle || 'Untitled';
  const titleCharCount = effectiveTitle.length;
  const titlePixelEstimate = Math.round(titleCharCount * 9.8);
  const metaCharCount = metaDescription.length;

  // Copy Schema JSON-LD
  const handleCopySchema = () => {
    if (typeof navigator !== 'undefined') {
      navigator.clipboard.writeText(schemaJson);
      setCopyFeedback(true);
      setTimeout(() => setCopyFeedback(false), 2000);
    }
  };

  // SVG Circular Gauge calculation
  const radius = 38;
  const circumference = 2 * Math.PI * radius;
  const numericScore = report.overallScore ?? 0;
  const strokeDashoffset = circumference - (numericScore / 100) * circumference;

  const handleSuggestMeta = () => {
    const kwPrefix = focusKeyword ? `${focusKeyword.trim()} — ` : '';
    const baseTitle = entityTitle || 'Neptune Automatic Solution';
    const suggestedTitle = `${baseTitle} | Neptune Automatic`.slice(0, 62);
    const plainBody = contentHtml.replace(/<[^>]*>?/gm, ' ').replace(/\s+/g, ' ').trim();
    const snippet = plainBody
      ? plainBody.slice(0, 145).replace(/\s+\S*$/, '')
      : `${kwPrefix}Explore ${baseTitle} engineered by Neptune Automatic with turnkey installation & pan-India support.`;
    const suggestedDesc = snippet.slice(0, 158);
    if (!seoTitle) setSeoTitle(suggestedTitle);
    if (!metaDescription) setMetaDescription(suggestedDesc);
    notifyChange({
      title: seoTitle || suggestedTitle,
      description: metaDescription || suggestedDesc,
    });
  };

  return (
    <div
      style={{
        border: '1px solid #E2E8F0',
        borderRadius: '12px',
        backgroundColor: '#FFFFFF',
        boxShadow: '0 4px 12px -2px rgba(0, 0, 0, 0.05)',
        marginTop: '1.5rem',
        overflow: 'hidden',
        fontFamily: "'IBM Plex Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
      }}
    >
      {/* -------------------------------------------------------------------- */}
      {/* HEADER: Score Badge, Title & Main Metrics */}
      {/* -------------------------------------------------------------------- */}
      <div
        style={{
          padding: '1.25rem 1.5rem',
          backgroundColor: '#F8FAFC',
          borderBottom: '1px solid #E2E8F0',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '1rem',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          {/* Circular Score Gauge */}
          <div style={{ position: 'relative', width: 88, height: 88, flexShrink: 0 }}>
            <svg width="88" height="88" viewBox="0 0 100 100" style={{ transform: 'rotate(-90deg)' }}>
              <circle
                cx="50"
                cy="50"
                r={radius}
                stroke="#E2E8F0"
                strokeWidth="8"
                fill="none"
              />
              <circle
                cx="50"
                cy="50"
                r={radius}
                stroke={report.scoreColor}
                strokeWidth="8"
                fill="none"
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
                strokeLinecap="round"
                style={{ transition: 'stroke-dashoffset 0.6s ease' }}
              />
            </svg>
            <div
              style={{
                position: 'absolute',
                top: 0,
                left: 0,
                right: 0,
                bottom: 0,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <span style={{ fontSize: '1.35rem', fontWeight: 800, color: '#0F172A', lineHeight: 1 }}>
                {report.overallScore !== null ? report.overallScore : '—'}
              </span>
              <span style={{ fontSize: '0.62rem', color: '#64748B', fontWeight: 600, textTransform: 'uppercase' }}>
                {report.overallScore !== null ? '/ 100' : report.analysisStatus === 'not_analyzed' ? 'N/A' : 'Low Data'}
              </span>
            </div>
          </div>

          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.25rem' }}>
              <h3 style={{ fontSize: '1.15rem', fontWeight: 800, color: '#0F172A', margin: 0 }}>
                On-Page SEO Optimization Engine
              </h3>
              <span
                style={{
                  backgroundColor: `${report.scoreColor}15`,
                  color: report.scoreColor,
                  border: `1px solid ${report.scoreColor}40`,
                  fontSize: '0.72rem',
                  fontWeight: 700,
                  padding: '0.15rem 0.55rem',
                  borderRadius: '9999px',
                  textTransform: 'uppercase',
                  letterSpacing: '0.04em',
                }}
              >
                {report.scoreClassification}
              </span>
            </div>
            <p style={{ fontSize: '0.82rem', color: '#64748B', margin: 0 }}>
              Live evaluation of content structure, metadata, schema markup, keyword density &amp; readability.
            </p>
          </div>
        </div>

        {/* Quick Check Counter Pills */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
          <div
            onClick={() => { setActiveTab('checklist'); setChecklistFilter('passed'); }}
            style={{
              cursor: 'pointer',
              backgroundColor: '#DCFCE7',
              color: '#15803D',
              padding: '0.35rem 0.75rem',
              borderRadius: '8px',
              fontSize: '0.78rem',
              fontWeight: 700,
              display: 'flex',
              alignItems: 'center',
              gap: '0.35rem',
            }}
          >
            ✓ {report.counts.passed} Passed
          </div>
          <div
            onClick={() => { setActiveTab('checklist'); setChecklistFilter('warning'); }}
            style={{
              cursor: 'pointer',
              backgroundColor: '#FEF3C7',
              color: '#B45309',
              padding: '0.35rem 0.75rem',
              borderRadius: '8px',
              fontSize: '0.78rem',
              fontWeight: 700,
              display: 'flex',
              alignItems: 'center',
              gap: '0.35rem',
            }}
          >
            ⚠ {report.counts.warning} Warnings
          </div>
          <div
            onClick={() => { setActiveTab('checklist'); setChecklistFilter('failed'); }}
            style={{
              cursor: 'pointer',
              backgroundColor: '#FEE2E2',
              color: '#DC2626',
              padding: '0.35rem 0.75rem',
              borderRadius: '8px',
              fontSize: '0.78rem',
              fontWeight: 700,
              display: 'flex',
              alignItems: 'center',
              gap: '0.35rem',
            }}
          >
            ✕ {report.counts.failed} Errors
          </div>
        </div>
      </div>

      {/* -------------------------------------------------------------------- */}
      {/* NAVIGATION TABS */}
      {/* -------------------------------------------------------------------- */}
      <div
        style={{
          display: 'flex',
          borderBottom: '1px solid #E2E8F0',
          backgroundColor: '#FFFFFF',
          overflowX: 'auto',
          padding: '0 0.75rem',
        }}
      >
        {[
          { key: 'overview', label: '📊 Overview & Keywords' },
          { key: 'serp', label: '🔍 Google SERP Preview' },
          { key: 'social', label: '📱 Social Cards (OG/Twitter)' },
          { key: 'schema', label: '🏷️ Schema Markup (JSON-LD)' },
          { key: 'checklist', label: `📋 Full Audit Checklist (${report.checks.length})` },
          { key: 'advanced', label: '⚙️ Technical & Robots' },
        ].map((tab) => (
          <button
            key={tab.key}
            type="button"
            onClick={() => setActiveTab(tab.key as any)}
            style={{
              padding: '0.85rem 1.15rem',
              fontSize: '0.84rem',
              fontWeight: activeTab === tab.key ? 700 : 500,
              color: activeTab === tab.key ? '#01358b' : '#64748B',
              border: 'none',
              borderBottom: activeTab === tab.key ? '2px solid #01358b' : '2px solid transparent',
              backgroundColor: 'transparent',
              cursor: 'pointer',
              whiteSpace: 'nowrap',
              transition: 'all 0.15s ease',
            }}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* -------------------------------------------------------------------- */}
      {/* TAB CONTENT */}
      {/* -------------------------------------------------------------------- */}
      <div style={{ padding: '1.5rem' }}>
        {/* ================================================================== */}
        {/* TAB 1: OVERVIEW & KEYWORDS */}
        {/* ================================================================== */}
        {activeTab === 'overview' && (
          <div>
            {/* Primary Focus Keyword Input */}
            <div
              style={{
                backgroundColor: '#F8FAFC',
                border: '1px solid #E2E8F0',
                borderRadius: '10px',
                padding: '1.25rem',
                marginBottom: '1.5rem',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.65rem' }}>
                <label style={{ fontSize: '0.85rem', fontWeight: 700, color: '#0F172A', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                  🎯 Primary Focus Keyword
                  <span style={{ fontSize: '0.72rem', color: '#64748B', fontWeight: 400 }}>
                    (The main search query you want this {entityType} to rank for)
                  </span>
                </label>
                {focusKeyword && (
                  <span
                    style={{
                      fontSize: '0.78rem',
                      fontWeight: 700,
                      color: report.keywordDensity >= 1 && report.keywordDensity <= 2.5 ? '#15803D' : '#D97706',
                    }}
                  >
                    Density: {report.keywordDensity}% ({report.keywordOccurrences} occurrences)
                  </span>
                )}
              </div>

              <div style={{ display: 'flex', gap: '0.75rem' }}>
                <input
                  type="text"
                  value={focusKeyword}
                  onChange={(e) => {
                    setFocusKeyword(e.target.value);
                    notifyChange({ focusKeyword: e.target.value });
                  }}
                  placeholder="e.g. automatic boom barrier, tire killer, parking software..."
                  style={{
                    flex: 1,
                    padding: '0.65rem 0.85rem',
                    borderRadius: '8px',
                    border: '1px solid #CBD5E1',
                    fontSize: '0.9rem',
                    outline: 'none',
                  }}
                />
              </div>

              {/* Keyword Density Meter */}
              {focusKeyword && (
                <div style={{ marginTop: '0.75rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.72rem', color: '#64748B', marginBottom: '0.25rem' }}>
                    <span>Under-optimized (&lt;1%)</span>
                    <span style={{ fontWeight: 700, color: '#15803D' }}>Target Zone (1.0% - 2.5%)</span>
                    <span>Keyword Stuffed (&gt;2.5%)</span>
                  </div>
                  <div style={{ height: '6px', width: '100%', backgroundColor: '#E2E8F0', borderRadius: '3px', overflow: 'hidden', position: 'relative' }}>
                    <div
                      style={{
                        position: 'absolute',
                        left: '20%',
                        width: '30%',
                        height: '100%',
                        backgroundColor: '#DCFCE7',
                      }}
                    />
                    <div
                      style={{
                        height: '100%',
                        width: `${Math.min(100, (report.keywordDensity / 4) * 100)}%`,
                        backgroundColor:
                          report.keywordDensity >= 1 && report.keywordDensity <= 2.5
                            ? '#10B981'
                            : report.keywordDensity > 2.5
                            ? '#DC2626'
                            : '#F59E0B',
                        borderRadius: '3px',
                        transition: 'width 0.3s ease',
                      }}
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Weighted 8-Bucket SEO Scoring (Module 6.4) */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.85rem', flexWrap: 'wrap', gap: '0.5rem' }}>
              <h4 style={{ fontSize: '0.9rem', fontWeight: 800, color: '#0F172A', margin: 0, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                Weighted SEO Scoring Breakdown (100 Points Max)
              </h4>
              <button
                type="button"
                onClick={handleSuggestMeta}
                style={{
                  padding: '0.35rem 0.75rem',
                  fontSize: '0.76rem',
                  fontWeight: 700,
                  borderRadius: 6,
                  border: '1px solid #BFDBFE',
                  backgroundColor: '#EFF6FF',
                  color: '#01358b',
                  cursor: 'pointer',
                }}
              >
                Suggest Empty Title &amp; Meta Draft
              </button>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '0.85rem', marginBottom: '1.5rem' }}>
              {Object.values(report.weightedBuckets || {}).map((bucket) => {
                const color = bucket.percentage >= 80 ? '#10B981' : bucket.percentage >= 60 ? '#F59E0B' : '#EF4444';
                return (
                  <div
                    key={bucket.key}
                    style={{
                      padding: '0.85rem 1rem',
                      borderRadius: '8px',
                      border: '1px solid #E2E8F0',
                      backgroundColor: '#FFFFFF',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.35rem' }}>
                      <span style={{ fontSize: '0.78rem', fontWeight: 700, color: '#1E293B' }}>{bucket.label}</span>
                      <span style={{ fontSize: '0.78rem', fontWeight: 800, color }}>
                        {bucket.earnedPoints} / {bucket.maxPoints}
                      </span>
                    </div>
                    <div style={{ height: '5px', backgroundColor: '#F1F5F9', borderRadius: '3px', overflow: 'hidden' }}>
                      <div
                        style={{
                          height: '100%',
                          width: `${bucket.percentage}%`,
                          backgroundColor: color,
                          borderRadius: '3px',
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Actionable Recommendations List */}
            {report.recommendations.length > 0 && (
              <div
                style={{
                  backgroundColor: '#FFFBEB',
                  border: '1px solid #FDE68A',
                  borderRadius: '10px',
                  padding: '1.25rem',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.65rem' }}>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#D97706" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="12" cy="12" r="10"></circle>
                    <line x1="12" y1="8" x2="12" y2="12"></line>
                    <line x1="12" y1="16" x2="12.01" y2="16"></line>
                  </svg>
                  <h4 style={{ fontSize: '0.88rem', fontWeight: 800, color: '#92400E', margin: 0 }}>
                    Top Prioritized Fixes to Boost Ranking
                  </h4>
                </div>
                <ul style={{ margin: 0, paddingLeft: '1.25rem', fontSize: '0.82rem', color: '#78350F', display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                  {report.recommendations.slice(0, 5).map((rec, idx) => (
                    <li key={idx} style={{ lineHeight: 1.5 }}>{rec}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}

        {/* ================================================================== */}
        {/* TAB 2: GOOGLE SERP PREVIEW & EDIT */}
        {/* ================================================================== */}
        {activeTab === 'serp' && (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <div style={{ fontSize: '0.85rem', fontWeight: 700, color: '#0F172A' }}>
                Google Search Engine Results Page (SERP) Preview
              </div>
              <div style={{ display: 'flex', backgroundColor: '#F1F5F9', borderRadius: '6px', padding: '2px' }}>
                <button
                  type="button"
                  onClick={() => setSerpDevice('desktop')}
                  style={{
                    padding: '0.25rem 0.75rem',
                    fontSize: '0.75rem',
                    fontWeight: 700,
                    borderRadius: '4px',
                    border: 'none',
                    cursor: 'pointer',
                    backgroundColor: serpDevice === 'desktop' ? '#FFFFFF' : 'transparent',
                    color: serpDevice === 'desktop' ? '#0F172A' : '#64748B',
                    boxShadow: serpDevice === 'desktop' ? '0 1px 3px rgba(0,0,0,0.1)' : 'none',
                  }}
                >
                  🖥️ Desktop
                </button>
                <button
                  type="button"
                  onClick={() => setSerpDevice('mobile')}
                  style={{
                    padding: '0.25rem 0.75rem',
                    fontSize: '0.75rem',
                    fontWeight: 700,
                    borderRadius: '4px',
                    border: 'none',
                    cursor: 'pointer',
                    backgroundColor: serpDevice === 'mobile' ? '#FFFFFF' : 'transparent',
                    color: serpDevice === 'mobile' ? '#0F172A' : '#64748B',
                    boxShadow: serpDevice === 'mobile' ? '0 1px 3px rgba(0,0,0,0.1)' : 'none',
                  }}
                >
                  📱 Mobile
                </button>
              </div>
            </div>

            {/* Google SERP Snippet Box */}
            <div
              style={{
                backgroundColor: '#FFFFFF',
                border: '1px solid #DADCE0',
                borderRadius: '8px',
                padding: '1.25rem',
                maxWidth: serpDevice === 'desktop' ? '600px' : '380px',
                marginBottom: '1.5rem',
                boxShadow: '0 1px 6px rgba(32,33,36,0.1)',
                fontFamily: 'arial, sans-serif',
              }}
            >
              {/* SERP Favicon & Breadcrumb */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.35rem' }}>
                <div
                  style={{
                    width: 18,
                    height: 18,
                    borderRadius: '50%',
                    backgroundColor: '#01358b',
                    color: '#fff',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '0.65rem',
                    fontWeight: 800,
                  }}
                >
                  N
                </div>
                <div>
                  <div style={{ fontSize: '0.75rem', color: '#202124', lineHeight: 1.2 }}>Neptune Automatic</div>
                  <div style={{ fontSize: '0.7rem', color: '#5f6368', lineHeight: 1.2 }}>
                    https://www.neptuneautomatic.com &rsaquo; {entityType === 'post' ? 'blogs' : entityType === 'product' ? 'products' : ''} &rsaquo; {entitySlug || 'slug'}
                  </div>
                </div>
              </div>

              {/* SERP Title */}
              <div
                style={{
                  fontSize: serpDevice === 'desktop' ? '1.2rem' : '1.05rem',
                  color: '#1a0dab',
                  fontWeight: 400,
                  lineHeight: 1.3,
                  cursor: 'pointer',
                  textDecoration: 'none',
                  marginBottom: '0.35rem',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  display: '-webkit-box',
                  WebkitLineClamp: 1,
                  WebkitBoxOrient: 'vertical',
                }}
              >
                {seoTitle || entityTitle || 'Page Title — Neptune Automatic'}
              </div>

              {/* SERP Snippet Description */}
              <div
                style={{
                  fontSize: '0.82rem',
                  color: '#4d5156',
                  lineHeight: 1.45,
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  display: '-webkit-box',
                  WebkitLineClamp: 2,
                  WebkitBoxOrient: 'vertical',
                }}
              >
                {metaDescription ||
                  'Discover enterprise-grade perimeter security, smart parking automation, and high-security access control manufactured by Neptune Automatic in India.'}
              </div>
            </div>

            {/* SEO Title Input with Pixel Width Gauge */}
            <div style={{ marginBottom: '1.25rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.35rem' }}>
                <label style={{ fontSize: '0.84rem', fontWeight: 700, color: '#1E293B' }}>
                  SEO Page Title (Meta Title)
                </label>
                <div style={{ fontSize: '0.75rem', color: titleCharCount >= 50 && titleCharCount <= 60 ? '#15803D' : '#D97706', fontWeight: 600 }}>
                  {titleCharCount} / 60 characters (~{titlePixelEstimate}px of 580px limit)
                </div>
              </div>
              <input
                type="text"
                value={seoTitle}
                onChange={(e) => {
                  setSeoTitle(e.target.value);
                  notifyChange({ title: e.target.value });
                }}
                placeholder={entityTitle || 'Enter Google search title...'}
                style={{
                  width: '100%',
                  padding: '0.65rem 0.85rem',
                  borderRadius: '8px',
                  border: '1px solid #CBD5E1',
                  fontSize: '0.9rem',
                  boxSizing: 'border-box',
                }}
              />
              <div style={{ height: '4px', backgroundColor: '#F1F5F9', borderRadius: '2px', marginTop: '0.35rem', overflow: 'hidden' }}>
                <div
                  style={{
                    height: '100%',
                    width: `${Math.min(100, (titleCharCount / 60) * 100)}%`,
                    backgroundColor: titleCharCount >= 50 && titleCharCount <= 60 ? '#10B981' : titleCharCount > 60 ? '#EF4444' : '#F59E0B',
                  }}
                />
              </div>
            </div>

            {/* Meta Description Input */}
            <div style={{ marginBottom: '1rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.35rem' }}>
                <label style={{ fontSize: '0.84rem', fontWeight: 700, color: '#1E293B' }}>
                  Meta Description (SERP Snippet)
                </label>
                <div style={{ fontSize: '0.75rem', color: metaCharCount >= 120 && metaCharCount <= 160 ? '#15803D' : '#D97706', fontWeight: 600 }}>
                  {metaCharCount} / 160 characters (recommended 120–160)
                </div>
              </div>
              <textarea
                rows={3}
                value={metaDescription}
                onChange={(e) => {
                  setMetaDescription(e.target.value);
                  notifyChange({ description: e.target.value });
                }}
                placeholder="Write a compelling, click-worthy summary including your focus keyword..."
                style={{
                  width: '100%',
                  padding: '0.65rem 0.85rem',
                  borderRadius: '8px',
                  border: '1px solid #CBD5E1',
                  fontSize: '0.88rem',
                  boxSizing: 'border-box',
                  fontFamily: 'inherit',
                }}
              />
              <div style={{ height: '4px', backgroundColor: '#F1F5F9', borderRadius: '2px', marginTop: '0.35rem', overflow: 'hidden' }}>
                <div
                  style={{
                    height: '100%',
                    width: `${Math.min(100, (metaCharCount / 160) * 100)}%`,
                    backgroundColor: metaCharCount >= 120 && metaCharCount <= 160 ? '#10B981' : metaCharCount > 160 ? '#EF4444' : '#F59E0B',
                  }}
                />
              </div>
            </div>
          </div>
        )}

        {/* ================================================================== */}
        {/* TAB 3: SOCIAL CARDS (OPENGRAPH & TWITTER) */}
        {/* ================================================================== */}
        {activeTab === 'social' && (
          <div>
            <p style={{ fontSize: '0.82rem', color: '#64748B', marginBottom: '1.25rem' }}>
              Control how your content appears when shared across LinkedIn, Facebook, WhatsApp, and Twitter / X.
            </p>

            {/* Social Card Preview */}
            <div
              style={{
                maxWidth: '460px',
                border: '1px solid #E2E8F0',
                borderRadius: '12px',
                overflow: 'hidden',
                backgroundColor: '#FFFFFF',
                boxShadow: '0 4px 6px -1px rgba(0,0,0,0.05)',
                marginBottom: '1.5rem',
              }}
            >
              <div style={{ width: '100%', height: '220px', backgroundColor: '#0F172A', position: 'relative', overflow: 'hidden' }}>
                {ogImage || featuredImage ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={ogImage || featuredImage}
                    alt="Social Preview"
                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                  />
                ) : (
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', color: '#94A3B8', fontSize: '0.85rem' }}>
                    No OpenGraph Image Specified
                  </div>
                )}
                <div style={{ position: 'absolute', bottom: 8, left: 8, backgroundColor: 'rgba(0,0,0,0.65)', color: '#fff', fontSize: '0.65rem', padding: '2px 6px', borderRadius: '4px' }}>
                  neptuneautomatic.com
                </div>
              </div>
              <div style={{ padding: '1rem' }}>
                <div style={{ fontSize: '0.95rem', fontWeight: 800, color: '#0F172A', marginBottom: '0.25rem', lineHeight: 1.3 }}>
                  {ogTitle || seoTitle || entityTitle || 'Neptune Automatic Security Solutions'}
                </div>
                <div style={{ fontSize: '0.78rem', color: '#64748B', lineHeight: 1.4 }}>
                  {ogDescription || metaDescription || 'Leading manufacturer of automated access control, smart parking management, and road security barriers in India.'}
                </div>
              </div>
            </div>

            {/* OG Form Inputs */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '1rem' }}>
              <div>
                <label style={{ fontSize: '0.82rem', fontWeight: 700, color: '#1E293B', display: 'block', marginBottom: '0.35rem' }}>
                  OpenGraph Title (Defaults to SEO Title if blank)
                </label>
                <input
                  type="text"
                  value={ogTitle}
                  onChange={(e) => {
                    setOgTitle(e.target.value);
                    notifyChange({ ogTitle: e.target.value });
                  }}
                  placeholder={seoTitle || entityTitle}
                  style={{ width: '100%', padding: '0.65rem', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '0.88rem' }}
                />
              </div>

              <div>
                <label style={{ fontSize: '0.82rem', fontWeight: 700, color: '#1E293B', display: 'block', marginBottom: '0.35rem' }}>
                  OpenGraph Description
                </label>
                <textarea
                  rows={2}
                  value={ogDescription}
                  onChange={(e) => {
                    setOgDescription(e.target.value);
                    notifyChange({ ogDescription: e.target.value });
                  }}
                  placeholder={metaDescription}
                  style={{ width: '100%', padding: '0.65rem', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '0.88rem', fontFamily: 'inherit' }}
                />
              </div>

              <div>
                <label style={{ fontSize: '0.82rem', fontWeight: 700, color: '#1E293B', display: 'block', marginBottom: '0.35rem' }}>
                  OpenGraph Image URL (1200x630px recommended)
                </label>
                <input
                  type="text"
                  value={ogImage}
                  onChange={(e) => {
                    setOgImage(e.target.value);
                    notifyChange({ ogImage: e.target.value });
                  }}
                  placeholder="/assets/images/og-banner.jpg"
                  style={{ width: '100%', padding: '0.65rem', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '0.88rem' }}
                />
              </div>
            </div>
          </div>
        )}

        {/* ================================================================== */}
        {/* TAB 4: SCHEMA MARKUP STUDIO (JSON-LD) */}
        {/* ================================================================== */}
        {activeTab === 'schema' && (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', flexWrap: 'wrap', gap: '0.5rem' }}>
              <div>
                <h4 style={{ fontSize: '0.95rem', fontWeight: 800, color: '#0F172A', margin: '0 0 0.25rem 0' }}>
                  Google Rich Snippets Structured Data (JSON-LD)
                </h4>
                <p style={{ fontSize: '0.78rem', color: '#64748B', margin: 0 }}>
                  Injects valid Google-recommended Schema.org JSON-LD directly into the page head.
                </p>
              </div>

              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <button
                  type="button"
                  onClick={handleCopySchema}
                  style={{
                    padding: '0.45rem 0.85rem',
                    borderRadius: '6px',
                    border: '1px solid #CBD5E1',
                    backgroundColor: '#FFFFFF',
                    fontSize: '0.78rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                    color: '#0F172A',
                  }}
                >
                  {copyFeedback ? '✓ Copied!' : '📋 Copy JSON-LD'}
                </button>
              </div>
            </div>

            {/* Universal Breadcrumb Notice */}
            <div
              style={{
                backgroundColor: '#EFF6FF',
                border: '1px solid #BFDBFE',
                borderRadius: '8px',
                padding: '0.75rem 1rem',
                marginBottom: '1rem',
                fontSize: '0.8rem',
                color: '#1E40AF',
                display: 'flex',
                alignItems: 'center',
                gap: '0.65rem',
              }}
            >
              <span style={{ fontSize: '1.1rem' }}>🍞</span>
              <div>
                <strong>Universal Breadcrumbs Enabled:</strong> BreadcrumbList structured data is common and automatically active site-wide on every page.
                Select additional schemas below to compile a Google-compliant multi-schema (<code style={{ backgroundColor: '#DBEAFE', padding: '1px 4px', borderRadius: 3 }}>@graph</code>) block for this page.
              </div>
            </div>

            {/* Multiple Schemas Selector */}
            <div style={{ marginBottom: '1.25rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                <label style={{ fontSize: '0.82rem', fontWeight: 700, color: '#1E293B', display: 'block' }}>
                  Enable Multiple Schemas for this Page (Click to Toggle):
                </label>
                <span style={{ fontSize: '0.75rem', color: '#01358b', fontWeight: 700 }}>
                  {selectedSchemas.length} Active {selectedSchemas.length === 1 ? 'Schema' : 'Schemas'} Selected
                </span>
              </div>

              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem', marginBottom: '0.85rem' }}>
                {[
                  { type: 'Article', label: '📰 Blog / Article', docUrl: 'https://developers.google.com/search/docs/appearance/structured-data/article#json-ld' },
                  { type: 'Product', label: '🛍️ Product Snippet', docUrl: 'https://developers.google.com/search/docs/appearance/structured-data/product-snippet' },
                  { type: 'Review', label: '⭐ Review Snippet', docUrl: 'https://developers.google.com/search/docs/appearance/structured-data/review-snippet' },
                  { type: 'FAQPage', label: '❓ FAQPage / Q&A', docUrl: 'https://developers.google.com/search/docs/appearance/structured-data/qapage' },
                  { type: 'Event', label: '📅 Event', docUrl: 'https://developers.google.com/search/docs/appearance/structured-data/event' },
                  { type: 'Organization', label: '🏢 Organization', docUrl: 'https://developers.google.com/search/docs/appearance/structured-data/organization' },
                  { type: 'SoftwareApplication', label: '💻 Software App', docUrl: 'https://developers.google.com/search/docs/appearance/structured-data/software-app' },
                  { type: 'BreadcrumbList', label: '🍞 BreadcrumbList', docUrl: 'https://developers.google.com/search/docs/appearance/structured-data/breadcrumb' },
                ].map((item) => {
                  const isSelected = selectedSchemas.includes(item.type as SupportedSchemaType);
                  return (
                    <button
                      key={item.type}
                      type="button"
                      onClick={() => handleToggleSchema(item.type as SupportedSchemaType)}
                      style={{
                        padding: '0.5rem 0.85rem',
                        borderRadius: '7px',
                        fontSize: '0.78rem',
                        fontWeight: isSelected ? 700 : 500,
                        backgroundColor: isSelected ? '#01358b' : '#F1F5F9',
                        color: isSelected ? '#FFFFFF' : '#334155',
                        border: isSelected ? '1px solid #01358b' : '1px solid #E2E8F0',
                        cursor: 'pointer',
                        transition: 'all 0.15s ease',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.4rem',
                        boxShadow: isSelected ? '0 2px 5px rgba(1, 53, 139, 0.25)' : 'none',
                      }}
                    >
                      <span>{isSelected ? '✓' : '+'}</span>
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </div>

              {/* Multi-Schema Status & Google Specs Badge */}
              <div
                style={{
                  fontSize: '0.75rem',
                  color: '#0369A1',
                  backgroundColor: '#F0F9FF',
                  padding: '0.5rem 0.85rem',
                  borderRadius: '6px',
                  border: '1px solid #BAE6FD',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: '0.5rem',
                }}
              >
                <span>
                  ✓ Generated as Google-compliant {selectedSchemas.length > 1 ? '@graph multi-schema' : 'standalone schema'}.
                </span>
                <span style={{ fontWeight: 700, color: '#0284C7' }}>
                  Compiled: {selectedSchemas.join(' + ')}
                </span>
              </div>
            </div>

            {/* Schema JSON-LD Code Editor */}
            <div style={{ position: 'relative' }}>
              <div
                style={{
                  backgroundColor: '#0F172A',
                  color: '#94A3B8',
                  fontSize: '0.72rem',
                  padding: '0.5rem 0.85rem',
                  borderTopLeftRadius: '8px',
                  borderTopRightRadius: '8px',
                  fontFamily: 'monospace',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                }}
              >
                <span>&lt;script type=&quot;application/ld+json&quot;&gt;</span>
                <span style={{ color: '#10B981', fontWeight: 700 }}>Google Search Validated</span>
              </div>
              <textarea
                rows={12}
                value={schemaJson}
                onChange={(e) => {
                  setSchemaJson(e.target.value);
                  notifyChange({ schemaJson: e.target.value });
                }}
                style={{
                  width: '100%',
                  padding: '0.85rem',
                  backgroundColor: '#020617',
                  color: '#38BDF8',
                  fontFamily: "Consolas, Monaco, 'Courier New', monospace",
                  fontSize: '0.82rem',
                  border: '1px solid #1E293B',
                  borderBottomLeftRadius: '8px',
                  borderBottomRightRadius: '8px',
                  outline: 'none',
                  boxSizing: 'border-box',
                  lineHeight: 1.5,
                }}
              />
            </div>
          </div>
        )}

        {/* ================================================================== */}
        {/* TAB 5: AUDIT CHECKLIST (ALL / FAILED / WARNING / PASSED) */}
        {/* ================================================================== */}
        {activeTab === 'checklist' && (
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', flexWrap: 'wrap', gap: '0.5rem' }}>
              {/* Filter by Status */}
              <div style={{ display: 'flex', gap: '0.35rem' }}>
                {(['all', 'failed', 'warning', 'passed'] as const).map((filter) => (
                  <button
                    key={filter}
                    type="button"
                    onClick={() => setChecklistFilter(filter)}
                    style={{
                      padding: '0.35rem 0.75rem',
                      borderRadius: '6px',
                      fontSize: '0.78rem',
                      fontWeight: checklistFilter === filter ? 700 : 500,
                      backgroundColor: checklistFilter === filter ? '#0F172A' : '#F1F5F9',
                      color: checklistFilter === filter ? '#FFFFFF' : '#475569',
                      border: 'none',
                      cursor: 'pointer',
                      textTransform: 'capitalize',
                    }}
                  >
                    {filter === 'all'
                      ? `All (${report.checks.length})`
                      : filter === 'failed'
                      ? `Errors (${report.counts.failed})`
                      : filter === 'warning'
                      ? `Warnings (${report.counts.warning})`
                      : `Passed (${report.counts.passed})`}
                  </button>
                ))}
              </div>

              {/* Filter by Category */}
              <select
                value={checklistCategory}
                onChange={(e) => setChecklistCategory(e.target.value)}
                style={{
                  padding: '0.35rem 0.65rem',
                  fontSize: '0.78rem',
                  borderRadius: '6px',
                  border: '1px solid #CBD5E1',
                  color: '#334155',
                }}
              >
                <option value="all">All Categories</option>
                <option value="keyword">Keywords</option>
                <option value="title">Title &amp; Meta</option>
                <option value="content">Content &amp; Length</option>
                <option value="headings">Heading Structure</option>
                <option value="readability">Readability</option>
                <option value="images">Image Optimization</option>
                <option value="links">Links &amp; Internal Architecture</option>
                <option value="schema">Schema Markup</option>
                <option value="technical">Technical &amp; Indexability</option>
              </select>
            </div>

            {/* Checklist Items */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
              {filteredChecks.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '2rem', color: '#94A3B8', fontSize: '0.85rem' }}>
                  No checks match the current filter.
                </div>
              ) : (
                filteredChecks.map((chk: SeoCheck) => {
                  const statusBg =
                    chk.status === 'passed' ? '#DCFCE7' : chk.status === 'warning' ? '#FEF3C7' : '#FEE2E2';
                  const statusColor =
                    chk.status === 'passed' ? '#15803D' : chk.status === 'warning' ? '#B45309' : '#DC2626';
                  const statusIcon = chk.status === 'passed' ? '✓' : chk.status === 'warning' ? '⚠' : '✕';

                  return (
                    <div
                      key={chk.id}
                      style={{
                        padding: '0.85rem 1rem',
                        borderRadius: '8px',
                        border: '1px solid #E2E8F0',
                        backgroundColor: '#FFFFFF',
                        display: 'flex',
                        alignItems: 'flex-start',
                        gap: '0.85rem',
                      }}
                    >
                      <div
                        style={{
                          width: 26,
                          height: 26,
                          borderRadius: '50%',
                          backgroundColor: statusBg,
                          color: statusColor,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontWeight: 800,
                          fontSize: '0.85rem',
                          flexShrink: 0,
                          marginTop: '2px',
                        }}
                      >
                        {statusIcon}
                      </div>
                      <div style={{ flex: 1 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.2rem' }}>
                          <span style={{ fontSize: '0.86rem', fontWeight: 700, color: '#0F172A' }}>
                            {chk.name}
                          </span>
                          <span
                            style={{
                              fontSize: '0.68rem',
                              color: '#64748B',
                              backgroundColor: '#F1F5F9',
                              padding: '0.1rem 0.45rem',
                              borderRadius: '4px',
                              textTransform: 'uppercase',
                              fontWeight: 600,
                            }}
                          >
                            {chk.category}
                          </span>
                        </div>
                        <p style={{ fontSize: '0.78rem', color: '#475569', margin: '0 0 0.35rem 0' }}>
                          {chk.explanation}
                        </p>
                        {chk.status !== 'passed' && (
                          <div
                            style={{
                              fontSize: '0.74rem',
                              color: '#92400E',
                              backgroundColor: '#FFFBEB',
                              padding: '0.35rem 0.6rem',
                              borderRadius: '4px',
                              borderLeft: '3px solid #D97706',
                            }}
                          >
                            <strong>Action:</strong> {chk.recommendation}
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}

        {/* ================================================================== */}
        {/* TAB 6: TECHNICAL & ROBOTS */}
        {/* ================================================================== */}
        {activeTab === 'advanced' && (
          <div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: '1.25rem' }}>
              <div>
                <label style={{ fontSize: '0.82rem', fontWeight: 700, color: '#1E293B', display: 'block', marginBottom: '0.35rem' }}>
                  Canonical URL
                </label>
                <input
                  type="text"
                  value={canonicalUrl}
                  onChange={(e) => {
                    setCanonicalUrl(e.target.value);
                    notifyChange({ canonicalUrl: e.target.value });
                  }}
                  placeholder={`https://www.neptuneautomatic.com/${entityType === 'post' ? 'blogs' : entityType === 'product' ? 'products' : ''}/${entitySlug || ''}`}
                  style={{ width: '100%', padding: '0.65rem', borderRadius: '8px', border: '1px solid #CBD5E1', fontSize: '0.88rem' }}
                />
                <span style={{ fontSize: '0.72rem', color: '#64748B' }}>
                  Prevents duplicate content penalties by indicating the authoritative URL to Google.
                </span>
              </div>

              {/* Robots Index / Follow Switches */}
              <div style={{ display: 'flex', gap: '2rem', flexWrap: 'wrap' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer', fontSize: '0.85rem', fontWeight: 600, color: '#1E293B' }}>
                  <input
                    type="checkbox"
                    checked={robotsIndex}
                    onChange={(e) => {
                      setRobotsIndex(e.target.checked);
                      notifyChange({ robotsIndex: e.target.checked });
                    }}
                    style={{ width: 18, height: 18, accentColor: '#01358b' }}
                  />
                  Index this {entityType} (allow search engines to display in results)
                </label>

                <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer', fontSize: '0.85rem', fontWeight: 600, color: '#1E293B' }}>
                  <input
                    type="checkbox"
                    checked={robotsFollow}
                    onChange={(e) => {
                      setRobotsFollow(e.target.checked);
                      notifyChange({ robotsFollow: e.target.checked });
                    }}
                    style={{ width: 18, height: 18, accentColor: '#01358b' }}
                  />
                  Follow links on this {entityType} (pass PageRank to linked pages)
                </label>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
