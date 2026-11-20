'use client';

import React from 'react';
import { PageSection } from '../visual-builder/builderTypes';
import ElementRenderer from '../visual-builder/ElementRenderer';

interface CategoryLivePreviewProps {
  name: string;
  slug: string;
  division?: string;
  title?: string;
  description?: string;
  heroImage?: string;
  seoContent?: string;
  products?: any[];
  highlights?: string[];
  visualSections?: PageSection[];
}

export default function CategoryLivePreview({
  name,
  slug,
  division = 'Access Automation',
  title,
  description,
  heroImage,
  seoContent,
  products = [],
  highlights = [],
  visualSections,
}: CategoryLivePreviewProps) {
  const displayName = name || 'Product Category Title';
  const displayTitle = title || `${displayName} Systems`;
  const displayDesc =
    description ||
    'High-throughput perimeter security, crash-tested barrier engineering, and intelligent access management hardware engineered for continuous 24/7 duty.';
  const displayHero =
    heroImage ||
    'https://images.unsplash.com/photo-1590674899484-d5640e854abe?auto=format&fit=crop&w=1600&q=80';

  // Sample placeholder products if none provided
  const displayProducts =
    products && products.length > 0
      ? products
      : [
          {
            name: `${displayName} Pro 5000`,
            modelCode: 'NAPL-500',
            shortDesc: 'Continuous duty high-speed actuation with brushless DC motor and optical encoder.',
            image: '/assets/images/boom-barrier.png',
          },
          {
            name: `${displayName} Enterprise Heavy`,
            modelCode: 'NAPL-900HD',
            shortDesc: 'Crash-rated industrial gate operator with anti-crush hydraulic deceleration.',
            image: '/assets/images/boom-barrier.png',
          },
          {
            name: `${displayName} Smart IoT`,
            modelCode: 'NAPL-IOT-4',
            shortDesc: 'Integrated RFID, FASTag, and ANPR vehicular access reader hub.',
            image: '/assets/images/boom-barrier.png',
          },
        ];

  return (
    <div style={{ backgroundColor: '#FFFFFF', minHeight: '100%', color: '#1E293B', fontFamily: "'Lexend', sans-serif" }}>
      {/* 1. Category Hero Banner with White H1 */}
      <section
        className="category-hero-banner"
        style={{
          position: 'relative',
          padding: '48px 32px',
          background: `linear-gradient(rgba(10, 17, 40, 0.88), rgba(1, 53, 139, 0.92)), url('${displayHero}') center/cover no-repeat`,
          color: '#FFFFFF',
        }}
      >
        <div style={{ maxWidth: '1120px', margin: '0 auto' }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', background: 'rgba(255,255,255,0.15)', padding: '4px 12px', borderRadius: '999px', fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '16px' }}>
            <span>{division}</span>
            <span>&bull;</span>
            <span>Neptune Automatic Certified</span>
          </div>

          <h1
            className="force-white-heading"
            style={{
              fontSize: 'var(--site-h1-size, clamp(2rem, 3.5vw, 2.75rem))',
              fontWeight: 800,
              lineHeight: 1.2,
              marginBottom: '14px',
              color: '#FFFFFF',
              WebkitTextFillColor: '#FFFFFF',
            }}
          >
            {displayName}
          </h1>

          <p style={{ fontSize: '1.05rem', color: '#E2E8F0', maxWidth: '780px', lineHeight: 1.6, margin: 0 }}>
            {displayDesc}
          </p>

          <div style={{ display: 'flex', gap: '12px', marginTop: '24px', flexWrap: 'wrap' }}>
            <span style={{ background: 'rgba(255,255,255,0.1)', border: '1px solid rgba(255,255,255,0.2)', padding: '6px 14px', borderRadius: '6px', fontSize: '0.8rem', color: '#FFFFFF' }}>
              ✓ 100% Continuous Duty Motors
            </span>
            <span style={{ background: 'rgba(255,255,255,0.1)', border: '1px solid rgba(255,255,255,0.2)', padding: '6px 14px', borderRadius: '6px', fontSize: '0.8rem', color: '#FFFFFF' }}>
              ✓ ISO 9001:2015 Manufacturing
            </span>
            <span style={{ background: 'rgba(255,255,255,0.1)', border: '1px solid rgba(255,255,255,0.2)', padding: '6px 14px', borderRadius: '6px', fontSize: '0.8rem', color: '#FFFFFF' }}>
              ✓ Pan-India SLA Support
            </span>
          </div>
        </div>
      </section>

      {/* 2. Visual Sections (if configured in Visual Builder) */}
      {visualSections && visualSections.length > 0 && (
        <div style={{ maxWidth: '1120px', margin: '32px auto', padding: '0 20px' }}>
          {visualSections.map((sec) => (
            <div key={sec.id} style={{ marginBottom: '24px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: sec.columns.map(c => `${c.widthPercent}%`).join(' '), gap: '16px' }}>
                {sec.columns.map((col) => (
                  <div key={col.id}>
                    {col.elements.map((el) => (
                      <ElementRenderer key={el.id} element={el} />
                    ))}
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* 3. Hardware Models Showcase Grid */}
      <section style={{ maxWidth: '1120px', margin: '0 auto', padding: '40px 20px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: '24px', flexWrap: 'wrap', gap: '12px' }}>
          <div>
            <span style={{ fontSize: '0.75rem', fontWeight: 700, color: '#D32628', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
              Verified Hardware
            </span>
            <h2 style={{ fontSize: 'var(--site-h2-size, 1.85rem)', fontWeight: 800, color: '#01358B', margin: '4px 0 0 0' }}>
              Available {displayName} Models ({displayProducts.length})
            </h2>
          </div>
          <span style={{ fontSize: '0.82rem', color: '#64748B' }}>
            Category URL: <code>/products/{slug || 'category-slug'}</code>
          </span>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '20px' }}>
          {displayProducts.map((p, idx) => (
            <div
              key={idx}
              style={{
                background: '#FFFFFF',
                border: '1px solid #E2E8F0',
                borderRadius: '12px',
                padding: '20px',
                boxShadow: '0 2px 10px rgba(0,0,0,0.04)',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
              }}
            >
              <div>
                <div style={{ width: '100%', height: '140px', background: '#F8FAFC', borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '14px' }}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={p.image || '/assets/images/boom-barrier.png'}
                    alt={p.name}
                    style={{ maxHeight: '110px', maxWidth: '85%', objectFit: 'contain' }}
                  />
                </div>
                <div style={{ fontSize: '0.72rem', fontWeight: 700, color: '#01358B', textTransform: 'uppercase' }}>
                  Model: {p.modelCode || 'NAPL-STD'}
                </div>
                <h3 style={{ fontSize: 'var(--site-h3-size, 1.15rem)', fontWeight: 700, color: '#0F172A', margin: '4px 0 8px 0' }}>
                  {p.name}
                </h3>
                <p style={{ fontSize: '0.82rem', color: '#64748B', lineHeight: 1.5, margin: 0 }}>
                  {p.shortDesc || 'Industrial-grade access automation hardware.'}
                </p>
              </div>

              <div style={{ marginTop: '16px', paddingTop: '12px', borderTop: '1px solid #F1F5F9', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: '0.8rem', fontWeight: 700, color: '#01358B' }}>View Specifications &rarr;</span>
                <span style={{ background: '#EFF6FF', color: '#01358B', padding: '3px 8px', borderRadius: 4, fontSize: '0.72rem', fontWeight: 600 }}>In Stock</span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 4. Rich SEO Articles & Technical Copy Section */}
      <section style={{ maxWidth: '1120px', margin: '0 auto', padding: '0 20px 40px 20px' }}>
        <div style={{ background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: '12px', padding: '32px' }}>
          <span style={{ fontSize: '0.75rem', fontWeight: 700, color: '#D32628', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
            Technical Scope &amp; Deployment Guide
          </span>
          <h2 style={{ fontSize: 'var(--site-h2-size, 1.85rem)', fontWeight: 800, color: '#01358B', margin: '6px 0 16px 0' }}>
            {displayName} Solutions in India
          </h2>

          {seoContent ? (
            <div
              style={{ fontSize: '0.92rem', lineHeight: 1.7, color: '#475569' }}
              dangerouslySetInnerHTML={{ __html: seoContent }}
            />
          ) : (
            <div style={{ fontSize: '0.92rem', lineHeight: 1.7, color: '#475569' }}>
              <p>
                Neptune Automatic delivers advanced {displayName.toLowerCase()} engineered to exceed demanding perimeter requirements across high-traffic enterprise facilities, toll corridors, logistics depots, and smart city infrastructure throughout India.
              </p>
              <p>
                Our precision-manufactured systems incorporate 100% continuous duty brushless DC (BLDC) actuators, micro-gap photocells, optical safety beams, and loop detector inputs for seamless integration with RFID, UHF, biometric, and FASTag automated toll architectures.
              </p>
            </div>
          )}
        </div>
      </section>

      {/* 5. Consultation & Contact CTA Banner */}
      <section style={{ maxWidth: '1120px', margin: '0 auto 40px auto', padding: '0 20px' }}>
        <div style={{ background: 'linear-gradient(135deg, #0A1128 0%, #1A2E5A 100%)', color: '#FFFFFF', borderRadius: '12px', padding: '32px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '20px' }}>
          <div>
            <h2 className="force-white-heading" style={{ fontSize: 'var(--site-h2-size, 1.85rem)', fontWeight: 800, color: '#FFFFFF', margin: '0 0 6px 0' }}>
              Ready to Upgrade Premise Access with {displayName}?
            </h2>
            <p style={{ fontSize: '0.92rem', color: '#CBD5E1', margin: 0, maxWidth: '650px' }}>
              Consult our certified application engineers for site layout assessment, civil foundation drawings, and formal commercial proposals.
            </p>
          </div>
          <button
            type="button"
            style={{ background: '#01358B', color: '#FFFFFF', border: 'none', padding: '12px 24px', borderRadius: '6px', fontWeight: 700, fontSize: '0.9rem', cursor: 'pointer' }}
          >
            Contact Engineering Team &rarr;
          </button>
        </div>
      </section>
    </div>
  );
}
