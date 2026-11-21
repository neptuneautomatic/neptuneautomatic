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

        {/* DEFINING OUR FUTURE */}
        <div className="defining-future-container" id="defining-future">
          <div className="section-header scroll-reveal">
            <div className="section-header-left">
              <span className="section-eyebrow">Strategic Purpose &amp; Growth Blueprint</span>
              <h3 className="section-title">
                DEFINING OUR FUTURE
              </h3>
            </div>
            <p className="section-subtitle">
              We endeavour to function and deliver world-class solutions, abiding by the four fundamentals of quality, technical excellence, sustainable innovation and exceptional service.
            </p>
          </div>

          <div className="defining-future-mission-block">
            <h4 className="defining-future-mission-heading">
              <span className="eyebrow-dot" />
              OUR MISSION
            </h4>
            <p className="defining-future-subtitle">
              We endeavour to function and deliver world-class solutions, abiding by the four fundamentals of quality, technical excellence, sustainable innovation and exceptional service. Our strong work ethic, market experience and quality-focus are tools that help us build products that are intuitive, reliable and economical.
            </p>
          </div>

          {/* 4-Pillar Grid with identical concept to the above section */}
          <div className="why-neptune-grid reveal-stagger">
            {/* 01 — Mission */}
            <div className="why-feature-card future-pillar-card future-pillar-cyan">
              <div className="future-pillar-top">
                <div className="feature-icon-box">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                    <circle cx="12" cy="12" r="10" />
                    <circle cx="12" cy="12" r="6" />
                    <circle cx="12" cy="12" r="2" />
                  </svg>
                </div>
                <span className="future-pillar-number">01</span>
              </div>
              <h4 className="feature-title">01 — Mission</h4>
              <span className="feature-subtitle-tag">Mission</span>
              <p className="feature-text">
                To provide innovative security and access solutions that ensure safety and convenience for every client.
              </p>
            </div>

            {/* 02 — Vision */}
            <div className="why-feature-card future-pillar-card future-pillar-red">
              <div className="future-pillar-top">
                <div className="feature-icon-box">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                    <circle cx="12" cy="12" r="3" />
                  </svg>
                </div>
                <span className="future-pillar-number">02</span>
              </div>
              <h4 className="feature-title">02 — Vision</h4>
              <span className="feature-subtitle-tag">Vision</span>
              <p className="feature-text">
                To be the global leader in advanced security and access control systems, Parking management solutions.
              </p>
            </div>

            {/* 03 — Value */}
            <div className="why-feature-card future-pillar-card future-pillar-gold">
              <div className="future-pillar-top">
                <div className="feature-icon-box">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                    <path d="M12 3v18M5 8l7-5 7 5M5 8v6a4 4 0 0 0 8 0V8M19 8v6a4 4 0 0 1-8 0V8M2 19h20" />
                  </svg>
                </div>
                <span className="future-pillar-number">03</span>
              </div>
              <h4 className="feature-title">03 — Value</h4>
              <span className="feature-subtitle-tag">Value</span>
              <p className="feature-text">
                Commitment to excellence, customer satisfaction, innovation, and integrity in every product and service.
              </p>
            </div>

            {/* 04 — Goals */}
            <div className="why-feature-card future-pillar-card future-pillar-blue">
              <div className="future-pillar-top">
                <div className="feature-icon-box">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                    <path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6" />
                    <path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18" />
                    <path d="M4 22h16" />
                    <path d="M10 14.66V17c0 .55-.45 1-1 1H7v4h10v-4h-2c-.55 0-1-.45-1-1v-2.34" />
                    <path d="M6 4h12v7a6 6 0 0 1-12 0V4z" />
                  </svg>
                </div>
                <span className="future-pillar-number">04</span>
              </div>
              <h4 className="feature-title">04 — Goals</h4>
              <span className="feature-subtitle-tag">Goals</span>
              <p className="feature-text">
                To continually innovate, expand our product range, and maintain the highest standards of quality and customer service.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
