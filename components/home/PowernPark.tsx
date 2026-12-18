import React from 'react';
import Image from 'next/image';
import PowernParkDownloadCard from '@/components/common/PowernParkDownloadCard';

export default function PowernPark() {
  return (
    <section className="section-padding powernpark-app-section" id="powernpark-app" aria-label="POWERnPARK Mobile Application Showcase">
      <div className="layout-container">
        {/* Section Header */}
        <div className="section-header scroll-reveal">
          <div className="section-header-left">
            <h2 className="section-title">
              POWERnPARK Application:<br />Frictionless Parking in Your Pocket
            </h2>
          </div>
          <p className="section-subtitle">
            POWERnPARK is your all-in-one smart parking solution, designed to make every trip faster, easier, and hassle-free. Whether you&apos;re heading to a shopping mall, office campus, airport, or residential complex, find available parking spaces in real time, reserve your spot ahead, and enjoy seamless contactless entry and exit.
          </p>
        </div>

        {/* Main Showcase Grid (2 Columns: Features & Downloads on Left | Interactive Phone Device on Right) */}
        <div className="powernpark-main-grid">
          {/* Left Column: 4 Feature Cards & App Store Downloads */}
          <div className="powernpark-info-col">
            {/* 4 Core Feature Cards (2x2 Grid) */}
            <div className="powernpark-features-grid reveal-stagger">
              {/* Feature 1: Instant FASTag In & Out */}
              <div className="powernpark-feature-card">
                <div className="feature-card-header">
                  <div className="feature-card-icon icon-blue">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                      <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                      <polyline points="22 4 12 14.01 9 11.01" />
                    </svg>
                  </div>
                  <h4 className="feature-card-title">Instant FASTag In &amp; Out</h4>
                </div>
                <p className="feature-card-desc">Under 2.5 second automatic boom barrier clearance with zero queue stoppage.</p>
              </div>

              {/* Feature 2: Live Slot Guidance */}
              <div className="powernpark-feature-card">
                <div className="feature-card-header">
                  <div className="feature-card-icon icon-cyan">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                      <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
                    </svg>
                  </div>
                  <h4 className="feature-card-title">Live Slot Guidance</h4>
                </div>
                <p className="feature-card-desc">Real-time ultrasonic bay status mapping directly to available open slots.</p>
              </div>

              {/* Feature 3: Digital Pass & Valet */}
              <div className="powernpark-feature-card">
                <div className="feature-card-header">
                  <div className="feature-card-icon icon-red">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                    </svg>
                  </div>
                  <h4 className="feature-card-title">Digital Pass &amp; Valet</h4>
                </div>
                <p className="feature-card-desc">Paperless passes, digital monthly subscriptions, and encrypted receipts.</p>
              </div>

              {/* Feature 4: Contactless Payments */}
              <div className="powernpark-feature-card">
                <div className="feature-card-header">
                  <div className="feature-card-icon icon-blue">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                      <rect x="1" y="4" width="22" height="16" rx="2" ry="2" />
                      <line x1="1" y1="10" x2="23" y2="10" />
                    </svg>
                  </div>
                  <h4 className="feature-card-title">Contactless Payments</h4>
                </div>
                <p className="feature-card-desc">Supports UPI, Net Banking, FASTag auto-debit, and corporate credit cards.</p>
              </div>
            </div>

            {/* Download The Mobile App Card with Store Buttons & QR Code */}
            <PowernParkDownloadCard id="powernpark-qr-box" />
          </div>

          {/* Right Column: Smartphone Mockup Graphic */}
          <div className="powernpark-device-col scroll-reveal">
            <div className="device-graphic-wrapper">
              <Image
                src="/assets/images/powernpark-app-mockup.png"
                alt="POWERnPARK Mobile Application user interface showing login and sign up on smartphones"
                className="device-mockup-img"
                width={550}
                height={550}
                style={{ width: '100%', height: 'auto', objectFit: 'contain' }}
                loading="lazy"
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
