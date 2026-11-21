'use client';

import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useModal } from '@/context/ModalContext';

export default function WhyNeptuneView() {
  const { openQuote } = useModal();

  return (
    <div className="product-category-page why-neptune-page" style={{ paddingTop: '140px', paddingBottom: '80px' }}>
      <div className="layout-container">
        {/* 1. Breadcrumbs Navigation (Exact theme of products/automatic-boom-barrier) */}
        <nav className="breadcrumb-nav" aria-label="Breadcrumb" style={{ marginBottom: '1.5rem' }}>
          <Link href="/">Home</Link>
          <span className="breadcrumb-separator">/</span>
          <span className="breadcrumb-current">Why Neptune</span>
        </nav>

        {/* 2. Hero Banner (category-hero-banner with exact gradient, cyan glow, eyebrow badge, action buttons) */}
        <section
          className="category-hero-banner"
          style={{
            background: 'linear-gradient(135deg, #0A1128 0%, #101F42 60%, #1A2E5A 100%)',
            color: '#FFFFFF',
            borderRadius: 'var(--radius-lg)',
            padding: '3rem 2.5rem',
            marginBottom: '3rem',
            position: 'relative',
            overflow: 'hidden',
            boxShadow: '0 12px 30px rgba(10, 17, 40, 0.15)',
          }}
        >
          {/* Subtle cyan glow in background */}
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

          <div style={{ position: 'relative', zIndex: 1, maxWidth: '850px' }}>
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
              <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#10B981' }}></span>
              <span>Established in 2005 &bull; Make in India</span>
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
              Why Neptune Automatic
            </h1>

            <p
              style={{
                fontSize: '1.0625rem',
                lineHeight: 1.6,
                color: '#FFFFFF',
                marginBottom: '2rem',
                maxWidth: '780px',
              }}
            >
              Leading company in India for Parking Management, Security and Access automation, driving transformative solutions that empower businesses across diverse sectors.
            </p>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem', alignItems: 'center' }}>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => openQuote('Turnkey Corporate Procurement')}
                style={{ padding: '0.85rem 1.6rem', fontWeight: 700 }}
              >
                <span>Request Turnkey Project Proposal</span>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <line x1="5" y1="12" x2="19" y2="12" />
                  <polyline points="12 5 19 12 12 19" />
                </svg>
              </button>

              <a
                href="#about-us"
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
                <span>About Us</span>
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

        {/* 3. SECTION: About US */}
        <section id="about-us" style={{ scrollMarginTop: '120px', marginBottom: '4rem' }}>
          <div style={{ marginBottom: '1.75rem' }}>
            <span className="prod-eyebrow" style={{ display: 'block', marginBottom: '0.25rem' }}>
              Corporate Heritage &amp; Foundation
            </span>
            <h2
              style={{
                fontFamily: "'Lexend', sans-serif",
                fontSize: 'var(--site-h2-size)',
                fontWeight: 800,
                color: 'var(--color-logo-blue)',
                margin: 0,
              }}
            >
              About US
            </h2>
          </div>

          <div
            className="prod-overview-card"
            style={{
              padding: '2.5rem',
              marginBottom: 0,
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
              gap: '2.5rem',
              alignItems: 'center',
            }}
          >
            <div>
              <p style={{ fontSize: '1rem', lineHeight: 1.75, color: '#334155', marginBottom: '1.25rem' }}>
                Established in 2005, Neptune Automatic is now a leading company in India for Parking Management, Security and Access automation, driving transformative solutions that empower businesses across diverse sectors. As one of the prominent suppliers, our unwavering commitment to innovation and excellence has positioned us as a trusted leader offering Pedestrian Access, Vehicle Movement Control, Hostile Vehicle Mitigation and Parking Management Solution.
              </p>
              <p style={{ fontSize: '1rem', lineHeight: 1.75, color: '#334155', marginBottom: '1.75rem' }}>
                We take immense pride in our &apos;Made in India&apos; manufacturing process, which ensures the utmost quality, reliability, and efficiency while aligning with the &apos;Make in India&apos; initiative. At Neptune Automatic, our commitment to excellence extends beyond technology, encompassing the delivery of exceptional value, efficiency, security and convenience. Join us as we venture to the cutting edge of automation, where precision and boundless opportunities converge.
              </p>

              <div className="prod-feature-checklist" style={{ borderTop: '1px solid #E2E8F0', paddingTop: '1.25rem' }}>
                <div className="prod-check-item">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#10B981" strokeWidth="2.5" style={{ flexShrink: 0, marginTop: '2px' }}>
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                  <span style={{ fontWeight: 700, color: 'var(--color-logo-blue)' }}>Established in 2005 in India</span>
                </div>
                <div className="prod-check-item">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#10B981" strokeWidth="2.5" style={{ flexShrink: 0, marginTop: '2px' }}>
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                  <span style={{ fontWeight: 700, color: 'var(--color-logo-blue)' }}>&apos;Make in India&apos; Certified Plant</span>
                </div>
                <div className="prod-check-item">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#10B981" strokeWidth="2.5" style={{ flexShrink: 0, marginTop: '2px' }}>
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                  <span style={{ fontWeight: 700, color: 'var(--color-logo-blue)' }}>Hostile Vehicle Mitigation</span>
                </div>
                <div className="prod-check-item">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#10B981" strokeWidth="2.5" style={{ flexShrink: 0, marginTop: '2px' }}>
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                  <span style={{ fontWeight: 700, color: 'var(--color-logo-blue)' }}>Pan-India Direct OEM Support</span>
                </div>
              </div>
            </div>

            <div
              style={{
                position: 'relative',
                height: '380px',
                borderRadius: 'var(--radius-lg)',
                overflow: 'hidden',
                border: '1px solid #E2E8F0',
                boxShadow: '0 8px 24px rgba(10, 17, 40, 0.08)',
              }}
            >
              <Image
                src="/assets/images/about-neptune.jpg"
                alt="Neptune Automatic About Us"
                fill
                sizes="(max-width: 768px) 100vw, 450px"
                style={{ objectFit: 'cover' }}
              />
              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  background: 'linear-gradient(to top, rgba(10, 17, 40, 0.85) 0%, rgba(10, 17, 40, 0.15) 55%, transparent 100%)',
                }}
              />
              <div
                style={{
                  position: 'absolute',
                  bottom: '16px',
                  left: '16px',
                  right: '16px',
                  background: 'rgba(255, 255, 255, 0.95)',
                  backdropFilter: 'blur(8px)',
                  padding: '1rem 1.25rem',
                  borderRadius: 'var(--radius-md)',
                  color: 'var(--theme-text-primary)',
                  boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
                }}
              >
                <div style={{ fontWeight: 800, fontSize: '0.95rem', color: 'var(--color-logo-blue)' }}>
                  &apos;Make in India&apos; Manufacturing
                </div>
                <div style={{ fontSize: '0.8rem', color: '#64748B', marginTop: '2px' }}>
                  Precision fabrication, certified quality &amp; nationwide excellence
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* 4. SECTION: DEFINING OUR FUTURE */}
        <section id="defining-future" style={{ scrollMarginTop: '120px', marginBottom: '4rem' }}>
          <div style={{ marginBottom: '1.75rem' }}>
            <span className="prod-eyebrow" style={{ display: 'block', marginBottom: '0.25rem' }}>
              Strategic Purpose &amp; Growth Blueprint
            </span>
            <h2
              style={{
                fontFamily: "'Lexend', sans-serif",
                fontSize: 'var(--site-h2-size)',
                fontWeight: 800,
                color: 'var(--color-logo-blue)',
                margin: 0,
              }}
            >
              DEFINING OUR FUTURE
            </h2>
          </div>

          {/* OUR MISSION Lead Card */}
          <div
            style={{
              background: '#FFFFFF',
              border: '1px solid var(--theme-border)',
              borderLeft: '4px solid var(--color-logo-blue)',
              borderRadius: 'var(--radius-lg)',
              padding: '2rem 2.25rem',
              marginBottom: '2rem',
              boxShadow: '0 4px 14px rgba(10, 17, 40, 0.04)',
            }}
          >
            <div style={{ display: 'inline-block', backgroundColor: '#EFF6FF', color: 'var(--color-logo-blue)', fontSize: '0.78rem', fontWeight: 800, padding: '0.25rem 0.75rem', borderRadius: 9999, letterSpacing: '0.08em', textTransform: 'uppercase', marginBottom: '0.75rem' }}>
              OUR MISSION
            </div>
            <p style={{ fontSize: '1.05rem', lineHeight: 1.75, color: '#1E293B', margin: 0, fontWeight: 500 }}>
              We endeavour to function and deliver world-class solutions, abiding by the four fundamentals of quality, technical excellence, sustainable innovation and exceptional service. Our strong work ethic, market experience and quality-focus are tools that help us build products that are intuitive, reliable and economical.
            </p>
          </div>

          {/* 4 Pillars Grid (01 Mission, 02 Vision, 03 Value, 04 Goals) */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
              gap: '1.5rem',
            }}
          >
            {/* 01 — Mission */}
            <div
              className="hardware-model-card"
              style={{
                padding: '2rem 1.75rem',
                borderTop: '4px solid #0284C7',
                background: '#FFFFFF',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
                <span style={{ fontFamily: 'monospace', fontWeight: 800, fontSize: '0.85rem', color: '#0284C7', backgroundColor: '#EFF6FF', padding: '0.2rem 0.6rem', borderRadius: 9999 }}>
                  01
                </span>
                <div style={{ width: 40, height: 40, borderRadius: 10, backgroundColor: '#F0F9FF', color: '#0284C7', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                    <circle cx="12" cy="12" r="10" />
                    <circle cx="12" cy="12" r="6" />
                    <circle cx="12" cy="12" r="2" />
                  </svg>
                </div>
              </div>
              <h3 style={{ fontFamily: "'Lexend', sans-serif", fontSize: '1.15rem', fontWeight: 800, color: 'var(--color-logo-blue)', marginBottom: '0.75rem' }}>
                01 — Mission
              </h3>
              <p style={{ fontSize: '0.925rem', lineHeight: 1.65, color: '#475569', margin: 0 }}>
                To provide innovative security and access solutions that ensure safety and convenience for every client.
              </p>
            </div>

            {/* 02 — Vision */}
            <div
              className="hardware-model-card"
              style={{
                padding: '2rem 1.75rem',
                borderTop: '4px solid #D32628',
                background: '#FFFFFF',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
                <span style={{ fontFamily: 'monospace', fontWeight: 800, fontSize: '0.85rem', color: '#D32628', backgroundColor: '#FEF2F2', padding: '0.2rem 0.6rem', borderRadius: 9999 }}>
                  02
                </span>
                <div style={{ width: 40, height: 40, borderRadius: 10, backgroundColor: '#FEF2F2', color: '#D32628', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                    <circle cx="12" cy="12" r="3" />
                  </svg>
                </div>
              </div>
              <h3 style={{ fontFamily: "'Lexend', sans-serif", fontSize: '1.15rem', fontWeight: 800, color: 'var(--color-logo-blue)', marginBottom: '0.75rem' }}>
                02 — Vision
              </h3>
              <p style={{ fontSize: '0.925rem', lineHeight: 1.65, color: '#475569', margin: 0 }}>
                To be the global leader in advanced security and access control systems, Parking management solutions.
              </p>
            </div>

            {/* 03 — Value */}
            <div
              className="hardware-model-card"
              style={{
                padding: '2rem 1.75rem',
                borderTop: '4px solid #D97706',
                background: '#FFFFFF',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
                <span style={{ fontFamily: 'monospace', fontWeight: 800, fontSize: '0.85rem', color: '#D97706', backgroundColor: '#FFFBEB', padding: '0.2rem 0.6rem', borderRadius: 9999 }}>
                  03
                </span>
                <div style={{ width: 40, height: 40, borderRadius: 10, backgroundColor: '#FFFBEB', color: '#D97706', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                    <path d="M12 3v18M5 8l7-5 7 5M5 8v6a4 4 0 0 0 8 0V8M19 8v6a4 4 0 0 1-8 0V8M2 19h20" />
                  </svg>
                </div>
              </div>
              <h3 style={{ fontFamily: "'Lexend', sans-serif", fontSize: '1.15rem', fontWeight: 800, color: 'var(--color-logo-blue)', marginBottom: '0.75rem' }}>
                03 — Value
              </h3>
              <p style={{ fontSize: '0.925rem', lineHeight: 1.65, color: '#475569', margin: 0 }}>
                Commitment to excellence, customer satisfaction, innovation, and integrity in every product and service.
              </p>
            </div>

            {/* 04 — Goals */}
            <div
              className="hardware-model-card"
              style={{
                padding: '2rem 1.75rem',
                borderTop: '4px solid #2563EB',
                background: '#FFFFFF',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
                <span style={{ fontFamily: 'monospace', fontWeight: 800, fontSize: '0.85rem', color: '#2563EB', backgroundColor: '#EEF2FF', padding: '0.2rem 0.6rem', borderRadius: 9999 }}>
                  04
                </span>
                <div style={{ width: 40, height: 40, borderRadius: 10, backgroundColor: '#EFF6FF', color: '#2563EB', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                    <path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6" />
                    <path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18" />
                    <path d="M4 22h16" />
                    <path d="M10 14.66V17c0 .55-.45 1-1 1H7v4h10v-4h-2c-.55 0-1-.45-1-1v-2.34" />
                    <path d="M6 4h12v7a6 6 0 0 1-12 0V4z" />
                  </svg>
                </div>
              </div>
              <h3 style={{ fontFamily: "'Lexend', sans-serif", fontSize: '1.15rem', fontWeight: 800, color: 'var(--color-logo-blue)', marginBottom: '0.75rem' }}>
                04 — Goals
              </h3>
              <p style={{ fontSize: '0.925rem', lineHeight: 1.65, color: '#475569', margin: 0 }}>
                To continually innovate, expand our product range, and maintain the highest standards of quality and customer service.
              </p>
            </div>
          </div>
        </section>

        {/* 5. SECTION: USP */}
        <section id="usp" style={{ scrollMarginTop: '120px', marginBottom: '4rem' }}>
          <div style={{ marginBottom: '1.75rem' }}>
            <span className="prod-eyebrow" style={{ display: 'block', marginBottom: '0.25rem' }}>
              Distinctive Competitive Advantages
            </span>
            <h2
              style={{
                fontFamily: "'Lexend', sans-serif",
                fontSize: 'var(--site-h2-size)',
                fontWeight: 800,
                color: 'var(--color-logo-blue)',
                margin: 0,
              }}
            >
              USP
            </h2>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
              gap: '1.25rem',
            }}
          >
            {/* 1 */}
            <div
              className="hardware-model-card"
              style={{
                padding: '2rem 1.5rem',
                background: '#FFFFFF',
                border: '1px solid var(--theme-border)',
                borderRadius: 'var(--radius-lg)',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'flex-start',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.25rem' }}>
                <span style={{ fontSize: '0.78rem', fontWeight: 800, color: 'var(--color-logo-blue)', backgroundColor: '#EFF6FF', padding: '0.25rem 0.65rem', borderRadius: 9999 }}>
                  01
                </span>
                <div style={{ width: 44, height: 44, borderRadius: 12, backgroundColor: '#EFF6FF', color: 'var(--color-logo-blue)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                    <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon>
                  </svg>
                </div>
              </div>
              <h3 style={{ fontFamily: "'Lexend', sans-serif", fontSize: '1.05rem', fontWeight: 700, color: '#0F172A', lineHeight: 1.45, margin: 0 }}>
                1st to introduce concept of automatic boom barrier in india
              </h3>
            </div>

            {/* 2 */}
            <div
              className="hardware-model-card"
              style={{
                padding: '2rem 1.5rem',
                background: '#FFFFFF',
                border: '1px solid var(--theme-border)',
                borderRadius: 'var(--radius-lg)',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'flex-start',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.25rem' }}>
                <span style={{ fontSize: '0.78rem', fontWeight: 800, color: '#D32628', backgroundColor: '#FEF2F2', padding: '0.25rem 0.65rem', borderRadius: 9999 }}>
                  02
                </span>
                <div style={{ width: 44, height: 44, borderRadius: 12, backgroundColor: '#FEF2F2', color: '#D32628', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                    <path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"></path>
                  </svg>
                </div>
              </div>
              <h3 style={{ fontFamily: "'Lexend', sans-serif", fontSize: '1.05rem', fontWeight: 700, color: '#0F172A', lineHeight: 1.45, margin: 0 }}>
                20+ Years of Excellence
              </h3>
            </div>

            {/* 3 */}
            <div
              className="hardware-model-card"
              style={{
                padding: '2rem 1.5rem',
                background: '#FFFFFF',
                border: '1px solid var(--theme-border)',
                borderRadius: 'var(--radius-lg)',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'flex-start',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.25rem' }}>
                <span style={{ fontSize: '0.78rem', fontWeight: 800, color: '#059669', backgroundColor: '#ECFDF5', padding: '0.25rem 0.65rem', borderRadius: 9999 }}>
                  03
                </span>
                <div style={{ width: 44, height: 44, borderRadius: 12, backgroundColor: '#ECFDF5', color: '#059669', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path>
                  </svg>
                </div>
              </div>
              <h3 style={{ fontFamily: "'Lexend', sans-serif", fontSize: '1.05rem', fontWeight: 700, color: '#0F172A', lineHeight: 1.45, margin: 0 }}>
                UPTO 5 Years Shield Of Trust
              </h3>
            </div>

            {/* 4 */}
            <div
              className="hardware-model-card"
              style={{
                padding: '2rem 1.5rem',
                background: '#FFFFFF',
                border: '1px solid var(--theme-border)',
                borderRadius: 'var(--radius-lg)',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'flex-start',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.25rem' }}>
                <span style={{ fontSize: '0.78rem', fontWeight: 800, color: '#D97706', backgroundColor: '#FFFBEB', padding: '0.25rem 0.65rem', borderRadius: 9999 }}>
                  04
                </span>
                <div style={{ width: 44, height: 44, borderRadius: 12, backgroundColor: '#FFFBEB', color: '#D97706', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                    <circle cx="12" cy="12" r="10"></circle>
                    <path d="M8 14s1.5 2 4 2 4-2 4-2"></path>
                    <line x1="9" y1="9" x2="9.01" y2="9"></line>
                    <line x1="15" y1="9" x2="15.01" y2="9"></line>
                  </svg>
                </div>
              </div>
              <h3 style={{ fontFamily: "'Lexend', sans-serif", fontSize: '1.05rem', fontWeight: 700, color: '#0F172A', lineHeight: 1.45, margin: 0 }}>
                100% customer satisfaction
              </h3>
            </div>

            {/* 5 */}
            <div
              className="hardware-model-card"
              style={{
                padding: '2rem 1.5rem',
                background: '#FFFFFF',
                border: '1px solid var(--theme-border)',
                borderRadius: 'var(--radius-lg)',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'flex-start',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.25rem' }}>
                <span style={{ fontSize: '0.78rem', fontWeight: 800, color: '#4F46E5', backgroundColor: '#EEF2FF', padding: '0.25rem 0.65rem', borderRadius: 9999 }}>
                  05
                </span>
                <div style={{ width: 44, height: 44, borderRadius: 12, backgroundColor: '#EEF2FF', color: '#4F46E5', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                    <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"></path>
                  </svg>
                </div>
              </div>
              <h3 style={{ fontFamily: "'Lexend', sans-serif", fontSize: '1.05rem', fontWeight: 700, color: '#0F172A', lineHeight: 1.45, margin: 0 }}>
                24*7 Customer Service Support
              </h3>
            </div>
          </div>
        </section>

        {/* 6. SECTION: YOUR TRUSTED PARTNER FOR PARKING, SECURITY & ACCESS MANAGEMENT */}
        <section id="trusted-partner" style={{ scrollMarginTop: '120px', marginBottom: '4rem' }}>
          <div style={{ marginBottom: '1.75rem' }}>
            <span className="prod-eyebrow" style={{ display: 'block', marginBottom: '0.25rem' }}>
              Full-Spectrum Reliability
            </span>
            <h2
              style={{
                fontFamily: "'Lexend', sans-serif",
                fontSize: 'var(--site-h2-size)',
                fontWeight: 800,
                color: 'var(--color-logo-blue)',
                margin: 0,
                lineHeight: 1.25,
              }}
            >
              YOUR TRUSTED PARTNER FOR PARKING, SECURITY &amp; ACCESS MANAGEMENT
            </h2>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
              gap: '1.5rem',
            }}
          >
            {/* 1. Market Leadership */}
            <div
              className="hardware-model-card"
              style={{
                padding: '2.25rem 2rem',
                background: '#FFFFFF',
                border: '1px solid var(--theme-border)',
                borderRadius: 'var(--radius-lg)',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.25rem' }}>
                <div style={{ width: 44, height: 44, borderRadius: 10, backgroundColor: '#EFF6FF', color: 'var(--color-logo-blue)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                    <path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"></path>
                    <path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"></path>
                    <path d="M4 22h16"></path>
                    <path d="M10 14.66V17c0 .55-.45 1-1 1H7v4h10v-4h-2c-.55 0-1-.45-1-1v-2.34"></path>
                    <path d="M6 4h12v7a6 6 0 0 1-12 0V4z"></path>
                  </svg>
                </div>
                <span style={{ fontFamily: 'monospace', fontWeight: 800, fontSize: '0.85rem', color: '#64748B' }}>01</span>
              </div>
              <h3 style={{ fontFamily: "'Lexend', sans-serif", fontSize: '1.15rem', fontWeight: 800, color: 'var(--color-logo-blue)', marginBottom: '0.65rem' }}>
                1. Market Leadership
              </h3>
              <p style={{ fontSize: '0.925rem', lineHeight: 1.65, color: '#475569', margin: 0 }}>
                We are recognized leaders in Security, Access Management and Parking Solutions across India.
              </p>
            </div>

            {/* 2. Tailored Solutions */}
            <div
              className="hardware-model-card"
              style={{
                padding: '2.25rem 2rem',
                background: '#FFFFFF',
                border: '1px solid var(--theme-border)',
                borderRadius: 'var(--radius-lg)',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.25rem' }}>
                <div style={{ width: 44, height: 44, borderRadius: 10, backgroundColor: '#FEF2F2', color: '#D32628', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                    <rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect>
                    <line x1="3" y1="9" x2="21" y2="9"></line>
                    <line x1="9" y1="21" x2="9" y2="9"></line>
                  </svg>
                </div>
                <span style={{ fontFamily: 'monospace', fontWeight: 800, fontSize: '0.85rem', color: '#64748B' }}>02</span>
              </div>
              <h3 style={{ fontFamily: "'Lexend', sans-serif", fontSize: '1.15rem', fontWeight: 800, color: 'var(--color-logo-blue)', marginBottom: '0.65rem' }}>
                2. Tailored Solutions
              </h3>
              <p style={{ fontSize: '0.925rem', lineHeight: 1.65, color: '#475569', margin: 0 }}>
                We deliver customized solutions that seamlessly align with each client&apos;s specific needs and operational requirements.
              </p>
            </div>

            {/* 3. Made in India, Made for Excellence */}
            <div
              className="hardware-model-card"
              style={{
                padding: '2.25rem 2rem',
                background: '#FFFFFF',
                border: '1px solid var(--theme-border)',
                borderRadius: 'var(--radius-lg)',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.25rem' }}>
                <div style={{ width: 44, height: 44, borderRadius: 10, backgroundColor: '#ECFDF5', color: '#059669', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                    <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"></path>
                  </svg>
                </div>
                <span style={{ fontFamily: 'monospace', fontWeight: 800, fontSize: '0.85rem', color: '#64748B' }}>03</span>
              </div>
              <h3 style={{ fontFamily: "'Lexend', sans-serif", fontSize: '1.15rem', fontWeight: 800, color: 'var(--color-logo-blue)', marginBottom: '0.65rem' }}>
                3. Made in India, Made for Excellence
              </h3>
              <p style={{ fontSize: '0.925rem', lineHeight: 1.65, color: '#475569', margin: 0 }}>
                Proudly manufactured in India, our products reflect excellence in quality, reliability, and performance.
              </p>
            </div>

            {/* 4. Modern Design & Solutions */}
            <div
              className="hardware-model-card"
              style={{
                padding: '2.25rem 2rem',
                background: '#FFFFFF',
                border: '1px solid var(--theme-border)',
                borderRadius: 'var(--radius-lg)',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.25rem' }}>
                <div style={{ width: 44, height: 44, borderRadius: 10, backgroundColor: '#F0FDFA', color: '#0D9488', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                    <polygon points="12 2 2 7 12 12 22 7 12 2"></polygon>
                    <polyline points="2 17 12 22 22 17"></polyline>
                    <polyline points="2 12 12 17 22 12"></polyline>
                  </svg>
                </div>
                <span style={{ fontFamily: 'monospace', fontWeight: 800, fontSize: '0.85rem', color: '#64748B' }}>04</span>
              </div>
              <h3 style={{ fontFamily: "'Lexend', sans-serif", fontSize: '1.15rem', fontWeight: 800, color: 'var(--color-logo-blue)', marginBottom: '0.65rem' }}>
                4. Modern Design &amp; Solutions
              </h3>
              <p style={{ fontSize: '0.925rem', lineHeight: 1.65, color: '#475569', margin: 0 }}>
                Our solutions are driven by the latest innovations in technology, quality standards, and modern design aesthetics.
              </p>
            </div>

            {/* 5. Tested. Certified. Trusted. */}
            <div
              className="hardware-model-card"
              style={{
                padding: '2.25rem 2rem',
                background: '#FFFFFF',
                border: '1px solid var(--theme-border)',
                borderRadius: 'var(--radius-lg)',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.25rem' }}>
                <div style={{ width: 44, height: 44, borderRadius: 10, backgroundColor: '#EFF6FF', color: '#2563EB', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                    <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path>
                    <polyline points="22 4 12 14.01 9 11.01"></polyline>
                  </svg>
                </div>
                <span style={{ fontFamily: 'monospace', fontWeight: 800, fontSize: '0.85rem', color: '#64748B' }}>05</span>
              </div>
              <h3 style={{ fontFamily: "'Lexend', sans-serif", fontSize: '1.15rem', fontWeight: 800, color: 'var(--color-logo-blue)', marginBottom: '0.65rem' }}>
                5. Tested. Certified. Trusted.
              </h3>
              <p style={{ fontSize: '0.925rem', lineHeight: 1.65, color: '#475569', margin: 0 }}>
                Every product we offer is tested, certified and optimized to meet or exceed industry regulations and standards.
              </p>
            </div>

            {/* 6. Comprehensive Support & Trust */}
            <div
              className="hardware-model-card"
              style={{
                padding: '2.25rem 2rem',
                background: '#FFFFFF',
                border: '1px solid var(--theme-border)',
                borderRadius: 'var(--radius-lg)',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.25rem' }}>
                <div style={{ width: 44, height: 44, borderRadius: 10, backgroundColor: '#FFFBEB', color: '#D97706', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path>
                  </svg>
                </div>
                <span style={{ fontFamily: 'monospace', fontWeight: 800, fontSize: '0.85rem', color: '#64748B' }}>06</span>
              </div>
              <h3 style={{ fontFamily: "'Lexend', sans-serif", fontSize: '1.15rem', fontWeight: 800, color: 'var(--color-logo-blue)', marginBottom: '0.65rem' }}>
                6. Comprehensive Support &amp; Trust
              </h3>
              <p style={{ fontSize: '0.925rem', lineHeight: 1.65, color: '#475569', margin: 0 }}>
                We provide end-to-end support including installation, maintenance, product warranty and extended warranty — to ensure 100% customer satisfaction.
              </p>
            </div>

            {/* 7. Sustainable Solutions */}
            <div
              className="hardware-model-card"
              style={{
                padding: '2.25rem 2rem',
                background: '#FFFFFF',
                border: '1px solid var(--theme-border)',
                borderRadius: 'var(--radius-lg)',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.25rem' }}>
                <div style={{ width: 44, height: 44, borderRadius: 10, backgroundColor: '#ECFDF5', color: '#047857', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                    <path d="M12 2a10 10 0 0 1 10 10 10 10 0 0 1-10 10A10 10 0 0 1 2 12 10 10 0 0 1 12 2m0 4a6 6 0 0 0-6 6 6 6 0 0 0 6 6 6 6 0 0 0 6-6 6 6 0 0 0-6-6z"></path>
                  </svg>
                </div>
                <span style={{ fontFamily: 'monospace', fontWeight: 800, fontSize: '0.85rem', color: '#64748B' }}>07</span>
              </div>
              <h3 style={{ fontFamily: "'Lexend', sans-serif", fontSize: '1.15rem', fontWeight: 800, color: 'var(--color-logo-blue)', marginBottom: '0.65rem' }}>
                7. Sustainable Solutions
              </h3>
              <p style={{ fontSize: '0.925rem', lineHeight: 1.65, color: '#475569', margin: 0 }}>
                We are committed to delivering energy-efficient &amp; eco-friendly systems that support a greener future.
              </p>
            </div>
          </div>
        </section>

        {/* 7. Bottom Turnkey Consultation Banner (Matching Sibling navigator / Consultation CTA) */}
        <section
          style={{
            background: 'var(--theme-bg-surface, #F8FAFC)',
            border: '1px solid var(--theme-border, #E2E8F0)',
            borderRadius: 'var(--radius-lg)',
            padding: '2.5rem 3rem',
            marginTop: '2rem',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1.5rem' }}>
            <div style={{ maxWidth: '680px' }}>
              <span className="prod-eyebrow" style={{ display: 'block', marginBottom: '0.25rem' }}>
                Turnkey Access &amp; Parking Deployment
              </span>
              <h3
                style={{
                  fontFamily: "'Lexend', sans-serif",
                  fontSize: '1.35rem',
                  fontWeight: 800,
                  color: 'var(--color-logo-blue)',
                  margin: '0 0 0.5rem 0',
                }}
              >
                Ready to Upgrade Your Facility with Neptune Automatic?
              </h3>
              <p style={{ fontSize: '0.925rem', color: '#64748B', lineHeight: 1.6, margin: 0 }}>
                Consult directly with Neptune&apos;s principal site engineering squads for turnkey CAD layout specs, foundation loop schematics, and certified Make in India hardware pricing.
              </p>
            </div>

            <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', alignItems: 'center' }}>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => openQuote('Turnkey Corporate Procurement')}
                style={{ padding: '0.75rem 1.4rem', fontWeight: 700 }}
              >
                <span>Request Project Proposal</span>
              </button>
              <Link
                href="/products"
                className="btn btn-outline"
                style={{ padding: '0.75rem 1.25rem', fontWeight: 600 }}
              >
                <span>View Product Catalog &rarr;</span>
              </Link>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
