'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { ProductCategory, ProductItem } from '@/data/productsData';
import { useModal } from '@/context/ModalContext';

interface Props {
  category: ProductCategory;
  product: ProductItem;
}

export default function ProductDetailView({ category, product }: Props) {
  const { openDatasheet, openQuote } = useModal();
  const [selectedImg, setSelectedImg] = useState<string>(product.images[0] || category.heroImage);

  // Other products in the same category
  const relatedProducts = category.products.filter((p) => p.slug !== product.slug);

  return (
    <div className="product-detail-page" style={{ paddingTop: '140px', paddingBottom: '80px' }}>
      <div className="layout-container">
        {/* 1. Breadcrumb Navigation */}
        <nav className="prod-breadcrumb" aria-label="Breadcrumb" style={{ marginBottom: '1.5rem' }}>
          <Link href="/">Home</Link>
          <span className="prod-breadcrumb-sep">/</span>
          <Link href="/products">Products</Link>
          <span className="prod-breadcrumb-sep">/</span>
          {category.categorySlug === 'strong-arm-barrier' ? (
            <Link href={`/products/${category.divisionSlug}`}>{category.division}</Link>
          ) : (
            <Link href={`/products/${category.categorySlug}`}>{category.categoryName}</Link>
          )}
          <span className="prod-breadcrumb-sep">/</span>
          <span className="prod-breadcrumb-current">{product.name}</span>
        </nav>

        {/* 2. Product Hero Showcase Card */}
        <div className="prod-detail-hero-card">
          {/* Left: Gallery & Fast Facts */}
          <div className="prod-gallery-col">
            <div className="prod-main-display">
              <Image
                src={selectedImg}
                alt={product.name}
                width={500}
                height={380}
                style={{ objectFit: 'contain', width: '100%', height: '100%' }}
                priority
              />
              <span className="hardware-badge-flagship">Enterprise Grade</span>
            </div>

            {/* Thumbnails strip (if multiple images) */}
            {product.images.length > 1 && (
              <div className="prod-thumb-strip">
                {product.images.map((img, idx) => (
                  <button
                    key={idx}
                    type="button"
                    className={`prod-thumb-btn ${selectedImg === img ? 'active' : ''}`}
                    onClick={() => setSelectedImg(img)}
                    title={`View angle ${idx + 1}`}
                  >
                    <Image
                      src={img}
                      alt={`Angle ${idx + 1}`}
                      width={70}
                      height={50}
                      style={{ objectFit: 'contain', width: '100%', height: '100%' }}
                    />
                  </button>
                ))}
              </div>
            )}

            {/* Fast Facts Grid */}
            <div className="prod-fast-facts-grid">
              {product.fastFacts.map((fact, idx) => (
                <div key={idx} className="prod-fact-box">
                  <div className="prod-fact-label">{fact.label}</div>
                  <div className="prod-fact-val">{fact.value}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Right: Meta Information & Procurement Actions */}
          <div className="prod-info-col">
            <div>
              <div className="prod-eyebrow">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <rect x="4" y="4" width="16" height="16" rx="2" ry="2" />
                  <rect x="9" y="9" width="6" height="6" />
                </svg>
                <span>{category.categoryName} &bull; {category.division}</span>
              </div>

              <h1 className="prod-title">{product.name}</h1>
              <p className="prod-tagline">{product.tagline}</p>
              
              <div className="prod-desc-lead" style={{ whiteSpace: 'pre-line' }}>
                {product.description}
              </div>

              {product.features.length > 0 && (
                <div style={{ marginTop: '1.25rem' }}>
                  <div className="prod-core-highlights-title">Core Engineering Highlights:</div>
                  <ul className="prod-core-highlights-list">
                    {product.features.map((feat, idx) => (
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
                  onClick={() => openQuote(product.name)}
                  style={{ flex: 1, minWidth: 'min(100%, 170px)', justifyContent: 'center' }}
                >
                  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4">
                    <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
                  </svg>
                  <span>Enquire Now</span>
                </button>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => openDatasheet({
                    productName: product.name,
                    modelCode: product.modelCode,
                    categoryName: category.categoryName,
                    datasheetUrl: product.brochureUrl,
                    slug: product.slug,
                    categorySlug: category.categorySlug,
                  })}
                  style={{ flex: 1, minWidth: 'min(100%, 190px)', justifyContent: 'center' }}
                >
                  <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4">
                    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                    <polyline points="7 10 12 15 17 10" />
                    <line x1="12" y1="15" x2="12" y2="3" />
                  </svg>
                  <span>Download Datasheet</span>
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* 3. Technical Parameters Table */}
        <div className="specs-sidebar-layout" style={{ gridTemplateColumns: '1fr' }}>
          {/* Specs Table Column */}
          <div className="prod-overview-card" style={{ marginBottom: 0 }}>
            <div className="prod-section-header flex-row-header">
              <div>
                <span className="prod-eyebrow">Technical Parameters</span>
                <h2 className="prod-section-title">Verified Hardware Specifications</h2>
              </div>
              <span style={{ fontFamily: 'monospace', fontSize: '0.8125rem', fontWeight: 700, color: '#64748B' }}>
                {product.modelCode}
              </span>
            </div>

            <table className="specs-table">
              <tbody>
                {product.specs.map((spec, idx) => (
                  <tr key={idx}>
                    <td className="spec-name">{spec.key}</td>
                    <td className="spec-val">{spec.value}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* 4. Engineering Architecture & Kinematic Overview */}
        <div className="prod-overview-card">
          <div className="prod-section-header flex-row-header">
            <div>
              <span className="prod-eyebrow">Engineering R&amp;D Architecture</span>
              <h2 className="prod-section-title">Kinematics &amp; Design Rationale</h2>
            </div>
            <span className="badge" style={{ background: '#EFF6FF', color: 'var(--color-logo-blue)' }}>
              Neptune R&amp;D Facility
            </span>
          </div>

          <div className="prod-overview-body">
            <p>
              The {product.name} represents Neptune Automatic&apos;s commitment to continuous industrial-grade performance. Engineered and fabricated at our state-of-the-art facility, every mechanical assembly undergoes rigorous cyclic fatigue analysis to ensure uncompromised uptime in mission-critical perimeter deployments.
            </p>
            <p>
              Equipped with heavy-gauge weather-sealed housings, precision counterbalancing, and microcomputer-regulated torque deceleration, this system delivers seamless operation with zero mechanical bounce or backlash across all climatic zones in India.
            </p>
            <p>
              Native telemetry support for Wiegand, RS-485, and dry contact relays ensures drop-in compatibility with FASTag RFID readers, automatic number plate recognition (ANPR) cameras, safety ground loops, and building management controllers.
            </p>
          </div>
        </div>

        {/* 5. Key Engineering Subsystems & Technology */}
        {product.slug !== 'faac-c720-c721-gearmotor' && category.categorySlug === 'automatic-boom-barrier' && (
          <div style={{ marginBottom: '2.5rem' }}>
            <div className="prod-section-header">
              <span className="prod-eyebrow">Industrial Engineering</span>
              <h2 className="prod-section-title">Key Engineering Subsystems &amp; Technology</h2>
            </div>

            <div className="subsystems-grid">
              <div className="subsystem-card">
                <div className="subsystem-num">01</div>
                <h3 className="subsystem-title">Precision Actuation Kinematics</h3>
                <p className="subsystem-desc">
                  High-torque motor and hardened gearbox linkage convert mechanical power smoothly, automatically decelerating at limits to eliminate mechanical shock.
                </p>
              </div>

              <div className="subsystem-card">
                <div className="subsystem-num">02</div>
                <h3 className="subsystem-title">Counterbalance Spring Balancing</h3>
                <p className="subsystem-desc">
                  Calibrated compression springs ensure exact mechanical equilibrium, enabling effortless manual lifting during power outages and reducing operating thermal loads by over 60%.
                </p>
              </div>

              <div className="subsystem-card">
                <div className="subsystem-num">03</div>
                <h3 className="subsystem-title">Heavy Corrosion-Resistant Enclosure</h3>
                <p className="subsystem-desc">
                  Heavy-gauge cold-rolled steel treated with zinc phosphating and electrostatic polyester powder coating to withstand aggressive industrial grit, salt, and heavy monsoons.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* 6. Other Models in this Subcategory */}
        {relatedProducts.length > 0 && (
          <div style={{ marginTop: '3.5rem', marginBottom: '2.5rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
              <div>
                <span className="prod-eyebrow">Category Models</span>
                <h2 style={{ fontFamily: "'Lexend', sans-serif", fontSize: 'var(--site-h2-size)', fontWeight: 800, color: 'var(--color-logo-blue)', margin: 0 }}>
                  Other Models in {category.categoryName}
                </h2>
              </div>
              <Link
                href={`/products/${category.categorySlug}`}
                className="btn btn-outline"
                style={{ fontSize: '0.8125rem', padding: '0.5rem 1rem' }}
              >
                <span>View All {category.products.length} Models &rarr;</span>
              </Link>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '1.5rem' }}>
              {relatedProducts.slice(0, 3).map((rel) => (
                <div key={rel.slug} className="hardware-model-card">
                  <div className="hardware-card-content">
                    <Link
                      href={`/products/${category.categorySlug}/${rel.slug}`}
                      className="hardware-card-img-wrap"
                      style={{ aspectRatio: '16/10', position: 'relative', textDecoration: 'none', cursor: 'pointer' }}
                      aria-label={`View ${rel.name}`}
                    >
                      <Image
                        src={rel.images[0] || category.heroImage}
                        alt={rel.name}
                        width={280}
                        height={180}
                        style={{ objectFit: 'contain', width: '100%', height: '100%' }}
                        loading="lazy"
                      />
                    </Link>
                    <h4 className="hardware-card-title" style={{ fontSize: 'var(--site-h4-size)' }}>
                      <Link href={`/products/${category.categorySlug}/${rel.slug}`} style={{ color: 'inherit', textDecoration: 'none' }}>
                        {rel.name}
                      </Link>
                    </h4>
                    <p className="hardware-card-desc" style={{ fontSize: '0.75rem' }}>
                      {rel.shortDesc}
                    </p>
                  </div>
                  <div className="hardware-card-actions" style={{ padding: '0.75rem 1rem', background: '#f1f9ff', borderTop: '1px solid var(--theme-border-subtle)', display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                    <Link
                      href={`/products/${category.categorySlug}/${rel.slug}`}
                      className="btn btn-outline"
                      style={{ flex: '0 0 auto', justifyContent: 'center' }}
                    >
                      <span>Specs</span>
                    </Link>
                    <button
                      type="button"
                      className="btn btn-accent"
                      style={{ flex: '1 1 auto', justifyContent: 'center' }}
                      onClick={() => openQuote(rel.name)}
                    >
                      <span>Enquire Now</span>
                    </button>
                    <button
                      type="button"
                      className="btn btn-primary"
                      style={{ flex: '1 1 100%', justifyContent: 'center' }}
                      onClick={() =>
                        openDatasheet({
                          productName: rel.name,
                          modelCode: rel.modelCode,
                          categoryName: category.categoryName,
                          datasheetUrl: rel.brochureUrl,
                          slug: rel.slug,
                          categorySlug: category.categorySlug,
                        })
                      }
                    >
                      <span>Download Datasheet</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 8. Return Link */}
        <div style={{ textAlign: 'center', marginTop: '3rem' }}>
          <Link
            href={
              category.categorySlug === 'strong-arm-barrier'
                ? `/products/${category.divisionSlug}`
                : `/products/${category.categorySlug}`
            }
            className="btn btn-outline"
          >
            <span>
              &larr; Return to{' '}
              {category.categorySlug === 'strong-arm-barrier'
                ? category.division
                : `${category.categoryName} Overview`}
            </span>
          </Link>
        </div>
      </div>
    </div>
  );
}
