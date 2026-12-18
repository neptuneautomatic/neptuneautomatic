'use client';

import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useModal } from '@/context/ModalContext';

interface LeaderProfile {
  name: string;
  role: string;
  tenure: string;
  bio: string[];
  focus: string[];
  quote: string;
  image: string;
}

const LEADERS: LeaderProfile[] = [
  {
    name: 'Mr. Deepak Kapoor',
    role: 'Founder, Chairman & Managing Director — Neptune Group',
    tenure: '30+ Years Industry Leadership',
    image: '/assets/images/untitled-design-55.webp',
    bio: [
      'Mr. Deepak Kapoor is the visionary Founder, Chairman & Managing Director of the NEPTUNE GROUP, the driving force behind Neptune’s distinction in Smart Energy Management, Power Quality, and Industrial Automation across India.',
      'With over three decades of experience, he established the Group of Companies as a trusted name in intelligent electrical switchboards, power-factor correction devices, and energy-saving systems, guided by the enduring ethos of "I Love Energy."',
      'In 2005, under his leadership as Managing Director, FAAC India was established through a strategic direct partnership with FAAC S.p.A. (Italy), bringing world-class European automation technology to the Indian subcontinent.',
      'Recognizing the rapid expansion of India’s smart city and infrastructure roadmap, the company was rebranded in 2017 as NEPTUNE AUTOMATIC — cementing its role as India’s foremost indigenous manufacturer and turnkey integrator of hostile vehicle mitigation and access control infrastructure.',
    ],
    focus: [
      'Strategic Corporate Vision & International Technology Partnerships',
      'Indigenous Manufacturing & "Make in India" Self-Reliance',
      'ESG, Sustainable Kinetic Engineering & High-Efficiency BLDC Systems',
    ],
    quote:
      'True security is not just about stopping a threat; it is about building enduring engineering reliability that works flawlessly thousands of times every single day.',
  },
];

const MILESTONES = [
  {
    era: 'Foundation',
    title: 'Neptune Group & Smart Energy',
    desc: 'Established Neptune Group as a benchmark in intelligent electrical switchboards, power-factor correction, and energy management systems under the "I Love Energy" philosophy.',
  },
  {
    era: '2005',
    title: 'FAAC India Partnership',
    desc: 'Formed a strategic partnership with FAAC S.p.A. (Italy), introducing world-class European vehicular barriers, bollards, and automated entrance systems to India.',
  },
  {
    era: '2017',
    title: 'Neptune Automatic Rebrand',
    desc: 'Evolved into NEPTUNE AUTOMATIC to spearhead indigenous R&D, domestic manufacturing, and nationwide turnkey perimeter defense for India’s smart city infrastructure.',
  },
  {
    era: 'Today',
    title: 'Indigenous HVM & Smart Mobility',
    desc: 'Delivering ISO 9001:2015 certified crash-rated bollards, BLDC barriers, and FASTag smart parking ecosystems across 1,500+ airports, defense bases, and enterprise campuses.',
  },
];

const GOVERNANCE_PILLARS = [
  {
    title: 'ISO 9001:2015 Quality Assurance',
    desc: 'Rigorous factory endurance testing, cyclic fatigue validation, and end-to-end quality documentation across every electromechanical and hydraulic unit.',
    icon: (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
        <polyline points="9 12 11 14 15 10" />
      </svg>
    ),
  },
  {
    title: 'Make-in-India Manufacturing',
    desc: 'Precision fabrication, custom engineering laboratories, and localized spare-parts inventories built to minimize lead times and lifecycle operating costs.',
    icon: (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
        <rect x="2" y="7" width="20" height="14" rx="2" ry="2" />
        <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16" />
      </svg>
    ),
  },
  {
    title: 'Global Safety Compliance',
    desc: 'Infrastructure engineering aligned with ASTM F2656, PAS 68, and IWA 14-1 crash standards alongside pan-India civil commissioning and SLA maintenance.',
    icon: (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
        <circle cx="12" cy="12" r="10" />
        <line x1="2" y1="12" x2="22" y2="12" />
        <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
      </svg>
    ),
  },
];

