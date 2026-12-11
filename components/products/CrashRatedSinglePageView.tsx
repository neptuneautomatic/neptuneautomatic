'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { ProductCategory, PRODUCT_CATEGORIES } from '@/data/productsData';
import { getCategoryArticle } from '@/data/categoryArticlesData';
import { useModal } from '@/context/ModalContext';

interface ArmVariant {
  id: string;
  modelCode: string;
  shortLabel: string;
  armWidth: string;
  weight: string;
  motorPower: string;
  applicationNote: string;
}

const ARM_VARIANTS: ArmVariant[] = [
  {
    id: 'ncrb-k4-3',
    modelCode: 'NCRB K4-3',
    shortLabel: '3 Meter',
    armWidth: 'Up to 3000 mm (3 Meter)',
    weight: 'Approx. 1100 kg',
    motorPower: '1500 Watt, 1500 rpm',
    applicationNote: 'Standard single-lane high-security entry gates',
  },
  {
    id: 'ncrb-k4-4',
    modelCode: 'NCRB K4-4',
    shortLabel: '4 Meter',
    armWidth: 'Up to 4000 mm (4 Meter)',
    weight: 'Approx. 1250 kg',
    motorPower: '1500 Watt, 1500 rpm',
    applicationNote: 'Standard commercial & embassy carriageway lanes',
  },
  {
    id: 'ncrb-k4-5',
    modelCode: 'NCRB K4-5',
    shortLabel: '5 Meter',
    armWidth: 'Up to 5000 mm (5 Meter)',
    weight: 'Approx. 1450 kg',
    motorPower: '2000 Watt, 1500 rpm',
    applicationNote: 'Wide logistics, defense & multi-vehicle gates',
  },
  {
    id: 'ncrb-k4-6',
    modelCode: 'NCRB K4-6',
    shortLabel: '6 Meter',
    armWidth: 'Up to 6000 mm (6 Meter)',
    weight: 'Approx. 1600 kg',
    motorPower: '2000 Watt, 1500 rpm',
    applicationNote: 'Maximum-span freight, port & VIP perimeter openings',
  },
];

interface Props {
  category: ProductCategory;
}

