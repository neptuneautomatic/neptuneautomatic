'use client';

import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { ParentCategory, getCategoryBySlug, getAllParentCategories } from '@/data/productsData';

interface Props {
  parentCategory: ParentCategory;
}

export default function ParentCategoryDetailView({ parentCategory }: Props) {

  // Retrieve full category objects for all listed slugs
  const childCategories = parentCategory.categorySlugs
    .map((slug) => getCategoryBySlug(slug))
    .filter((cat): cat is NonNullable<typeof cat> => Boolean(cat));

  // Other parent categories for cross-navigation
  const siblingDivisions = getAllParentCategories().filter(
    (p) => p.slug !== parentCategory.slug
  );

  // Keyword-rich educational and technical SEO content tailored for each parent division
  const keywordContent: Record<string, {
    keyword: string;
    eyebrow: string;
    title: string;
    subtitle: string;
    paragraphs: string[];
    features: Array<{ title: string; desc: string; icon: string }>;
  }> = {
    'access-automation': {
      keyword: 'Access Automation Systems',
      eyebrow: 'Access Automation Systems',
      title: 'High-Throughput Access Automation Systems for Mission-Critical Vehicle Ingress',
      subtitle: 'Engineered in India for continuous 24/7 duty cycles, hostile vehicle mitigation, and sub-second lane clearing.',
      paragraphs: [
        'Neptune Automatic Access Automation Systems represent the pinnacle of vehicular security, flow optimization, and perimeter defense across commercial, industrial, and national infrastructure installations. Designed to operate flawlessly under extreme climatic and thermal variations, our heavy-duty automatic boom barriers, crash-rated bollards, hydraulic road blockers, and tyre killers guarantee 100% duty cycle performance with virtually zero downtime.',
        'At the core of every access automation system is our proprietary brushless DC motor technology and microprocessor-driven variable-frequency controllers. This enables rapid opening speeds (from 0.8 seconds), gentle soft-stop dampening, anti-tailgating loop logic, and seamless integration with FASTag, automated number plate recognition (ANPR), RFID long-range readers, and centralized Building Management Systems (BMS).',
        'From high-security defense compounds requiring PAS 68 / ASTM F2656 certified impact arrest to multi-lane corporate tech parks processing thousands of vehicles per hour, Neptune delivers customized turnkey access automation architectures with complete pan-India civil foundation, installation, and lifecycle maintenance support.'
      ],
      features: [
        {
          title: '100% Continuous Duty Cycle',
          desc: 'High-efficiency brushless DC drive trains designed for non-stop multi-lane throughput without motor thermal cutoffs.',
          icon: '⚡',
        },
        {
          title: 'Crash-Tested Perimeter Defense',
          desc: 'Independently impact-certified shallow-mount bollards and blockers capable of arresting hostile vehicles up to 7.5 tonnes.',
          icon: '🛡️',
        },
        {
          title: 'FASTag & ANPR Interoperability',
          desc: 'Standardized open APIs and Wiegand / RS-485 interfaces enable instant plug-and-play synchronization with smart transit gates.',
          icon: '📡',
        },
      ],
    },
    'access-control': {
      keyword: 'Access Control Systems',
      eyebrow: 'Access Control Systems',
      title: 'Enterprise Access Control Systems: High-Speed Pedestrian Flow & Biometric Identity Verification',
      subtitle: 'Combining anti-tailgating optical gates, biometric facial terminals, and enterprise HRMS integration.',
      paragraphs: [
        'Modern enterprise environments demand Access Control Systems that combine rigorous zero-trust physical security with frictionless pedestrian throughput. Neptune Automatic specializes in manufacturing high-precision optical speed gates, biometric flap barriers, full-height perimeter turnstiles, and tripod turnstiles engineered in premium brushed SUS304 and SUS316 stainless steel.',
        'Our intelligent pedestrian access control systems incorporate multi-beam infrared safety sensor curtains that actively detect and prevent tailgating, unauthorized reverse passage, and accidental user pinching. Integrated with cutting-edge multi-factor authentication—including contactless 3D facial recognition with live anti-spoofing, palm vein scanning, QR mobile badges, and encrypted RFID smart cards—our gates ensure authorized personnel transit swiftly in under 0.3 seconds.',
        'Whether securing IT technology campuses, defense research laboratories, metro railway transit concourses, or educational institutions, Neptune access control systems interface directly with Active Directory, cloud HRMS, visitor management platforms, and fire alarm evacuation overrides.'
      ],
      features: [
        {
          title: 'Rapid 45 Passages / Min Flow',
          desc: 'High-speed brushless servo mechanisms clear peak commuter and employee rush hours without bottlenecking lobbies.',
          icon: '🚶',
        },
        {
          title: 'Anti-Tailgating Sensor Curtains',
          desc: 'Up to 24 pairs of infrared optical sensors monitor lane transit to instantly trigger audible and visual security alarms.',
          icon: '🔒',
        },
        {
          title: 'Cloud HRMS & Active Directory Sync',
          desc: 'Automated attendance tracking, centralized privilege provisioning, and instant revocation across distributed office locations.',
          icon: '💻',
        },
      ],
    },
    'parking-management-systems': {
      keyword: 'Parking Management Systems',
      eyebrow: 'Parking Management Systems',
      title: 'Automated Parking Management Systems: Ticketless Mobility, Guidance & Revenue Assurance',
      subtitle: 'Transforming commercial, airport, and municipal parking facilities with AI-powered ANPR, FASTag, and real-time guidance.',
      paragraphs: [
        'Neptune Automatic Parking Management Systems provide end-to-end smart parking automation that eliminates traffic congestion, accelerates vehicle ingress, and guarantees 100% transparent revenue collection. Engineered for shopping malls, airports, multi-level car parks (MLCP), commercial tech complexes, and hospital facilities, our systems replace manual ticket friction with automated digital intelligence.',
        'Powered by high-definition deep learning ANPR cameras with over 99.4% license plate recognition accuracy, our parking solutions support instant ticketless entry, automated FASTag tolling deductions, dynamic UPI QR payments, and contactless mobile pay-on-exit stations. Drivers spend less than 3 seconds per lane transaction, dramatically slashing queue lengths and perimeter exhaust emissions.',
        'Complementing automated entry is our intelligent Ultrasonic Parking Guidance System (PGS), which utilizes bay sensors and multi-level dynamic LED displays to navigate drivers straight to vacant parking spots. Operators maintain full operational control through our cloud management console, complete with tariff scheduling, automated space audits, and real-time occupancy heatmaps.'
      ],
      features: [
        {
          title: 'FASTag Automated Tolling',
          desc: 'NPCI-certified automated FASTag RFID processing clears registered vehicles in seconds without physical interaction or cash.',
          icon: '💳',
        },
        {
          title: '99.4%+ Deep-Learning ANPR',
          desc: 'Advanced computer vision accurately recognizes high-speed vehicle plates under adverse weather and night conditions.',
          icon: '📸',
        },
        {
          title: 'Ultrasonic Guidance & Occupancy Telemetry',
          desc: 'Real-time slot sensors and wayfinding LED screens reduce internal circulation time by up to 45%, maximizing bay yields.',
          icon: '📊',
        },
      ],
    },
    'accessories': {
      keyword: 'Access Automation & Security Accessories',
      eyebrow: 'Access Automation & Security Accessories',
      title: 'Heavy-Duty Access Automation & Security Accessories: Precision Sensors, Detection & Power Backup',
      subtitle: 'Industrial vehicle loop detectors, optical safety photocells, and surge-protected power infrastructure.',
      paragraphs: [
        'The performance and safety of automated perimeter gates, barriers, and turnstiles rely heavily on the quality of their underlying Access Automation & Security Accessories. Neptune manufactures and curates an industrial-grade portfolio of vehicle loop detectors, active infrared safety photocells, UHF long-range RFID readers, traffic signal indicators, and uninterruptible power supply (UPS) modules designed for unrelenting operational longevity.',
        'Our dual-channel inductive vehicle loop detectors feature advanced multi-frequency tuning and automatic sensitivity boost (ASB), ensuring reliable detection of motorcycles, commercial trucks, and high-chassis vehicles while completely eliminating cross-talk between adjacent traffic lanes. Paired with IP66 all-weather optical photocells, our systems provide instantaneous obstacle detection and automatic barrier arm reversal for absolute pedestrian and vehicle safety.',
        'Engineered to withstand severe voltage fluctuations, lightning surges, and ambient operating temperatures from -20°C to +70°C, Neptune security accessories deliver universal dry-contact relay interfacing, making them compatible with both Neptune equipment and third-party automation controllers.'
      ],
      features: [
        {
          title: 'Dual-Channel Loop Tuning',
          desc: 'Microprocessor-controlled vehicle frequency hopping detects all vehicle profiles with zero false-positives from metallic fencing.',
          icon: '🔄',
        },
        {
          title: 'IP66 Weather-Proof Safety Photocells',
          desc: 'High-intensity infrared alignment beams ensure fail-safe barrier reversal even in direct sunlight, heavy rain, or thick fog.',
          icon: '👁️',
        },
        {
          title: 'Industrial Voltage & Surge Defense',
          desc: 'Integrated MOV transient protection safeguards sensitive motherboard electronics against Indian power grid spikes.',
          icon: '⚡',
        },
      ],
    },
  };

  const activeContent = keywordContent[parentCategory.slug] || keywordContent['access-automation'];

  return (
    <div className="parent-category-page" style={{ paddingTop: '140px', paddingBottom: '80px' }}>
      <div className="layout-container">
        {/* 1. Breadcrumbs */}
        <nav className="breadcrumb-nav" aria-label="Breadcrumb" style={{ marginBottom: '1.5rem' }}>
          <Link href="/">Home</Link>
          <span className="breadcrumb-separator">/</span>
          <Link href="/products">Products</Link>
          <span className="breadcrumb-separator">/</span>
          <span className="breadcrumb-current">{parentCategory.name}</span>
        </nav>

        {/* 2. Hero Section */}
        <section
          className="category-hero-banner"
          style={{
            background: 'linear-gradient(135deg, #0A1128 0%, #101F42 60%, #1A2E5A 100%)',
            color: '#FFFFFF',
            borderRadius: 'var(--radius-lg)',
            padding: '3.5rem 2.5rem',
            marginBottom: '3rem',
            position: 'relative',
            overflow: 'hidden',
            boxShadow: '0 12px 30px rgba(10, 17, 40, 0.15)',
          }}
        >
          {/* Subtle ambient glow in background */}
          <div
            style={{
              position: 'absolute',
              top: '-30%',
              right: '-10%',
              width: '450px',
              height: '450px',
              background: 'radial-gradient(circle, rgba(86, 172, 221, 0.22) 0%, transparent 70%)',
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
                marginBottom: '1.25rem',
              }}
            >
              <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#10B981' }}></span>
              <span>Neptune Core Division &bull; Enterprise Solutions</span>
            </div>

            <h1
              className="force-white-heading"
              style={{
                fontFamily: "'Lexend', sans-serif",
                fontSize: 'clamp(2.25rem, 4.5vw, 3.25rem)',
                fontWeight: 800,
                lineHeight: 1.15,
                marginBottom: '1.25rem',
                color: '#FFFFFF',
                WebkitTextFillColor: '#FFFFFF',
                letterSpacing: '-0.02em',
              }}
            >
              {parentCategory.h1}
            </h1>

            <p
              style={{
                fontSize: '1.125rem',
                lineHeight: 1.6,
                color: '#FFFFFF',
                marginBottom: '1rem',
                fontWeight: 500,
              }}
            >
              {parentCategory.tagline}
            </p>

            <p
              style={{
                fontSize: '0.9375rem',
                lineHeight: 1.65,
                color: '#FFFFFF',
                marginBottom: '1rem',
                maxWidth: '800px',
              }}
            >
              {parentCategory.description}
            </p>
          </div>
        </section>

        {/* 3. Product Categories Showcase Grid */}
        <section id="product-categories" style={{ scrollMarginTop: '120px', marginBottom: '4.5rem' }}>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'flex-end',
              marginBottom: '2rem',
              flexWrap: 'wrap',
              gap: '1rem',
              borderBottom: '2px solid #E2E8F0',
              paddingBottom: '1rem',
            }}
          >
            <div>
              <span
                style={{
                  display: 'inline-block',
                  color: 'var(--color-logo-red)',
                  fontWeight: 800,
                  fontSize: '0.8125rem',
                  textTransform: 'uppercase',
                  letterSpacing: '0.08em',
                  marginBottom: '0.25rem',
                }}
              >
                Complete Division Portfolio
              </span>
              <h2
                style={{
                  fontFamily: "'Lexend', sans-serif",
                  fontSize: 'clamp(1.5rem, 2.8vw, 2rem)',
                  fontWeight: 800,
                  color: 'var(--color-logo-blue)',
                  margin: 0,
                }}
              >
                All Product Categories under {parentCategory.name}
              </h2>
            </div>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(360px, 1fr))',
              gap: '2rem',
            }}
          >
            {childCategories.map((cat) => (
              <div
                key={cat.categorySlug}
                style={{
                  background: '#FFFFFF',
                  borderRadius: 'var(--radius-lg)',
                  border: '1px solid var(--theme-border, #E2E8F0)',
                  overflow: 'hidden',
                  display: 'flex',
                  flexDirection: 'column',
                  boxShadow: '0 4px 15px rgba(0, 0, 0, 0.05)',
                  transition: 'transform 0.25s ease, box-shadow 0.25s ease, border-color 0.25s ease',
                }}
                className="hardware-model-card"
              >
                {/* Card Image Area */}
                <Link
                  href={`/products/${cat.categorySlug}`}
                  style={{
                    position: 'relative',
                    height: '220px',
                    background: '#F8FAFC',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    padding: '1.5rem',
                    borderBottom: '1px solid #E2E8F0',
                  }}
                >
                  <Image
                    src={cat.heroImage}
                    alt={cat.categoryName}
                    width={320}
                    height={190}
                    style={{ objectFit: 'contain', maxHeight: '100%', width: 'auto' }}
                    loading="lazy"
                  />
                </Link>

                {/* Card Content Area */}
                <div style={{ padding: '1.75rem', display: 'flex', flexDirection: 'column', flexGrow: 1, justifyContent: 'space-between' }}>
                  <div>
                    <h3
                      style={{
                        fontFamily: "'Lexend', sans-serif",
                        fontSize: '1.25rem',
                        fontWeight: 800,
                        lineHeight: 1.3,
                        marginBottom: '0.75rem',
                      }}
                    >
                      <Link
                        href={`/products/${cat.categorySlug}`}
                        style={{ color: 'var(--color-logo-blue)', textDecoration: 'none' }}
                      >
                        {cat.categoryName}
                      </Link>
                    </h3>
                    <p
                      style={{
                        fontSize: '0.875rem',
                        color: '#64748B',
                        lineHeight: 1.6,
                        marginBottom: '1.25rem',
                        display: '-webkit-box',
                        WebkitLineClamp: 3,
                        WebkitBoxOrient: 'vertical',
                        overflow: 'hidden',
                      }}
                    >
                      {cat.tagline || cat.description}
                    </p>

                    {/* Top Highlights List */}
                    {cat.highlights && cat.highlights.length > 0 && (
                      <ul
                        style={{
                          listStyle: 'none',
                          padding: 0,
                          margin: 0,
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '0.5rem',
                        }}
                      >
                        {cat.highlights.slice(0, 2).map((hl, hIdx) => (
                          <li
                            key={hIdx}
                            style={{
                              display: 'flex',
                              alignItems: 'flex-start',
                              gap: '0.5rem',
                              fontSize: '0.8125rem',
                              color: '#334155',
                              lineHeight: 1.4,
                            }}
                          >
                            <svg
                              viewBox="0 0 24 24"
                              fill="none"
                              stroke="currentColor"
                              strokeWidth="2.5"
                              style={{ color: '#10B981', flexShrink: 0, width: '16px', height: '16px', marginTop: '1px' }}
                            >
                              <polyline points="20 6 9 17 4 12" />
                            </svg>
                            <span>{hl}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Dynamic Keyword-Rich Technical & Overview Section */}
        {activeContent && (
          <section
            style={{
              background: '#FFFFFF',
              border: '1px solid #E2E8F0',
              borderRadius: 'var(--radius-lg)',
              padding: '3.25rem 2.5rem',
              marginBottom: '3.5rem',
              boxShadow: '0 4px 20px rgba(10, 17, 40, 0.04)',
            }}
          >
            <div style={{ maxWidth: '920px', marginBottom: '2.5rem' }}>
              <span
                style={{
                  color: 'var(--color-logo-red)',
                  fontWeight: 800,
                  fontSize: '0.8125rem',
                  textTransform: 'uppercase',
                  letterSpacing: '0.08em',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.4rem',
                  marginBottom: '0.5rem',
                }}
              >
                <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: 'var(--color-logo-red)' }}></span>
                {activeContent.eyebrow}
              </span>
              <h2
                style={{
                  fontFamily: "'Lexend', sans-serif",
                  fontSize: 'clamp(1.6rem, 2.5vw, 2.2rem)',
                  fontWeight: 800,
                  color: 'var(--color-logo-blue)',
                  lineHeight: 1.3,
                  marginBottom: '0.75rem',
                }}
              >
                {activeContent.title}
              </h2>
              <p
                style={{
                  fontSize: '1.0625rem',
                  color: '#475569',
                  lineHeight: 1.6,
                  fontWeight: 500,
                  margin: 0,
                }}
              >
                {activeContent.subtitle}
              </p>
            </div>

            {/* Core Capability Cards */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
                gap: '1.5rem',
                marginBottom: '2.5rem',
              }}
            >
              {activeContent.features.map((feat, idx) => (
                <div
                  key={idx}
                  style={{
                    background: '#F8FAFC',
                    border: '1px solid #E2E8F0',
                    borderRadius: '12px',
                    padding: '1.5rem',
                    borderLeft: '4px solid #01358B',
                  }}
                >
                  <div style={{ fontSize: '1.75rem', marginBottom: '0.65rem' }}>{feat.icon}</div>
                  <h3
                    style={{
                      fontFamily: "'Lexend', sans-serif",
                      fontSize: '1.05rem',
                      fontWeight: 700,
                      color: '#0F172A',
                      marginBottom: '0.4rem',
                    }}
                  >
                    {feat.title}
                  </h3>
                  <p style={{ fontSize: '0.875rem', color: '#64748B', lineHeight: 1.55, margin: 0 }}>
                    {feat.desc}
                  </p>
                </div>
              ))}
            </div>

            {/* In-Depth Technical Prose with Keywords */}
            <div
              style={{
                color: '#334155',
                fontSize: '0.9625rem',
                lineHeight: 1.75,
                display: 'flex',
                flexDirection: 'column',
                gap: '1.15rem',
                borderTop: '1px solid #F1F5F9',
                paddingTop: '2rem',
              }}
            >
              {activeContent.paragraphs.map((p, idx) => (
                <p key={idx} style={{ margin: 0 }}>
                  {p}
                </p>
              ))}
            </div>
          </section>
        )}

        {/* 4. Division Highlights & Engineering Capabilities */}
        <section
          style={{
            background: '#F8FAFC',
            border: '1px solid #E2E8F0',
            borderRadius: 'var(--radius-lg)',
            padding: '3rem 2.5rem',
            marginBottom: '4.5rem',
          }}
        >
          <div style={{ maxWidth: '850px', marginBottom: '2.5rem' }}>
            <span
              style={{
                color: 'var(--color-logo-red)',
                fontWeight: 800,
                fontSize: '0.8125rem',
                textTransform: 'uppercase',
                letterSpacing: '0.08em',
                display: 'block',
                marginBottom: '0.25rem',
              }}
            >
              Engineering Principles
            </span>
            <h2
              style={{
                fontFamily: "'Lexend', sans-serif",
                fontSize: 'clamp(1.5rem, 2.5vw, 2rem)',
                fontWeight: 800,
                color: 'var(--color-logo-blue)',
                lineHeight: 1.25,
                margin: 0,
              }}
            >
              Why Enterprise Facilities Choose Neptune {parentCategory.name}
            </h2>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
              gap: '1.5rem',
            }}
          >
            {parentCategory.highlights.map((hl, idx) => (
              <div
                key={idx}
                style={{
                  background: '#FFFFFF',
                  border: '1px solid #E2E8F0',
                  borderRadius: 'var(--radius-md)',
                  padding: '1.5rem',
                  boxShadow: '0 2px 6px rgba(0,0,0,0.03)',
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: '1rem',
                }}
              >
                <div
                  style={{
                    width: '36px',
                    height: '36px',
                    borderRadius: '8px',
                    background: '#EFF6FF',
                    color: 'var(--color-logo-blue)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                    fontWeight: 800,
                    fontSize: '0.875rem',
                  }}
                >
                  {String(idx + 1).padStart(2, '0')}
                </div>
                <p style={{ margin: 0, fontSize: '0.9375rem', color: '#334155', lineHeight: 1.55, fontWeight: 500 }}>
                  {hl}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* 5. Key Industry Applications */}
        <section style={{ marginBottom: '4.5rem' }}>
          <div style={{ maxWidth: '800px', marginBottom: '2.5rem' }}>
            <span
              style={{
                color: 'var(--color-logo-red)',
                fontWeight: 800,
                fontSize: '0.8125rem',
                textTransform: 'uppercase',
                letterSpacing: '0.08em',
                display: 'block',
                marginBottom: '0.25rem',
              }}
            >
              Field Deployments
            </span>
            <h2
              style={{
                fontFamily: "'Lexend', sans-serif",
                fontSize: 'clamp(1.5rem, 2.5vw, 2rem)',
                fontWeight: 800,
                color: 'var(--color-logo-blue)',
                lineHeight: 1.25,
                margin: 0,
              }}
            >
              Key Sectors &amp; Mission-Critical Applications
            </h2>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
              gap: '1.5rem',
            }}
          >
            {parentCategory.applications.map((app, idx) => (
              <div
                key={idx}
                style={{
                  background: '#FFFFFF',
                  border: '1px solid #E2E8F0',
                  borderRadius: 'var(--radius-lg)',
                  padding: '1.75rem',
                  boxShadow: '0 4px 12px rgba(0,0,0,0.03)',
                  borderTop: '4px solid var(--color-logo-blue)',
                }}
              >
                <h3
                  style={{
                    fontFamily: "'Lexend', sans-serif",
                    fontSize: '1.125rem',
                    fontWeight: 700,
                    color: 'var(--color-logo-blue)',
                    marginBottom: '0.5rem',
                  }}
                >
                  {app.title}
                </h3>
                <p style={{ fontSize: '0.875rem', color: '#64748B', lineHeight: 1.6, margin: 0 }}>
                  {app.desc}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* 6. Explore Other Core Divisions */}
        <section
          style={{
            background: 'linear-gradient(135deg, #F8FAFC 0%, #EEF2F6 100%)',
            border: '1px solid #E2E8F0',
            borderRadius: 'var(--radius-lg)',
            padding: '3rem 2.5rem',
            marginBottom: '4.5rem',
          }}
        >
          <div style={{ marginBottom: '2rem' }}>
            <span
              style={{
                color: 'var(--color-logo-blue)',
                fontWeight: 700,
                fontSize: '0.8125rem',
                textTransform: 'uppercase',
                letterSpacing: '0.08em',
                display: 'block',
                marginBottom: '0.25rem',
              }}
            >
              Integrated Systems Portfolio
            </span>
            <h2
              style={{
                fontFamily: "'Lexend', sans-serif",
                fontSize: '1.5rem',
                fontWeight: 800,
                color: 'var(--color-logo-blue)',
                margin: 0,
              }}
            >
              Explore Neptune&apos;s Other Product Divisions
            </h2>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
              gap: '1.5rem',
            }}
          >
            {siblingDivisions.map((sib) => (
              <Link
                key={sib.slug}
                href={`/products/${sib.slug}`}
                style={{
                  background: '#FFFFFF',
                  borderRadius: 'var(--radius-md)',
                  padding: '1.5rem',
                  border: '1px solid #CBD5E1',
                  textDecoration: 'none',
                  color: 'inherit',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  boxShadow: '0 2px 8px rgba(0,0,0,0.04)',
                  transition: 'transform 0.2s ease, box-shadow 0.2s ease, border-color 0.2s ease',
                }}
                className="hardware-model-card"
              >
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
                    <span
                      style={{
                        background: '#EFF6FF',
                        color: 'var(--color-logo-blue)',
                        fontSize: '0.6875rem',
                        fontWeight: 700,
                        padding: '0.2rem 0.5rem',
                        borderRadius: '4px',
                        textTransform: 'uppercase',
                      }}
                    >
                      {sib.categorySlugs.length} Categories
                    </span>
                    <span style={{ fontSize: '0.75rem', color: '#64748B', fontWeight: 600 }}>Division</span>
                  </div>
                  <h3
                    style={{
                      fontFamily: "'Lexend', sans-serif",
                      fontSize: '1.125rem',
                      fontWeight: 700,
                      color: 'var(--color-logo-blue)',
                      marginBottom: '0.5rem',
                    }}
                  >
                    {sib.name}
                  </h3>
                  <p
                    style={{
                      fontSize: '0.8125rem',
                      color: '#64748B',
                      lineHeight: 1.5,
                      margin: 0,
                      display: '-webkit-box',
                      WebkitLineClamp: 2,
                      WebkitBoxOrient: 'vertical',
                      overflow: 'hidden',
                    }}
                  >
                    {sib.tagline}
                  </p>
                </div>

                <div
                  style={{
                    marginTop: '1.25rem',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    paddingTop: '0.75rem',
                    borderTop: '1px solid #F1F5F9',
                    fontSize: '0.8125rem',
                    color: 'var(--color-logo-blue)',
                    fontWeight: 700,
                  }}
                >
                  <span>Explore {sib.name}</span>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                    <polyline points="9 18 15 12 9 6" />
                  </svg>
                </div>
              </Link>
            ))}
          </div>
        </section>

        {/* 7. Bottom Lead Capture Banner */}
        <section
          style={{
            background: 'linear-gradient(135deg, #0A1128 0%, #1A2E5A 100%)',
            color: '#FFFFFF',
            borderRadius: 'var(--radius-lg)',
            padding: '3rem 2.5rem',
            display: 'flex',
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '2rem',
            boxShadow: '0 10px 25px rgba(10, 17, 40, 0.2)',
          }}
        >
          <div style={{ maxWidth: '650px' }}>
            <span
              style={{
                color: '#56ACDD',
                fontWeight: 700,
                fontSize: '0.8125rem',
                textTransform: 'uppercase',
                letterSpacing: '0.08em',
                display: 'block',
                marginBottom: '0.5rem',
              }}
            >
              Pan-India Engineering &amp; Turnkey Execution
            </span>
            <h2
              className="force-white-heading"
              style={{
                fontFamily: "'Lexend', sans-serif",
                fontSize: 'clamp(1.5rem, 3vw, 2.25rem)',
                fontWeight: 800,
                lineHeight: 1.25,
                marginBottom: '0.75rem',
                color: '#FFFFFF',
                WebkitTextFillColor: '#FFFFFF',
              }}
            >
              Consult Neptune Engineers for Your {parentCategory.name} Deployment
            </h2>
            <p style={{ fontSize: '0.9375rem', color: '#CBD5E1', lineHeight: 1.6, margin: 0 }}>
              Speak with certified systems specialists to review facility layouts, lane geometry, duty requirements, and custom software integration.
            </p>
          </div>
          <div>
            <Link
              href="/contact"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.65rem',
                background: '#D32628',
                color: '#FFFFFF',
                padding: '0.95rem 2rem',
                borderRadius: '8px',
                fontWeight: 700,
                fontSize: '0.95rem',
                textDecoration: 'none',
                boxShadow: '0 4px 14px rgba(211, 38, 40, 0.35)',
                transition: 'all 0.2s ease',
              }}
              className="banner-contact-btn"
            >
              <span>Contact Us</span>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <line x1="5" y1="12" x2="19" y2="12" />
                <polyline points="12 5 19 12 12 19" />
              </svg>
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