export default function LeadershipView() {
  const { openQuote } = useModal();

  return (
    <div className="leadership-page" style={{ paddingTop: '140px', paddingBottom: '90px' }}>
      <div className="layout-container">
        {/* Breadcrumb Navigation */}
        <nav className="breadcrumb-nav" aria-label="Breadcrumb" style={{ marginBottom: '1.5rem' }}>
          <Link href="/">Home</Link>
          <span className="breadcrumb-separator">/</span>
          <Link href="/why-neptune">About Us</Link>
          <span className="breadcrumb-separator">/</span>
          <span className="breadcrumb-current">Executive Leadership</span>
        </nav>

        {/* Hero Section */}
        <section
          className="category-hero-banner"
          style={{
            background: 'linear-gradient(135deg, #062179 0%, #2d50a1 60%, #385aa4 100%)',
            color: '#FFFFFF',
            borderRadius: 'var(--radius-lg)',
            padding: 'clamp(2.5rem, 5vw, 3.75rem) clamp(1.5rem, 4vw, 3rem)',
            marginBottom: '3.25rem',
            position: 'relative',
            overflow: 'hidden',
            boxShadow: '0 20px 45px rgba(6, 33, 121, 0.2)',
          }}
        >
          <div
            style={{
              position: 'absolute',
              top: '-30%',
              right: '-10%',
              width: '450px',
              height: '450px',
              background: 'radial-gradient(circle, rgba(86, 172, 221, 0.24) 0%, transparent 70%)',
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
                background: 'rgba(86, 172, 221, 0.16)',
                border: '1px solid rgba(86, 172, 221, 0.45)',
                borderRadius: '9999px',
                padding: '0.35rem 0.9rem',
                fontSize: '0.75rem',
                fontWeight: 700,
                color: '#56ACDD',
                textTransform: 'uppercase',
                letterSpacing: '0.06em',
                marginBottom: '1.1rem',
              }}
            >
              <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#10B981' }}></span>
              <span>Vision &bull; Engineering Integrity &bull; Decades of Excellence</span>
            </div>

            <h1
              className="force-white-heading leadership-hero-heading"
              style={{
                fontFamily: "'IBM Plex Sans', sans-serif",
                fontSize: 'var(--site-h1-size)',
                fontWeight: 800,
                lineHeight: 1.15,
                marginBottom: '1rem',
                color: '#FFFFFF',
                WebkitTextFillColor: '#FFFFFF',
              }}
            >
              Executive Leadership
            </h1>

            <p
              style={{
                fontSize: 'clamp(1rem, 1.25vw, 1.125rem)',
                lineHeight: 1.65,
                color: '#E2E8F0',
                marginBottom: '2rem',
                maxWidth: '780px',
              }}
            >
              Guiding India’s premier access automation and hostile vehicle mitigation company. Meet the executive visionaries driving technological innovation, indigenous manufacturing, and institutional trust at Neptune Automatic.
            </p>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem', alignItems: 'center' }}>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => openQuote('Executive Engineering Consultation')}
                style={{
                  background: '#D32628',
                  borderColor: '#D32628',
                  padding: '0.85rem 1.75rem',
                  fontWeight: 700,
                }}
              >
                <span>Connect with Leadership Team</span>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <line x1="5" y1="12" x2="19" y2="12" />
                  <polyline points="12 5 19 12 12 19" />
                </svg>
              </button>

              <Link
                href="/careers"
                className="btn btn-outline"
                style={{
                  background: 'rgba(255, 255, 255, 0.1)',
                  borderColor: 'rgba(255, 255, 255, 0.3)',
                  color: '#FFFFFF',
                  padding: '0.85rem 1.5rem',
                  fontWeight: 600,
                }}
              >
                <span>Explore Careers at Neptune &rarr;</span>
              </Link>
            </div>
          </div>
        </section>

        {/* Executive Profiles (2-Column Balanced Layout) */}
        <section style={{ marginBottom: '4rem' }}>
          {LEADERS.map((leader, idx) => (
            <div key={idx} className="leadership-profile-card">
              {/* Left Column: Framed Portrait & Quote */}
              <div className="leadership-portrait-col">
                <div className="leadership-photo-frame">
                  <div className="leadership-photo-inner">
                    <Image
                      src={leader.image}
                      alt={leader.name}
                      width={341}
                      height={378}
                      style={{
                        width: '100%',
                        height: 'auto',
                        display: 'block',
                        borderRadius: '10px',
                        objectFit: 'cover',
                      }}
                      priority
                    />
                  </div>
                  <div className="leadership-tenure-badge">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                      <circle cx="12" cy="8" r="7" />
                      <polyline points="8.21 13.89 7 23 12 20 17 23 15.79 13.88" />
                    </svg>
                    <span>{leader.tenure}</span>
                  </div>
                </div>

                {/* Executive Philosophy Quote */}
                <blockquote className="leadership-quote-card">
                  <svg
                    width="24"
                    height="24"
                    viewBox="0 0 24 24"
                    fill="currentColor"
                    style={{ color: 'rgba(6, 33, 121, 0.18)', marginBottom: '0.5rem' }}
                    aria-hidden="true"
                  >
                    <path d="M14.017 21v-7.391c0-5.704 3.731-9.57 8.983-10.609l.995 2.151c-2.432.917-3.995 3.638-3.995 5.849h4v10h-9.983zm-14.017 0v-7.391c0-5.704 3.748-9.57 9-10.609l.996 2.151c-2.433.917-3.996 3.638-3.996 5.849h3.983v10h-9.983z" />
                  </svg>
                  <p style={{ margin: 0 }}>&ldquo;{leader.quote}&rdquo;</p>
                </blockquote>
              </div>

              {/* Right Column: Executive Biography & Strategic Focus */}
              <div className="leadership-bio-col">
                <div
                  style={{
                    display: 'inline-block',
                    fontSize: '0.75rem',
                    fontWeight: 700,
                    color: '#D32628',
                    textTransform: 'uppercase',
                    letterSpacing: '0.09em',
                    marginBottom: '0.4rem',
                  }}
                >
                  Executive Profile
                </div>

                <h2
                  style={{
                    fontFamily: "'IBM Plex Sans', sans-serif",
                    fontSize: 'clamp(1.65rem, 2.5vw, 2.15rem)',
                    fontWeight: 800,
                    color: 'var(--color-logo-blue)',
                    marginBottom: '0.35rem',
                    lineHeight: 1.2,
                  }}
                >
                  {leader.name}
                </h2>

                <div
                  style={{
                    fontSize: '1rem',
                    fontWeight: 600,
                    color: '#334155',
                    paddingBottom: '1.25rem',
                    marginBottom: '1.5rem',
                    borderBottom: '1px solid var(--theme-border)',
                  }}
                >
                  {leader.role}
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginBottom: '2rem' }}>
                  {leader.bio.map((paragraph, pIdx) => (
                    <p
                      key={pIdx}
                      style={{
                        fontSize: '0.96rem',
                        letterSpacing: 'var(--cds-body-02-letter-spacing, 0)',
                        lineHeight: 'var(--cds-body-02-line-height, 1.5)',
                        color: '#000000',
                        margin: 0,
                      }}
                    >
                      {paragraph}
                    </p>
                  ))}
                </div>

                {/* Strategic Focus Areas */}
                <div
                  style={{
                    background: '#F8FAFC',
                    borderRadius: '12px',
                    padding: '1.35rem 1.5rem',
                    border: '1px solid #E2E8F0',
                  }}
                >
                  <div
                    style={{
                      fontSize: '0.78rem',
                      fontWeight: 800,
                      textTransform: 'uppercase',
                      letterSpacing: '0.07em',
                      color: 'var(--color-logo-blue)',
                      marginBottom: '0.85rem',
                    }}
                  >
                    Strategic Focus Areas
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
                    {leader.focus.map((fItem, fIdx) => (
                      <div
                        key={fIdx}
                        style={{
                          display: 'flex',
                          alignItems: 'flex-start',
                          gap: '0.65rem',
                          fontSize: '0.9rem',
                          fontWeight: 600,
                          color: '#1E293B',
                          lineHeight: 1.45,
                        }}
                      >
                        <span
                          style={{
                            width: '20px',
                            height: '20px',
                            borderRadius: '50%',
                            background: 'rgba(16, 185, 129, 0.14)',
                            color: '#059669',
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            flexShrink: 0,
                            marginTop: '1px',
                          }}
                        >
                          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
                            <polyline points="20 6 9 17 4 12" />
                          </svg>
                        </span>
                        <span>{fItem}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </section>

        {/* Corporate Evolution & Milestones */}
        <section style={{ marginBottom: '4rem' }}>
          <div style={{ marginBottom: '1.75rem' }}>
            <h2 className="section-title" style={{ marginBottom: 0 }}>
              Key Leadership &amp; Enterprise Milestones
            </h2>
          </div>

          <div className="leadership-milestones-grid">
            {MILESTONES.map((item, idx) => (
              <div key={idx} className="leadership-milestone-card">
                <div className="leadership-milestone-era">{item.era}</div>
                <h3
                  style={{
                    fontFamily: "'IBM Plex Sans', sans-serif",
                    fontSize: '1.05rem',
                    fontWeight: 700,
                    color: 'var(--color-logo-blue)',
                    marginBottom: '0.5rem',
                  }}
                >
                  {item.title}
                </h3>
                <p
                  style={{
                    fontSize: '0.875rem',
                    letterSpacing: 'var(--cds-body-02-letter-spacing, 0)',
                    lineHeight: 'var(--cds-body-02-line-height, 1.5)',
                    color: '#000000',
                    margin: 0,
                  }}
                >
                  {item.desc}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Governance & Quality Pledge */}
        <section
          style={{
            background: '#F8FAFC',
            border: '1px solid var(--theme-border)',
            borderRadius: 'var(--radius-lg)',
            padding: 'clamp(2rem, 4vw, 3rem)',
          }}
        >
          <div style={{ textAlign: 'center', maxWidth: '760px', margin: '0 auto 2.25rem auto' }}>
            <h2
              style={{
                fontFamily: "'IBM Plex Sans', sans-serif",
                fontSize: 'var(--site-h2-size)',
                fontWeight: 800,
                color: 'var(--color-logo-blue)',
                marginBottom: '0.75rem',
                textAlign: 'center',
              }}
            >
              Corporate Governance &amp; ISO 9001:2015 Quality Commitment
            </h2>
            <p style={{ color: '#000000', letterSpacing: 'var(--cds-body-02-letter-spacing, 0)', lineHeight: 'var(--cds-body-02-line-height, 1.5)', margin: 0, fontSize: '0.96rem' }}>
              Our leadership team enforces rigid quality audits across all design, manufacturing, civil installation, and after-sales support tiers, ensuring compliance with international defense and life-safety codes.
            </p>
          </div>

          <div className="leadership-governance-grid" style={{ marginBottom: '2.25rem' }}>
            {GOVERNANCE_PILLARS.map((pillar, idx) => (
              <div key={idx} className="leadership-governance-card">
                <div className="leadership-governance-icon">{pillar.icon}</div>
                <h3
                  style={{
                    fontFamily: "'IBM Plex Sans', sans-serif",
                    fontSize: '1.02rem',
                    fontWeight: 700,
                    color: 'var(--color-logo-blue)',
                    marginBottom: '0.45rem',
                  }}
                >
                  {pillar.title}
                </h3>
                <p style={{ fontSize: '0.875rem', letterSpacing: 'var(--cds-body-02-letter-spacing, 0)', lineHeight: 'var(--cds-body-02-line-height, 1.5)', color: '#000000', margin: 0 }}>
                  {pillar.desc}
                </p>
              </div>
            ))}
          </div>

          <div style={{ display: 'flex', justifyContent: 'center', gap: '1rem', flexWrap: 'wrap' }}>
            <Link href="/contact" className="btn btn-primary">
              <span>Contact Headquarters &rarr;</span>
            </Link>
            <Link href="/why-neptune" className="btn btn-outline">
              <span>Explore Why Neptune</span>
            </Link>
          </div>
        </section>
      </div>
    </div>
  );
}
