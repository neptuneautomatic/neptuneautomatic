'use client';

import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useModal } from '@/context/ModalContext';

export default function WhyNeptuneView() {
  const { openQuote } = useModal();

  return (
    <div className="why-neptune-page" style={{ paddingBottom: '90px' }}>
      <div className="layout-container">
        {/* Breadcrumb Navigation */}
        <nav className="breadcrumb-nav" aria-label="Breadcrumb" style={{ marginBottom: '1.5rem' }}>
          <Link href="/">Home</Link>
          <span className="breadcrumb-separator">/</span>
          <span className="breadcrumb-current">Why Neptune</span>
        </nav>

        {/* Hero Section */}
        <header className="why-hero-header">
          <div style={{ position: 'relative', zIndex: 1, maxWidth: '880px' }}>
            <div className="why-hero-badge">
              <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#10B981', boxShadow: '0 0 8px #10B981' }}></span>
              <span>Established in 2005 &bull; Make in India</span>
            </div>

            <h1 className="why-hero-title">
              Why Neptune Automatic
            </h1>

            <p className="why-hero-lead">
              Driving transformative access automation, hostile vehicle mitigation, and intelligent parking management across India with uncompromising engineering excellence.
            </p>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem', alignItems: 'center' }}>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => openQuote('Turnkey Corporate Procurement')}
                style={{ padding: '0.85rem 1.75rem', fontWeight: 700 }}
              >
                <span>Request Technical Proposal</span>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <line x1="5" y1="12" x2="19" y2="12" />
                  <polyline points="12 5 19 12 12 19" />
                </svg>
              </button>

              <Link
                href="/products"
                className="btn btn-outline"
                style={{
                  background: 'rgba(255, 255, 255, 0.08)',
                  borderColor: 'rgba(255, 255, 255, 0.25)',
                  color: '#FFFFFF',
                  padding: '0.85rem 1.5rem',
                  fontWeight: 600,
                }}
              >
                <span>Explore Solutions &rarr;</span>
              </Link>
            </div>
          </div>
        </header>

        {/* SECTION 1: ABOUT US */}
        <section className="why-about-grid" id="about-us">
          <div>
            <span className="why-section-tag">
              <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: 'var(--color-logo-blue)' }} />
              About US
            </span>
            <h2 className="why-section-title">
              About US
            </h2>
            <p className="why-about-text">
              Established in 2005, Neptune Automatic is now a leading company in India for Parking Management, Security and Access automation, driving transformative solutions that empower businesses across diverse sectors. As one of the prominent suppliers, our unwavering commitment to innovation and excellence has positioned us as a trusted leader offering Pedestrian Access, Vehicle Movement Control, Hostile Vehicle Mitigation and Parking Management Solution.
            </p>
            <p className="why-about-text" style={{ marginBottom: '2rem' }}>
              We take immense pride in our &apos;Made in India&apos; manufacturing process, which ensures the utmost quality, reliability, and efficiency while aligning with the &apos;Make in India&apos; initiative. At Neptune Automatic, our commitment to excellence extends beyond technology, encompassing the delivery of exceptional value, efficiency, security and convenience. Join us as we venture to the cutting edge of automation, where precision and boundless opportunities converge.
            </p>

            <div style={{ display: 'flex', gap: '1.5rem', flexWrap: 'wrap' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <div style={{ width: 28, height: 28, borderRadius: '50%', backgroundColor: '#EFF6FF', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#01358b' }}>
                  ✓
                </div>
                <span style={{ fontSize: '0.9rem', fontWeight: 700, color: '#0F172A' }}>Est. 2005 in India</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <div style={{ width: 28, height: 28, borderRadius: '50%', backgroundColor: '#ECFDF5', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#059669' }}>
                  ✓
                </div>
                <span style={{ fontSize: '0.9rem', fontWeight: 700, color: '#0F172A' }}>&apos;Make in India&apos; Manufacturing</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <div style={{ width: 28, height: 28, borderRadius: '50%', backgroundColor: '#FEF2F2', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#D32628' }}>
                  ✓
                </div>
                <span style={{ fontSize: '0.9rem', fontWeight: 700, color: '#0F172A' }}>Pan-India Support</span>
              </div>
            </div>
          </div>

          <div className="why-about-card">
            <Image
              src="/assets/images/about-neptune.jpg"
              alt="Neptune Automatic About Us"
              fill
              sizes="(max-width: 1024px) 100vw, 450px"
              style={{ objectFit: 'cover' }}
            />
            <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(to top, rgba(10, 17, 40, 0.85) 0%, rgba(10, 17, 40, 0.2) 60%, transparent 100%)' }} />
            <div className="why-about-badge-float">
              <div style={{ fontWeight: 800, fontSize: '1.05rem', marginBottom: '4px' }}>Make in India Manufacturing</div>
              <div style={{ fontSize: '0.85rem', color: '#CBD5E1' }}>Precision engineering, uncompromising quality &amp; nationwide excellence</div>
            </div>
          </div>
        </section>

        {/* SECTION 2: DEFINING OUR FUTURE */}
        <section style={{ marginBottom: '5rem' }}>
          <div className="defining-future-container" id="defining-future">
            <div className="defining-future-header">
              <h3 className="defining-future-title">
                DEFINING OUR FUTURE
              </h3>
              <div className="defining-future-mission-block">
                <h4 className="defining-future-mission-heading">
                  <span className="eyebrow-dot" />
                  OUR MISSION
                </h4>
                <p className="defining-future-subtitle">
                  We endeavour to function and deliver world-class solutions, abiding by the four fundamentals of quality, technical excellence, sustainable innovation and exceptional service. Our strong work ethic, market experience and quality-focus are tools that help us build products that are intuitive, reliable and economical.
                </p>
              </div>
            </div>

            {/* 4-Pillar Grid */}
            <div className="defining-future-grid">
              {/* 01 — Mission */}
              <div className="future-pillar-card future-pillar-cyan">
                <div className="future-pillar-top">
                  <span className="future-pillar-number">01</span>
                  <div className="future-pillar-badge">Mission</div>
                </div>
                <div className="future-pillar-icon-box">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                    <circle cx="12" cy="12" r="10" />
                    <circle cx="12" cy="12" r="6" />
                    <circle cx="12" cy="12" r="2" />
                    <line x1="12" y1="2" x2="12" y2="4" />
                    <line x1="12" y1="20" x2="12" y2="22" />
                    <line x1="2" y1="12" x2="4" y2="12" />
                    <line x1="20" y1="12" x2="22" y2="12" />
                  </svg>
                </div>
                <h4 className="future-pillar-heading">01 — Mission</h4>
                <p className="future-pillar-desc">
                  To provide innovative security and access solutions that ensure safety and convenience for every client.
                </p>
              </div>

              {/* 02 — Vision */}
              <div className="future-pillar-card future-pillar-red">
                <div className="future-pillar-top">
                  <span className="future-pillar-number">02</span>
                  <div className="future-pillar-badge">Vision</div>
                </div>
                <div className="future-pillar-icon-box">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                    <circle cx="12" cy="12" r="3" />
                  </svg>
                </div>
                <h4 className="future-pillar-heading">02 — Vision</h4>
                <p className="future-pillar-desc">
                  To be the global leader in advanced security and access control systems, Parking management solutions.
                </p>
              </div>

              {/* 03 — Value */}
              <div className="future-pillar-card future-pillar-gold">
                <div className="future-pillar-top">
                  <span className="future-pillar-number">03</span>
                  <div className="future-pillar-badge">Value</div>
                </div>
                <div className="future-pillar-icon-box">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                    <path d="M12 3v18M5 8l7-5 7 5M5 8v6a4 4 0 0 0 8 0V8M19 8v6a4 4 0 0 1-8 0V8M2 19h20" />
                  </svg>
                </div>
                <h4 className="future-pillar-heading">03 — Value</h4>
                <p className="future-pillar-desc">
                  Commitment to excellence, customer satisfaction, innovation, and integrity in every product and service.
                </p>
              </div>

              {/* 04 — Goals */}
              <div className="future-pillar-card future-pillar-blue">
                <div className="future-pillar-top">
                  <span className="future-pillar-number">04</span>
                  <div className="future-pillar-badge">Goals</div>
                </div>
                <div className="future-pillar-icon-box">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                    <path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6" />
                    <path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18" />
                    <path d="M4 22h16" />
                    <path d="M10 14.66V17c0 .55-.45 1-1 1H7v4h10v-4h-2c-.55 0-1-.45-1-1v-2.34" />
                    <path d="M6 4h12v7a6 6 0 0 1-12 0V4z" />
                  </svg>
                </div>
                <h4 className="future-pillar-heading">04 — Goals</h4>
                <p className="future-pillar-desc">
                  To continually innovate, expand our product range, and maintain the highest standards of quality and customer service.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 3: USP */}
        <section className="why-usp-section" id="usp">
          <div style={{ textAlign: 'center', maxWidth: '720px', margin: '0 auto 1.5rem auto' }}>
            <span className="why-section-tag">
              Unique Strengths
            </span>
            <h2 className="why-section-title" style={{ textAlign: 'center' }}>
              USP
            </h2>
          </div>

          <div className="why-usp-grid">
            {/* 1 */}
            <div className="why-usp-card">
              <span className="why-usp-number">01</span>
              <div className="why-usp-icon-wrap">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                  <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon>
                </svg>
              </div>
              <p className="why-usp-text">
                1st to introduce concept of automatic boom barrier in india
              </p>
            </div>

            {/* 2 */}
            <div className="why-usp-card">
              <span className="why-usp-number">02</span>
              <div className="why-usp-icon-wrap" style={{ background: '#FEF2F2', color: '#D32628' }}>
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                  <path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"></path>
                </svg>
              </div>
              <p className="why-usp-text">
                20+ Years of Excellence
              </p>
            </div>

            {/* 3 */}
            <div className="why-usp-card">
              <span className="why-usp-number">03</span>
              <div className="why-usp-icon-wrap" style={{ background: '#ECFDF5', color: '#059669' }}>
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                  <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path>
                </svg>
              </div>
              <p className="why-usp-text">
                UPTO 5 Years Shield Of Trust
              </p>
            </div>

            {/* 4 */}
            <div className="why-usp-card">
              <span className="why-usp-number">04</span>
              <div className="why-usp-icon-wrap" style={{ background: '#FFFBEB', color: '#D97706' }}>
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                  <circle cx="12" cy="12" r="10"></circle>
                  <path d="M8 14s1.5 2 4 2 4-2 4-2"></path>
                  <line x1="9" y1="9" x2="9.01" y2="9"></line>
                  <line x1="15" y1="9" x2="15.01" y2="9"></line>
                </svg>
              </div>
              <p className="why-usp-text">
                100% customer satisfaction
              </p>
            </div>

            {/* 5 */}
            <div className="why-usp-card">
              <span className="why-usp-number">05</span>
              <div className="why-usp-icon-wrap" style={{ background: '#EEF2FF', color: '#4F46E5' }}>
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                  <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"></path>
                </svg>
              </div>
              <p className="why-usp-text">
                24*7 Customer Service Support
              </p>
            </div>
          </div>
        </section>

        {/* SECTION 4: YOUR TRUSTED PARTNER FOR PARKING, SECURITY & ACCESS MANAGEMENT */}
        <section className="why-partner-section" id="trusted-partner">
          <div style={{ textAlign: 'center', maxWidth: '860px', margin: '0 auto 2rem auto' }}>
            <span className="why-section-tag">
              End-To-End Reliability
            </span>
            <h2 className="why-section-title" style={{ textAlign: 'center' }}>
              YOUR TRUSTED PARTNER FOR PARKING, SECURITY &amp; ACCESS MANAGEMENT
            </h2>
          </div>

          <div className="why-partner-grid">
            {/* 1. Market Leadership */}
            <div className="why-partner-card">
              <div className="why-partner-top">
                <div className="why-partner-icon">
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                    <path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6"></path>
                    <path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18"></path>
                    <path d="M4 22h16"></path>
                    <path d="M10 14.66V17c0 .55-.45 1-1 1H7v4h10v-4h-2c-.55 0-1-.45-1-1v-2.34"></path>
                    <path d="M6 4h12v7a6 6 0 0 1-12 0V4z"></path>
                  </svg>
                </div>
                <span className="why-partner-number">01</span>
              </div>
              <h3 className="why-partner-heading">1. Market Leadership</h3>
              <p className="why-partner-desc">
                We are recognized leaders in Security, Access Management and Parking Solutions across India.
              </p>
            </div>

            {/* 2. Tailored Solutions */}
            <div className="why-partner-card">
              <div className="why-partner-top">
                <div className="why-partner-icon" style={{ background: '#FEF2F2', color: '#D32628' }}>
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                    <rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect>
                    <line x1="3" y1="9" x2="21" y2="9"></line>
                    <line x1="9" y1="21" x2="9" y2="9"></line>
                  </svg>
                </div>
                <span className="why-partner-number">02</span>
              </div>
              <h3 className="why-partner-heading">2. Tailored Solutions</h3>
              <p className="why-partner-desc">
                We deliver customized solutions that seamlessly align with each client&apos;s specific needs and operational requirements.
              </p>
            </div>

            {/* 3. Made in India, Made for Excellence */}
            <div className="why-partner-card">
              <div className="why-partner-top">
                <div className="why-partner-icon" style={{ background: '#ECFDF5', color: '#059669' }}>
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                    <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"></path>
                  </svg>
                </div>
                <span className="why-partner-number">03</span>
              </div>
              <h3 className="why-partner-heading">3. Made in India, Made for Excellence</h3>
              <p className="why-partner-desc">
                Proudly manufactured in India, our products reflect excellence in quality, reliability, and performance.
              </p>
            </div>

            {/* 4. Modern Design & Solutions */}
            <div className="why-partner-card">
              <div className="why-partner-top">
                <div className="why-partner-icon" style={{ background: '#F0FDFA', color: '#0D9488' }}>
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                    <polygon points="12 2 2 7 12 12 22 7 12 2"></polygon>
                    <polyline points="2 17 12 22 22 17"></polyline>
                    <polyline points="2 12 12 17 22 12"></polyline>
                  </svg>
                </div>
                <span className="why-partner-number">04</span>
              </div>
              <h3 className="why-partner-heading">4. Modern Design &amp; Solutions</h3>
              <p className="why-partner-desc">
                Our solutions are driven by the latest innovations in technology, quality standards, and modern design aesthetics.
              </p>
            </div>

            {/* 5. Tested. Certified. Trusted. */}
            <div className="why-partner-card">
              <div className="why-partner-top">
                <div className="why-partner-icon" style={{ background: '#EFF6FF', color: '#2563EB' }}>
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                    <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path>
                    <polyline points="22 4 12 14.01 9 11.01"></polyline>
                  </svg>
                </div>
                <span className="why-partner-number">05</span>
              </div>
              <h3 className="why-partner-heading">5. Tested. Certified. Trusted.</h3>
              <p className="why-partner-desc">
                Every product we offer is tested, certified and optimized to meet or exceed industry regulations and standards.
              </p>
            </div>

            {/* 6. Comprehensive Support & Trust */}
            <div className="why-partner-card">
              <div className="why-partner-top">
                <div className="why-partner-icon" style={{ background: '#FFFBEB', color: '#D97706' }}>
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path>
                  </svg>
                </div>
                <span className="why-partner-number">06</span>
              </div>
              <h3 className="why-partner-heading">6. Comprehensive Support &amp; Trust</h3>
              <p className="why-partner-desc">
                We provide end-to-end support including installation, maintenance, product warranty and extended warranty — to ensure 100% customer satisfaction.
              </p>
            </div>

            {/* 7. Sustainable Solutions */}
            <div className="why-partner-card">
              <div className="why-partner-top">
                <div className="why-partner-icon" style={{ background: '#ECFDF5', color: '#047857' }}>
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                    <path d="M12 2a10 10 0 0 1 10 10 10 10 0 0 1-10 10A10 10 0 0 1 2 12 10 10 0 0 1 12 2m0 4a6 6 0 0 0-6 6 6 6 0 0 0 6 6 6 6 0 0 0 6-6 6 6 0 0 0-6-6z"></path>
                  </svg>
                </div>
                <span className="why-partner-number">07</span>
              </div>
              <h3 className="why-partner-heading">7. Sustainable Solutions</h3>
              <p className="why-partner-desc">
                We are committed to delivering energy-efficient &amp; eco-friendly systems that support a greener future.
              </p>
            </div>
          </div>
        </section>

        {/* SECTION 5: CTA BANNER */}
        <section
          style={{
            background: 'linear-gradient(135deg, #070e24 0%, #0A173B 100%)',
            color: '#FFFFFF',
            borderRadius: '24px',
            padding: '3.5rem 2.5rem',
            textAlign: 'center',
            border: '1px solid rgba(86, 172, 221, 0.22)',
            boxShadow: '0 20px 50px rgba(7, 14, 36, 0.25)',
          }}
        >
          <h2 style={{ fontFamily: "'Lexend', sans-serif", fontSize: 'var(--site-h2-size)', fontWeight: 800, marginBottom: '0.85rem', color: '#FFFFFF' }}>
            Partner with Neptune Automatic
          </h2>
          <p style={{ color: '#CBD5E1', maxWidth: '720px', margin: '0 auto 2rem auto', lineHeight: 1.65, fontSize: '1.05rem' }}>
            Empower your infrastructure with high-performance boom barriers, crash-rated bollards, and intelligent parking management solutions backed by 20+ years of excellence.
          </p>
          <div style={{ display: 'flex', justifyContent: 'center', gap: '1rem', flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => openQuote('Turnkey Partnership Inquiry')}
              style={{ padding: '0.85rem 1.75rem', fontWeight: 700 }}
            >
              <span>Request Technical Proposal &rarr;</span>
            </button>
            <Link href="/contact" className="btn btn-outline" style={{ color: '#FFFFFF', borderColor: 'rgba(255,255,255,0.3)', padding: '0.85rem 1.5rem' }}>
              <span>Contact Branch Office</span>
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
