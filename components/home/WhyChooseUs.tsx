'use client';

import React from 'react';

export default function WhyChooseUs() {

  return (
    <section className="section-padding layout-full" id="why-us" style={{ backgroundColor: '#ffffff' }}>
      <div className="layout-container">
        <div className="section-header scroll-reveal">
          <div className="section-header-left">
            <span className="section-eyebrow">Why Neptune Automatic?</span>
            <h2 className="section-title">
              Why Enterprise Leaders Choose<br />Neptune Automatic
            </h2>
          </div>
          <p className="section-subtitle">
            For over 20 years, Neptune Automatic has been a trusted name in Boom Barriers, entrance automation, and parking management systems across India.
          </p>
        </div>

        <div className="why-neptune-grid reveal-stagger">
          {/* 1. Exceptional Market Expertise */}
          <div className="why-feature-card">
            <div className="feature-icon-box">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
              </svg>
            </div>
            <h4 className="feature-title">Exceptional Market Expertise</h4>
            <span className="feature-subtitle-tag">Market Experts in Security &amp; Access Automation</span>
            <p className="feature-text">
              For over 20 years, Neptune Automatic has been a trusted name in Boom Barriers, entrance automation, and parking management systems across India.
            </p>
          </div>

          {/* 2. Unified Work Approach */}
          <div className="why-feature-card">
            <div className="feature-icon-box">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                <circle cx="9" cy="7" r="4" />
                <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
                <path d="M16 3.13a4 4 0 0 1 0 7.75" />
              </svg>
            </div>
            <h4 className="feature-title">Unified Work Approach</h4>
            <span className="feature-subtitle-tag">We Understand That Every Need is Unique</span>
            <p className="feature-text">
              Staying connected and communicative is a large part of our work culture. Our representatives will be in touch with you at every stage of the project, keeping account holders informed and up to date of latest developments.
            </p>
          </div>

          {/* 3. Quality Assurance Guaranteed */}
          <div className="why-feature-card">
            <div className="feature-icon-box">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                <polyline points="9 12 11 14 15 10" />
              </svg>
            </div>
            <h4 className="feature-title">Quality Assurance Guaranteed</h4>
            <span className="feature-subtitle-tag">Experience Premium Quality with Precision &amp; Perfection</span>
            <p className="feature-text">
              We guarantee that our products meet your expectations for quality, reliability, and affordability. Our extensive range of Security, Access Automation, and Parking management solutions are custom-built to adhere to the highest standards.
            </p>
          </div>

          {/* 4. 20 Years of Expertise */}
          <div className="why-feature-card">
            <div className="feature-icon-box">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="12" cy="12" r="10" />
                <polyline points="12 6 12 12 16 14" />
              </svg>
            </div>
            <h4 className="feature-title">20 Years of Expertise</h4>
            <span className="feature-subtitle-tag">Our Partnerships are Made to Endure</span>
            <p className="feature-text">
              We are committed to nurturing lasting relationships with our clients. Our products are engineered for safety and reliability, backed by exceptional after-sales service and technical support with dedicated service agents always just a call away.
            </p>
          </div>
        </div>

        {/* DEFINING OUR FUTURE (Strategic Purpose & Growth Blueprint - Asymmetric Split Nexus) */}
        <div className="defining-future-container" id="defining-future">
          <div className="defining-future-header-row scroll-reveal">
            <div>
              <span className="section-eyebrow">Strategic Purpose &amp; Growth Blueprint</span>
              <h3 className="section-title" style={{ margin: '0.25rem 0 0 0' }}>
                DEFINING OUR FUTURE
              </h3>
            </div>
            <p className="section-subtitle" style={{ maxWidth: '620px', margin: 0 }}>
              Leading the transformation of security, access automation, and intelligent parking management across India with uncompromising engineering excellence.
            </p>
          </div>

          <div className="defining-future-split reveal-stagger">
            {/* Left Column: Mission Command Manifesto Card */}
            <div className="future-mission-command-card">
              {/* Decorative quotation watermark SVG */}
              <svg className="future-mission-quote-watermark" viewBox="0 0 24 24" fill="currentColor">
                <path d="M14.017 21v-7.391c0-5.704 3.731-9.57 8.983-10.609l.995 2.151c-2.432.917-3.995 3.638-3.995 5.849h4v10h-9.983zm-14.017 0v-7.391c0-5.704 3.748-9.57 9-10.609l.996 2.151c-2.433.917-3.996 3.638-3.996 5.849h3.983v10h-9.983z" />
              </svg>

              <div>
                <div className="future-mission-badge">
                  <span style={{ width: 8, height: 8, borderRadius: '50%', background: 'var(--color-logo-blue)' }} />
                  <span>OUR MISSION</span>
                </div>

                <p className="future-mission-lead-text">
                  We endeavour to function and deliver world-class solutions, abiding by the four fundamentals of quality, technical excellence, sustainable innovation and exceptional service. Our strong work ethic, market experience and quality-focus are tools that help us build products that are intuitive, reliable and economical.
                </p>
              </div>

              {/* Four Fundamentals Feature Grid */}
              <div className="future-fundamentals-list">
                <div className="future-fundamental-pill">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#10B981" strokeWidth="2.5">
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                  <span>Quality</span>
                </div>
                <div className="future-fundamental-pill">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#0284C7" strokeWidth="2.5">
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                  <span>Technical Excellence</span>
                </div>
                <div className="future-fundamental-pill">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#059669" strokeWidth="2.5">
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                  <span>Sustainable Innovation</span>
                </div>
                <div className="future-fundamental-pill">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#D32628" strokeWidth="2.5">
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                  <span>Exceptional Service</span>
                </div>
              </div>
            </div>

            {/* Right Column: 4 Horizontal Connected Strategic Milestone Strips */}
            <div className="future-pillars-stack">
              {/* 01 — Mission */}
              <div className="future-pillar-strip pillar-theme-cyan">
                <div className="future-pillar-strip-icon-col">
                  <div className="future-pillar-strip-icon-box">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                      <circle cx="12" cy="12" r="10" />
                      <circle cx="12" cy="12" r="6" />
                      <circle cx="12" cy="12" r="2" />
                    </svg>
                  </div>
                  <span className="future-pillar-strip-num">01</span>
                </div>
                <div className="future-pillar-strip-body">
                  <div className="future-pillar-strip-header">
                    <h4 className="future-pillar-strip-title">01 — Mission</h4>
                    <span className="future-pillar-strip-badge">Mission</span>
                  </div>
                  <p className="future-pillar-strip-desc">
                    To provide innovative security and access solutions that ensure safety and convenience for every client.
                  </p>
                </div>
              </div>

              {/* 02 — Vision */}
              <div className="future-pillar-strip pillar-theme-red">
                <div className="future-pillar-strip-icon-col">
                  <div className="future-pillar-strip-icon-box">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                      <circle cx="12" cy="12" r="3" />
                    </svg>
                  </div>
                  <span className="future-pillar-strip-num">02</span>
                </div>
                <div className="future-pillar-strip-body">
                  <div className="future-pillar-strip-header">
                    <h4 className="future-pillar-strip-title">02 — Vision</h4>
                    <span className="future-pillar-strip-badge">Vision</span>
                  </div>
                  <p className="future-pillar-strip-desc">
                    To be the global leader in advanced security and access control systems, Parking management solutions.
                  </p>
                </div>
              </div>

              {/* 03 — Value */}
              <div className="future-pillar-strip pillar-theme-gold">
                <div className="future-pillar-strip-icon-col">
                  <div className="future-pillar-strip-icon-box">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                      <path d="M12 3v18M5 8l7-5 7 5M5 8v6a4 4 0 0 0 8 0V8M19 8v6a4 4 0 0 1-8 0V8M2 19h20" />
                    </svg>
                  </div>
                  <span className="future-pillar-strip-num">03</span>
                </div>
                <div className="future-pillar-strip-body">
                  <div className="future-pillar-strip-header">
                    <h4 className="future-pillar-strip-title">03 — Value</h4>
                    <span className="future-pillar-strip-badge">Value</span>
                  </div>
                  <p className="future-pillar-strip-desc">
                    Commitment to excellence, customer satisfaction, innovation, and integrity in every product and service.
                  </p>
                </div>
              </div>

              {/* 04 — Goals */}
              <div className="future-pillar-strip pillar-theme-blue">
                <div className="future-pillar-strip-icon-col">
                  <div className="future-pillar-strip-icon-box">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                      <path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6" />
                      <path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18" />
                      <path d="M4 22h16" />
                      <path d="M10 14.66V17c0 .55-.45 1-1 1H7v4h10v-4h-2c-.55 0-1-.45-1-1v-2.34" />
                      <path d="M6 4h12v7a6 6 0 0 1-12 0V4z" />
                    </svg>
                  </div>
                  <span className="future-pillar-strip-num">04</span>
                </div>
                <div className="future-pillar-strip-body">
                  <div className="future-pillar-strip-header">
                    <h4 className="future-pillar-strip-title">04 — Goals</h4>
                    <span className="future-pillar-strip-badge">Goals</span>
                  </div>
                  <p className="future-pillar-strip-desc">
                    To continually innovate, expand our product range, and maintain the highest standards of quality and customer service.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
