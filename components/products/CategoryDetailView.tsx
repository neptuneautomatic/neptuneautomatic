'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import {
  ProductCategory,
  ProductItem,
  PRODUCT_CATEGORIES,
  resolveCanonicalCategorySlug,
} from '@/data/productsData';
import { getCategoryArticle } from '@/data/categoryArticlesData';
import { useModal } from '@/context/ModalContext';
import CrashRatedSinglePageView from './CrashRatedSinglePageView';
import CategoryFaqSection from './CategoryFaqSection';

interface Props {
  category: ProductCategory;
}

export default function CategoryDetailView({ category }: Props) {
  const { openDatasheet, openQuote } = useModal();
  const article = getCategoryArticle(category.categorySlug);
  const canonicalSlug = resolveCanonicalCategorySlug(category.categorySlug);
  const isSwingSubcategory =
    canonicalSlug === 'electromechanical-operators' || canonicalSlug === 'hydraulic-operators';
  const isMotorSubcategory =
    canonicalSlug === 'sliding-gate-operators' ||
    canonicalSlug === 'swing-gate-operators' ||
    isSwingSubcategory;

  const subGroups: string[] = [];
  for (const prod of category.products) {
    if (prod.subCategory && !subGroups.includes(prod.subCategory)) {
      subGroups.push(prod.subCategory);
    }
  }

  const [activeSubGroup, setActiveSubGroup] = useState<string>('All');

  useEffect(() => {
    if (typeof window !== 'undefined' && typeof (window as any).naplTrack === 'function') {
      (window as any).naplTrack('category_view', {
        categorySlug: category.categorySlug,
        categoryName: category.categoryName,
        division: category.division,
      });
    }
  }, [category.categorySlug, category.categoryName, category.division]);

  if (category.categorySlug === 'crash-rated-barrier') {
    return <CrashRatedSinglePageView category={category} />;
  }
  const effectiveSubGroup =
    activeSubGroup !== 'All' && subGroups.includes(activeSubGroup)
      ? activeSubGroup
      : 'All';
  const visibleGroups =
    effectiveSubGroup === 'All' ? subGroups : [effectiveSubGroup];

  const renderProductCard = (prod: ProductItem) => {
    const displayImg = prod.images[0] || category.heroImage;
    const isPowerNPark = prod.slug === 'power-n-park-app';
    return (
      <div key={prod.slug} className="hardware-model-card">
        <div className="hardware-card-content">
          {/* Image wrap */}
          {prod.listingOnly ? (
            <div className="hardware-card-img-wrap" style={{ position: 'relative' }}>
              <Image
                src={displayImg}
                alt={prod.name}
                width={300}
                height={220}
                style={{ objectFit: 'contain', width: '100%', height: '100%' }}
                loading="lazy"
              />
            </div>
          ) : (
            <Link
              href={`/products/${category.categorySlug}/${prod.slug}`}
              className="hardware-card-img-wrap"
              style={{ position: 'relative', textDecoration: 'none', cursor: 'pointer' }}
              aria-label={`View ${prod.name}`}
            >
              <Image
                src={displayImg}
                alt={prod.name}
                width={300}
                height={220}
                style={{ objectFit: 'contain', width: '100%', height: '100%' }}
                loading="lazy"
              />
            </Link>
          )}

          {/* Title & Description */}
          <div>
            <h3 className="hardware-card-title">
              {prod.listingOnly ? (
                <span>{prod.name}</span>
              ) : (
                <Link
                  href={`/products/${category.categorySlug}/${prod.slug}`}
                  style={{ color: 'inherit', textDecoration: 'none' }}
                >
                  {prod.name}
                </Link>
              )}
            </h3>
            <p
              className="hardware-card-desc"
              style={
                isPowerNPark
                  ? {
                      marginTop: '0.5rem',
                      display: 'block',
                      WebkitLineClamp: 'unset',
                      overflow: 'visible',
                    }
                  : { marginTop: '0.5rem' }
              }
            >
              {prod.shortDesc || prod.tagline}
            </p>
          </div>

          {/* Quick Specs Strip */}
          {!isPowerNPark && prod.fastFacts.length > 0 && (
            <div className="hardware-specs-strip">
              {prod.fastFacts.slice(0, 2).map((fact, idx) => (
                <div key={idx} className="hardware-spec-box">
                  <div className="hardware-spec-lbl">{fact.label}</div>
                  <div className="hardware-spec-val">{fact.value}</div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Card Action Buttons */}
        <div
          className="hardware-card-actions"
          style={{
            padding: '0.85rem 1rem',
            background: '#f1f9ff',
            borderTop: '1px solid var(--theme-border-subtle)',
            display: 'flex',
            flexDirection: isPowerNPark ? 'column' : 'row',
            flexWrap: 'wrap',
            gap: '0.5rem',
          }}
        >
          {isPowerNPark ? (
            <>
              <a
                href="https://play.google.com/store/apps/details?id=com.neptuneindia.powernpark"
                target="_blank"
                rel="noopener noreferrer"
                className="store-badge-btn google-play-btn"
                aria-label="Get POWERnPARK on Google Play"
                style={{ width: '100%', background: '#ffffff' }}
              >
                <svg className="store-svg play-svg" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M3.609 1.814L13.792 12 3.61 22.186c-.33-.2-.533-.568-.533-.976V2.79c0-.408.203-.776.532-.976zm11.246 11.248l2.083-2.083-11.83-6.685 9.747 8.768zm0 1.876l-9.747 8.768 11.83-6.685-2.083-2.083zm1.06-1.061l3.057 1.728c.84.475.84 1.25 0 1.725l-3.057 1.728-2.062-2.062 2.062-2.119z" />
                </svg>
                <div className="store-btn-text">
                  <span className="store-subtext">GET IT ON</span>
                  <strong className="store-maintext">Google Play</strong>
                </div>
                <svg className="external-arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <line x1="7" y1="17" x2="17" y2="7" />
                  <polyline points="7 7 17 7 17 17" />
                </svg>
              </a>

              <div
                className="store-badge-btn app-store-btn coming-soon-btn"
                title="iOS version coming soon"
                style={{ width: '100%', background: '#ffffff' }}
              >
                <svg className="store-svg apple-svg" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M15.97 6.37c.62-.75 1.04-1.8 0.92-2.85-.9.04-2 .6-2.64 1.34-.56.65-1.05 1.71-.92 2.74 1.01.08 2.02-.48 2.64-1.23z" />
                </svg>
                <div className="store-btn-text">
                  <span className="store-subtext">Download on</span>
                  <strong className="store-maintext">App Store</strong>
                </div>
                <span className="coming-soon-badge">Coming Soon</span>
              </div>
            </>
          ) : prod.listingOnly ? (
            <button
              type="button"
              className="btn btn-accent"
              onClick={() => openQuote(prod.name)}
              title="Enquire Now"
              style={{ flex: '1 1 100%', justifyContent: 'center' }}
            >
              <span>Enquire Now</span>
            </button>
          ) : (
            <>
              <Link
                href={`/products/${category.categorySlug}/${prod.slug}`}
                className="btn btn-outline"
                style={{ flex: '0 0 auto', justifyContent: 'center' }}
              >
                <span>Specs</span>
              </Link>

              <button
                type="button"
                className="btn btn-accent"
                onClick={() => openQuote(prod.name)}
                title="Enquire Now"
                style={{ flex: '1 1 auto', justifyContent: 'center' }}
              >
                <span>Enquire Now</span>
              </button>

              {category.categorySlug !== 'parking-guidance-solutions' &&
                category.categorySlug !== 'parking-management-solutions' && (
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() =>
                      openDatasheet({
                        productName: prod.name,
                        modelCode: prod.modelCode,
                        categoryName: category.categoryName,
                        datasheetUrl: prod.brochureUrl,
                        slug: prod.slug,
                        categorySlug: category.categorySlug,
                      })
                    }
                    title="Download Datasheet"
                    style={{ flex: '1 1 100%', justifyContent: 'center' }}
                  >
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" style={{ flexShrink: 0 }}>
                      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                      <polyline points="7 10 12 15 17 10" />
                      <line x1="12" y1="15" x2="12" y2="3" />
                    </svg>
                    <span>Download Datasheet</span>
                  </button>
                )}
            </>
          )}
        </div>
      </div>
    );
  };

  // Sibling categories in the same division
  const siblingCategories = PRODUCT_CATEGORIES.filter(
    (c) =>
      c.divisionSlug === category.divisionSlug &&
      c.categorySlug !== category.categorySlug &&
      c.categorySlug !== canonicalSlug
  );

  return (
    <div className="product-category-page" style={{ paddingTop: '140px', paddingBottom: '80px' }}>
      <div className="layout-container">
        {/* 1. Breadcrumbs */}
        <nav className="breadcrumb-nav" aria-label="Breadcrumb" style={{ marginBottom: '1.5rem' }}>
          <Link href="/">Home</Link>
          <span className="breadcrumb-separator">/</span>
          <Link href="/products">Products</Link>
          {category.divisionSlug &&
            category.divisionSlug !== 'access-control' &&
            category.divisionSlug !== category.categorySlug && (
              <>
                <span className="breadcrumb-separator">/</span>
                <Link href={`/products/${category.divisionSlug}`} style={{ color: 'var(--theme-text-muted)' }}>
                  {category.division}
                </Link>
              </>
            )}
          {isMotorSubcategory && (
            <>
              <span className="breadcrumb-separator">/</span>
              <Link href="/products/gate-motors" style={{ color: 'var(--theme-text-muted)' }}>
                Gate Motors
              </Link>
              {isSwingSubcategory && (
                <>
                  <span className="breadcrumb-separator">/</span>
                  <Link href="/products/motors/swing-motor" style={{ color: 'var(--theme-text-muted)' }}>
                    Swing Motor
                  </Link>
                </>
              )}
            </>
          )}
          <span className="breadcrumb-separator">/</span>
          <span className="breadcrumb-current">{category.categoryName}</span>
        </nav>

        {/* 2. Page Hero Banner */}
        <section className="category-hero-banner" style={{
          background: 'linear-gradient(135deg, #062179 0%, #2d50a1 60%, #385aa4 100%)',
          color: '#FFFFFF',
          borderRadius: 'var(--radius-lg)',
          padding: '3rem 2.5rem',
          marginBottom: '2.5rem',
          position: 'relative',
          overflow: 'hidden',
          boxShadow: '0 12px 30px rgba(10, 17, 40, 0.15)'
        }}>
          {/* Subtle cyan glow in background */}
          <div style={{
            position: 'absolute',
            top: '-40%',
            right: '-10%',
            width: '400px',
            height: '400px',
            background: 'radial-gradient(circle, rgba(86, 172, 221, 0.25) 0%, transparent 70%)',
            pointerEvents: 'none'
          }} />

          <div style={{ position: 'relative', zIndex: 1, maxWidth: '850px' }}>
            <div className="page-badge-eyebrow" style={{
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
              marginBottom: '1rem'
            }}>
              <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#10B981' }}></span>
              <span>{category.division} &bull; Enterprise Class</span>
            </div>

            <h1
              className="force-white-heading"
              style={{
                fontFamily: "'IBM Plex Sans', sans-serif",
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

            {Boolean(category.description || category.tagline) && (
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
            )}

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem', alignItems: 'center' }}>
              <button
                type="button"
                className="btn btn-accent"
                onClick={() => openQuote(category.categoryName)}
                style={{
                  padding: '0.85rem 1.75rem',
                  fontSize: '0.9375rem',
                  fontWeight: 700,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  borderRadius: '8px',
                }}
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4">
                  <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
                </svg>
                <span>Enquire Now</span>
              </button>

              <a
                href="#articles"
                className="btn btn-outline"
                style={{
                  background: 'rgba(255, 255, 255, 0.1)',
                  borderColor: 'rgba(255, 255, 255, 0.35)',
                  color: '#FFFFFF',
                  padding: '0.85rem 1.6rem',
                  fontSize: '0.9375rem',
                  fontWeight: 600,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  borderRadius: '8px',
                  textDecoration: 'none',
                  transition: 'all 0.2s ease',
                }}
              >
                <span>Browse Articles</span>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <line x1="12" y1="5" x2="12" y2="19" />
                  <polyline points="19 12 12 19 5 12" />
                </svg>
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

        {/* 3. Hardware Models & Available Configurations Grid */}
        <section id="hardware-models" style={{ scrollMarginTop: '120px', marginBottom: '4rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: '2rem', flexWrap: 'wrap', gap: '1rem' }}>
            <div>
              <h2 style={{
                fontFamily: "'IBM Plex Sans', sans-serif",
                fontSize: 'var(--site-h2-size)',
                fontWeight: 800,
                color: 'var(--color-logo-blue)',
                margin: 0
              }}>
                Available Models &amp; Hardware Configurations
              </h2>
            </div>
          </div>

          {subGroups.length > 0 ? (
            <div>
              {/* Category Filter Bar */}
              <div className="subcat-filter-bar" role="tablist" aria-label="Product Sub-Categories">
                <button
                  type="button"
                  role="tab"
                  aria-selected={effectiveSubGroup === 'All'}
                  className={`subcat-filter-btn ${effectiveSubGroup === 'All' ? 'active' : ''}`}
                  onClick={() => setActiveSubGroup('All')}
                >
                  <span>{isMotorSubcategory ? 'All Operators' : 'All Systems'}</span>
                </button>
                {subGroups.map((groupName) => (
                  <button
                    key={groupName}
                    type="button"
                    role="tab"
                    aria-selected={effectiveSubGroup === groupName}
                    className={`subcat-filter-btn ${effectiveSubGroup === groupName ? 'active' : ''}`}
                    onClick={() => setActiveSubGroup(groupName)}
                  >
                    <span>{groupName}</span>
                  </button>
                ))}
              </div>

              {/* Categorized Operator Groups */}
              {visibleGroups.map((groupName) => {
                const groupProducts = category.products.filter(
                  (p) => p.subCategory === groupName
                );
                return (
                  <div key={groupName} style={{ marginBottom: '2.75rem' }}>
                    <div
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        flexWrap: 'wrap',
                        gap: '0.75rem',
                        paddingBottom: '0.85rem',
                        marginBottom: '1.5rem',
                        borderBottom: '2px solid #E2E8F0',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                        <span
                          aria-hidden="true"
                          style={{
                            width: '4px',
                            height: '1.5rem',
                            borderRadius: '9999px',
                            background: 'var(--color-logo-red)',
                            display: 'inline-block',
                            flexShrink: 0,
                          }}
                        />
                        <h3
                          style={{
                            fontFamily: "'IBM Plex Sans', sans-serif",
                            fontSize: 'clamp(1.15rem, 2vw, 1.45rem)',
                            fontWeight: 800,
                            color: 'var(--color-logo-blue)',
                            margin: 0,
                          }}
                        >
                          {groupName}
                        </h3>
                      </div>
                      <span
                        style={{
                          fontSize: '0.8rem',
                          fontWeight: 700,
                          color: '#475569',
                          background: '#F1F5F9',
                          padding: '0.3rem 0.85rem',
                          borderRadius: '9999px',
                        }}
                      >
                        {groupProducts.length} {groupProducts.length === 1 ? 'Model' : 'Models'}
                      </span>
                    </div>

                    <div className="hardware-models-grid" style={{ marginBottom: '0.5rem' }}>
                      {groupProducts.map(renderProductCard)}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="hardware-models-grid">
              {category.products.map(renderProductCard)}
            </div>
          )}
        </section>

        {/* 4. SEO-Optimized Official Technical Article / Overview Section (Placed Below Hardware Models Grid) */}
        {article && (
          <section
            id="articles"
            style={{
              scrollMarginTop: '120px',
              background: '#FFFFFF',
              border: '1px solid #E2E8F0',
              borderRadius: 'var(--radius-lg)',
              padding: '3rem 2.5rem',
              marginBottom: '3.5rem',
              boxShadow: '0 4px 20px rgba(10, 17, 40, 0.04)',
            }}
          >
            <div style={{ maxWidth: '920px', marginBottom: '2rem' }}>
              <h2
                style={{
                  fontFamily: "'IBM Plex Sans', sans-serif",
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
                letterSpacing: 'var(--cds-body-02-letter-spacing, 0)',
                lineHeight: 'var(--cds-body-02-line-height, 1.5)',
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

        {/* 5. Sibling Categories Navigator */}
        {siblingCategories.length > 0 && (
          <section style={{
            background: 'var(--theme-bg-surface, #F8FAFC)',
            border: '1px solid var(--theme-border, #E2E8F0)',
            borderRadius: 'var(--radius-lg)',
            padding: '2rem 2.5rem',
            marginTop: '3rem'
          }}>
            <h3 style={{
              fontFamily: "'IBM Plex Sans', sans-serif",
              fontSize: '1.25rem',
              fontWeight: 700,
              color: 'var(--color-logo-blue)',
              marginBottom: '1.25rem'
            }}>
              Explore Other Solutions in {category.division}
            </h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: '1rem' }}>
              {siblingCategories.map((sib) => (
                <Link
                  key={sib.categorySlug}
                  href={
                    sib.categorySlug === 'strong-arm-barrier'
                      ? '/products/strong-arm-barrier'
                      : `/products/${sib.categorySlug}`
                  }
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
                    transition: 'all 0.2s ease'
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

        {/* 6. Category-Specific FAQs (6 FAQs) */}
        <CategoryFaqSection
          categorySlug={category.categorySlug}
          categoryName={category.categoryName}
        />
      </div>
    </div>
  );
}