export default function CrashRatedSinglePageView({ category }: Props) {
  const { openDatasheet, openQuote } = useModal();
  const [selectedVariantId, setSelectedVariantId] = useState<string>(ARM_VARIANTS[0].id);

  const selectedVariant =
    ARM_VARIANTS.find((v) => v.id === selectedVariantId) || ARM_VARIANTS[0];
  const baseProduct = category.products[0];
  const article = getCategoryArticle(category.categorySlug);

  const displayImg = baseProduct?.images[0] || category.heroImage;
  const quoteLabel = `Crash Rated Drop Arm Barrier [${selectedVariant.modelCode}]`;

  const resolvedSpecs = (baseProduct?.specs || []).map((spec) => {
    const keyLower = spec.key.toLowerCase();
    if (keyLower === 'model') {
      return { ...spec, value: selectedVariant.modelCode };
    }
    if (keyLower === 'arm width') {
      return { ...spec, value: selectedVariant.armWidth };
    }
    if (keyLower.startsWith('weight')) {
      return { ...spec, value: selectedVariant.weight };
    }
    if (keyLower === 'motor power') {
      return { ...spec, value: selectedVariant.motorPower };
    }
    return spec;
  });

  const siblingCategories = PRODUCT_CATEGORIES.filter(
    (c) =>
      c.divisionSlug === category.divisionSlug &&
      c.categorySlug !== category.categorySlug
  );

  return (
    <div className="product-category-page" style={{ paddingTop: '140px', paddingBottom: '80px' }}>
      <div className="layout-container">
        {/* 1. Breadcrumbs */}
        <nav className="breadcrumb-nav" aria-label="Breadcrumb" style={{ marginBottom: '1.5rem' }}>
          <Link href="/">Home</Link>
          <span className="breadcrumb-separator">/</span>
          <Link href="/products">Products</Link>
          <span className="breadcrumb-separator">/</span>
          <Link href={`/products/${category.divisionSlug}`} style={{ color: 'var(--theme-text-muted)' }}>
            {category.division}
          </Link>
          <span className="breadcrumb-separator">/</span>
          <span className="breadcrumb-current">{category.categoryName}</span>
        </nav>

        {/* 2. Page Hero Banner */}
        <section
          className="category-hero-banner"
          style={{
            background: 'linear-gradient(135deg, #062179 0%, #2d50a1 60%, #385aa4 100%)',
            color: '#FFFFFF',
            borderRadius: 'var(--radius-lg)',
            padding: '3rem 2.5rem',
            marginBottom: '2.5rem',
            position: 'relative',
            overflow: 'hidden',
            boxShadow: '0 12px 30px rgba(10, 17, 40, 0.15)',
          }}
        >
          <div
            style={{
              position: 'absolute',
              top: '-40%',
              right: '-10%',
              width: '400px',
              height: '400px',
              background: 'radial-gradient(circle, rgba(86, 172, 221, 0.25) 0%, transparent 70%)',
              pointerEvents: 'none',
            }}
          />

          <div style={{ position: 'relative', zIndex: 1, maxWidth: '880px' }}>
            <div
              className="page-badge-eyebrow"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.5rem',
                background: 'rgba(86, 172, 221, 0.15)',
                border: '1px solid rgba(86, 172, 221, 0.4)',
                borderRadius: '9999px',
                padding: '0.35rem 0.85rem',
                fontSize: '0.75rem',
                fontWeight: 700,
                color: '#56ACDD',
                textTransform: 'uppercase',
                letterSpacing: '0.05em',
                marginBottom: '1rem',
              }}
            >
              <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#10B981' }} />
              <span>{category.division} &bull; ARAI &amp; ASTM M30-P1 (K4) Certified</span>
            </div>

            <h1
              className="force-white-heading"
              style={{
                fontFamily: "'Lexend', sans-serif",
                fontSize: 'var(--site-h1-size)',
                fontWeight: 800,
                lineHeight: 1.2,
                marginBottom: '1rem',
                color: '#FFFFFF',
                WebkitTextFillColor: '#FFFFFF',
              }}
            >
              {category.h1 || category.categoryName}
            </h1>

            <p
              style={{
                fontSize: '1.0625rem',
                lineHeight: 1.6,
                color: '#FFFFFF',
                marginBottom: '2rem',
              }}
            >
              {category.description || category.tagline}
            </p>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem', alignItems: 'center' }}>
              <a
                href="#arm-length-variants"
                className="btn btn-outline"
                style={{
                  background: 'rgba(255, 255, 255, 0.12)',
                  borderColor: 'rgba(255, 255, 255, 0.35)',
                  color: '#FFFFFF',
                  padding: '0.85rem 1.5rem',
                  fontSize: '0.9375rem',
                  fontWeight: 600,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  borderRadius: '8px',
                  textDecoration: 'none',
                }}
              >
                <span>Compare Arm Lengths (3m–6m)</span>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <line x1="12" y1="5" x2="12" y2="19" />
                  <polyline points="19 12 12 19 5 12" />
                </svg>
              </a>

              <a
                href="#specifications"
                className="btn btn-outline"
                style={{
                  background: 'rgba(255, 255, 255, 0.08)',
                  borderColor: 'rgba(255, 255, 255, 0.25)',
                  color: '#FFFFFF',
                  padding: '0.85rem 1.5rem',
                  fontSize: '0.9375rem',
                  fontWeight: 600,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  borderRadius: '8px',
                  textDecoration: 'none',
                }}
              >
                <span>Full Technical Specs</span>
              </a>

              <a
                href="tel:+918010807000"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  color: '#56ACDD',
                  fontWeight: 700,
                  fontSize: '0.9375rem',
                  marginLeft: '0.5rem',
                  textDecoration: 'none',
                }}
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
                </svg>
                <span>+91 8010 807 000</span>
              </a>
            </div>
          </div>
        </section>

        {/* 3. Unified Product Showcase & Arm Length Selector */}
        <section className="prod-detail-hero-card" aria-label="Crash Rated Drop Arm Barrier Configuration">
          {/* Left: Product Image + Live Fast Facts */}
          <div className="prod-gallery-col">
            <div className="prod-main-display">
              <Image
                src={displayImg}
                alt={quoteLabel}
                width={520}
                height={380}
                style={{ objectFit: 'contain', width: '100%', height: '100%' }}
                priority
              />
              <span className="hardware-badge-flagship">ASTM M30-P1 (K4)</span>
            </div>

            <div className="prod-fast-facts-grid">
              <div className="prod-fact-box">
                <div className="prod-fact-label">Selected Model</div>
                <div className="prod-fact-val">{selectedVariant.modelCode}</div>
              </div>
              <div className="prod-fact-box">
                <div className="prod-fact-label">Clear Arm Span</div>
                <div className="prod-fact-val">{selectedVariant.shortLabel}</div>
              </div>
              <div className="prod-fact-box">
                <div className="prod-fact-label">Motor Power</div>
                <div className="prod-fact-val">{selectedVariant.motorPower.split(',')[0]}</div>
              </div>
              <div className="prod-fact-box">
                <div className="prod-fact-label">Approx. Weight</div>
                <div className="prod-fact-val">{selectedVariant.weight.replace('Approx. ', '')}</div>
              </div>
            </div>
          </div>

          {/* Right: Arm Length Variant Switcher + Features + Actions */}
          <div className="prod-info-col">
            <div>
              <div className="prod-eyebrow">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <rect x="4" y="4" width="16" height="16" rx="2" ry="2" />
                  <rect x="9" y="9" width="6" height="6" />
                </svg>
                <span>NCRB K4 Series &bull; 4 Arm-Length Configurations (3m to 6m)</span>
              </div>

              <h2
                className="prod-title"
                style={{ fontSize: 'clamp(1.5rem, 2.5vw, 2.05rem)', marginBottom: '0.6rem' }}
              >
                {quoteLabel}
              </h2>
              <p className="prod-tagline" style={{ marginBottom: '1rem' }}>
                One unified crash-rated electro-hydraulic architecture — select your required clear-opening boom arm length below.
              </p>

              {/* Arm Length Selector Pills */}
              <div
                style={{
                  background: '#F8FAFC',
                  border: '1px solid #E2E8F0',
                  borderRadius: '12px',
                  padding: '1rem 1.15rem',
                  marginBottom: '1.25rem',
                }}
              >
                <div
                  style={{
                    fontSize: '0.75rem',
                    fontWeight: 700,
                    color: '#475569',
                    textTransform: 'uppercase',
                    letterSpacing: '0.05em',
                    marginBottom: '0.65rem',
                  }}
                >
                  Select Arm Length Configuration:
                </div>
                <div
                  style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}
                  role="tablist"
                  aria-label="Crash barrier arm length variants"
                >
                  {ARM_VARIANTS.map((variant) => {
                    const isActive = variant.id === selectedVariant.id;
                    return (
                      <button
                        key={variant.id}
                        type="button"
                        role="tab"
                        aria-selected={isActive}
                        className={`subcat-filter-btn ${isActive ? 'active' : ''}`}
                        style={{ padding: '0.45rem 0.9rem', fontSize: '0.78rem' }}
                        onClick={() => setSelectedVariantId(variant.id)}
                      >
                        <span>
                          {variant.shortLabel} ({variant.modelCode})
                        </span>
                      </button>
                    );
                  })}
                </div>
                <div
                  style={{
                    marginTop: '0.75rem',
                    fontSize: '0.8125rem',
                    color: '#334155',
                    display: 'flex',
                    flexWrap: 'wrap',
                    gap: '0.5rem 1.25rem',
                  }}
                >
                  <span>
                    <strong>Clear Span:</strong> {selectedVariant.armWidth}
                  </span>
                  <span>
                    <strong>Recommended Use:</strong> {selectedVariant.applicationNote}
                  </span>
                </div>
              </div>

              {baseProduct && baseProduct.features.length > 0 && (
                <div>
                  <div className="prod-core-highlights-title">Core Engineering Highlights (All Lengths):</div>
                  <ul className="prod-core-highlights-list">
                    {baseProduct.features.map((feat, idx) => (
                      <li key={idx} className="prod-highlight-bullet">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                          <polyline points="20 6 9 17 4 12" />
                        </svg>
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            {/* B2B Procurement Actions */}
            <div className="prod-procurement-section">
              <div className="prod-ecommerce-action-bar" style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem' }}>
                <button
                  type="button"
                  className="btn btn-accent"
                  onClick={() => openQuote(quoteLabel)}
                  style={{ flex: 1, minWidth: '180px', justifyContent: 'center' }}
                >
                  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4">
                    <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
                  </svg>
                  <span>Enquire Now</span>
                </button>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() =>
                    openDatasheet({
                      productName: quoteLabel,
                      modelCode: selectedVariant.modelCode,
                      categoryName: category.categoryName,
                      datasheetUrl: baseProduct?.brochureUrl || '',
                      slug: baseProduct?.slug || 'crash-rated-drop-arm-barrier',
                      categorySlug: category.categorySlug,
                    })
                  }
                  style={{ flex: 1, minWidth: '220px', justifyContent: 'center' }}
                >
                  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4">
                    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                    <polyline points="7 10 12 15 17 10" />
                    <line x1="12" y1="15" x2="12" y2="3" />
                  </svg>
                  <span>Download Datasheet ({selectedVariant.modelCode})</span>
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* 4. Arm-Length Variants Comparison Matrix (3m / 4m / 5m / 6m on One Page) */}
        <section
          id="arm-length-variants"
          className="prod-overview-card"
          style={{ scrollMarginTop: '120px' }}
        >
          <div className="prod-section-header flex-row-header">
            <div>
              <span className="prod-eyebrow">Clear Opening Configurations</span>
              <h2 className="prod-section-title">Arm Length Variants Comparison</h2>
            </div>
            <span
              className="badge"
              style={{ background: '#EFF6FF', color: 'var(--color-logo-blue)', fontWeight: 700 }}
            >
              Same K4 / M30-P1 Crash Protection &bull; 3m to 6m Spans
            </span>
          </div>

          <p style={{ color: '#475569', fontSize: '0.9375rem', marginBottom: '1.25rem' }}>
            All NCRB K4 variants share identical crash rating certification, electro-hydraulic drive unit, IP66 steel cabinet, and manual hand-pump override. Click any configuration below to inspect its full technical specifications.
          </p>

          <div style={{ overflowX: 'auto' }}>
            <table className="specs-table" style={{ minWidth: '680px' }}>
              <thead>
                <tr style={{ background: '#F8FAFC', borderBottom: '2px solid #E2E8F0' }}>
                  <th style={{ textAlign: 'left', padding: '0.85rem 1rem', color: 'var(--color-logo-blue)', fontWeight: 700 }}>Model</th>
                  <th style={{ textAlign: 'left', padding: '0.85rem 1rem', color: 'var(--color-logo-blue)', fontWeight: 700 }}>Arm Width (Clear Opening)</th>
                  <th style={{ textAlign: 'left', padding: '0.85rem 1rem', color: 'var(--color-logo-blue)', fontWeight: 700 }}>Approx. Weight</th>
                  <th style={{ textAlign: 'left', padding: '0.85rem 1rem', color: 'var(--color-logo-blue)', fontWeight: 700 }}>Motor Power</th>
                  <th style={{ textAlign: 'left', padding: '0.85rem 1rem', color: 'var(--color-logo-blue)', fontWeight: 700 }}>Raise / Lower Time</th>
                  <th style={{ textAlign: 'left', padding: '0.85rem 1rem', color: 'var(--color-logo-blue)', fontWeight: 700 }}>Crash Rating</th>
                  <th style={{ textAlign: 'right', padding: '0.85rem 1rem', color: 'var(--color-logo-blue)', fontWeight: 700 }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {ARM_VARIANTS.map((variant) => {
                  const isSelected = variant.id === selectedVariant.id;
                  return (
                    <tr
                      key={variant.id}
                      onClick={() => setSelectedVariantId(variant.id)}
                      style={{
                        cursor: 'pointer',
                        background: isSelected ? '#EFF6FF' : 'transparent',
                        transition: 'background 0.15s ease',
                      }}
                    >
                      <td className="spec-name" style={{ fontWeight: 700, color: 'var(--color-logo-blue)' }}>
                        {variant.modelCode}
                      </td>
                      <td className="spec-val">{variant.armWidth}</td>
                      <td className="spec-val">{variant.weight}</td>
                      <td className="spec-val">{variant.motorPower}</td>
                      <td className="spec-val">4~6 Seconds</td>
                      <td className="spec-val">ASTM M30-P1 (K4)</td>
                      <td style={{ textAlign: 'right', padding: '0.75rem 1rem' }}>
                        <button
                          type="button"
                          className={isSelected ? 'btn btn-primary' : 'btn btn-outline'}
                          style={{ padding: '0.35rem 0.75rem', fontSize: '0.75rem' }}
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedVariantId(variant.id);
                          }}
                        >
                          <span>{isSelected ? 'Selected' : 'Select'}</span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        {/* 5. Technical Specifications Table */}
        <section id="specifications" className="specs-sidebar-layout" style={{ scrollMarginTop: '120px', gridTemplateColumns: '1fr' }}>
          <div className="prod-overview-card" style={{ marginBottom: 0 }}>
            <div className="prod-section-header flex-row-header">
              <div>
                <span className="prod-eyebrow">Technical Parameters</span>
                <h2 className="prod-section-title">
                  Verified Hardware Specifications ({selectedVariant.modelCode})
                </h2>
              </div>
              <span style={{ fontFamily: 'monospace', fontSize: '0.8125rem', fontWeight: 700, color: '#64748B' }}>
                {selectedVariant.modelCode}
              </span>
            </div>

            <table className="specs-table">
              <tbody>
                {resolvedSpecs.map((spec, idx) => (
                  <tr key={idx}>
                    <td className="spec-name">{spec.key}</td>
                    <td className="spec-val">{spec.value}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* 6. Engineering Overview Article */}
        {article && (
          <section
            id="articles"
            style={{
              scrollMarginTop: '120px',
              background: '#FFFFFF',
              border: '1px solid #E2E8F0',
              borderRadius: 'var(--radius-lg)',
              padding: '3rem 2.5rem',
              marginTop: '3rem',
              marginBottom: '3.5rem',
              boxShadow: '0 4px 20px rgba(10, 17, 40, 0.04)',
            }}
          >
            <div style={{ maxWidth: '920px', marginBottom: '2rem' }}>
              <h2
                style={{
                  fontFamily: "'Lexend', sans-serif",
                  fontSize: 'var(--site-h2-size)',
                  fontWeight: 800,
                  color: 'var(--color-logo-blue)',
                  lineHeight: 1.3,
                  marginBottom: '0.5rem',
                }}
              >
                {article.title}
              </h2>
            </div>

            <div
              style={{
                color: '#334155',
                fontSize: '0.9625rem',
                lineHeight: 1.75,
                display: 'flex',
                flexDirection: 'column',
                gap: '1.15rem',
                borderTop: '1px solid #F1F5F9',
                paddingTop: '1.75rem',
              }}
            >
              {article.paragraphs.map((p, idx) => (
                <p key={idx} style={{ margin: 0 }}>
                  {p}
                </p>
              ))}
            </div>
          </section>
        )}

        {/* 7. Explore Other Solutions */}
        {siblingCategories.length > 0 && (
          <section
            style={{
              background: 'var(--theme-bg-surface, #F8FAFC)',
              border: '1px solid var(--theme-border, #E2E8F0)',
              borderRadius: 'var(--radius-lg)',
              padding: '2rem 2.5rem',
              marginTop: '3rem',
            }}
          >
            <h3
              style={{
                fontFamily: "'Lexend', sans-serif",
                fontSize: '1.25rem',
                fontWeight: 700,
                color: 'var(--color-logo-blue)',
                marginBottom: '1.25rem',
              }}
            >
              Explore Other Solutions in {category.division}
            </h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: '1rem' }}>
              {siblingCategories.map((sib) => (
                <Link
                  key={sib.categorySlug}
                  href={`/products/${sib.categorySlug}`}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '1rem 1.25rem',
                    background: '#FFFFFF',
                    border: '1px solid #E2E8F0',
                    borderRadius: 'var(--radius-md)',
                    color: 'var(--color-logo-blue)',
                    textDecoration: 'none',
                    fontWeight: 600,
                    fontSize: '0.875rem',
                    transition: 'all 0.2s ease',
                  }}
                  className="sibling-cat-link"
                >
                  <span>{sib.categoryName}</span>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                    <polyline points="9 18 15 12 9 6" />
                  </svg>
                </Link>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
