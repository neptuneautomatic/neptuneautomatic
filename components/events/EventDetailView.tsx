'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { EventDetail, ALL_EVENTS } from '@/data/eventsData';

interface Props {
  event: EventDetail;
}

export default function EventDetailView({ event }: Props) {
  // Form State
  const [fullName, setFullName] = useState('');
  const [company, setCompany] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [jobTitle, setJobTitle] = useState('');
  const [interest, setInterest] = useState('Crash Bollards & Hostile Vehicle Mitigation');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [submitError, setSubmitError] = useState('');

  const isUpcoming = event.type === 'upcoming';

  const otherEvents = ALL_EVENTS.filter((e) => e.slug !== event.slug);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setSubmitError('');

    try {
      const res = await fetch('/api/forms/submit/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          formSlug: 'product-enquiry',
          formCode: 'event-registration',
          sourcePage: `/events/${event.slug}`,
          data: {
            name: fullName,
            email,
            phone,
            company,
            jobTitle,
            product: `${event.shortName} Registration`,
            eventName: event.title,
            eventSlug: event.slug,
            interest,
            message,
            subject: `Event Registration / Meeting: ${event.shortName} — ${fullName} (${company || 'Enterprise'})`,
          },
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to submit registration. Please try again.');
      }

      setSubmitted(true);
    } catch (err: any) {
      setSubmitError(err.message || 'Network error occurred. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="event-detail-page" style={{ paddingTop: '140px', paddingBottom: '90px' }}>
      <div className="layout-container">
        {/* Breadcrumb Navigation */}
        <nav className="breadcrumb-nav" aria-label="Breadcrumb" style={{ marginBottom: '1.5rem' }}>
          <Link href="/">Home</Link>
          <span className="breadcrumb-separator">/</span>
          <Link href="/events">Events</Link>
          <span className="breadcrumb-separator">/</span>
          <span className="breadcrumb-current">{event.shortName}</span>
        </nav>

        {/* 1. Hero Banner */}
        <section
          className="category-hero-banner"
          style={{
            background: 'linear-gradient(135deg, #0A1128 0%, #101F42 60%, #1A2E5A 100%)',
            color: '#FFFFFF',
            borderRadius: 'var(--radius-lg)',
            padding: '3.25rem 2.5rem',
            marginBottom: '3rem',
            position: 'relative',
            overflow: 'hidden',
            boxShadow: '0 12px 30px rgba(10, 17, 40, 0.15)',
          }}
        >
          <div
            style={{
              position: 'absolute',
              top: '-30%',
              right: '-10%',
              width: '450px',
              height: '450px',
              background: 'radial-gradient(circle, rgba(86, 172, 221, 0.25) 0%, transparent 70%)',
              pointerEvents: 'none',
            }}
          />

          <div style={{ position: 'relative', zIndex: 1, maxWidth: '880px' }}>
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.5rem',
                background: isUpcoming ? 'rgba(59, 130, 246, 0.2)' : 'rgba(16, 185, 129, 0.2)',
                border: isUpcoming ? '1px solid rgba(59, 130, 246, 0.4)' : '1px solid rgba(16, 185, 129, 0.4)',
                borderRadius: '9999px',
                padding: '0.35rem 0.85rem',
                fontSize: '0.75rem',
                fontWeight: 700,
                color: isUpcoming ? '#60A5FA' : '#34D399',
                textTransform: 'uppercase',
                letterSpacing: '0.05em',
                marginBottom: '1rem',
              }}
            >
              <span
                style={{
                  width: '8px',
                  height: '8px',
                  borderRadius: '50%',
                  background: isUpcoming ? '#3B82F6' : '#10B981',
                }}
              />
              <span>
                {event.statusLabel} &bull; {event.category}
              </span>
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
              {event.title}
            </h1>

            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                gap: '1.25rem',
                alignItems: 'center',
                fontSize: '0.95rem',
                color: '#E2E8F0',
                marginBottom: '1.5rem',
              }}
            >
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem', fontWeight: 600 }}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                  <line x1="16" y1="2" x2="16" y2="6" />
                  <line x1="8" y1="2" x2="8" y2="6" />
                  <line x1="3" y1="10" x2="21" y2="10" />
                </svg>
                {event.date}
              </span>

              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
                  <circle cx="12" cy="10" r="3" />
                </svg>
                {event.location}
              </span>

              <span
                style={{
                  background: 'rgba(255, 255, 255, 0.15)',
                  padding: '0.2rem 0.65rem',
                  borderRadius: '4px',
                  fontWeight: 700,
                  fontSize: '0.85rem',
                  color: '#FFFFFF',
                }}
              >
                {event.booth}
              </span>
            </div>

            <p style={{ fontSize: '1.05rem', lineHeight: 1.65, color: '#CBD5E1', marginBottom: '2rem' }}>
              {event.description}
            </p>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem', alignItems: 'center' }}>
              <a
                href="#event-registration"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.55rem',
                  background: '#D32628',
                  color: '#FFFFFF',
                  padding: '0.9rem 1.85rem',
                  borderRadius: '8px',
                  fontWeight: 700,
                  fontSize: '0.95rem',
                  textDecoration: 'none',
                  boxShadow: '0 4px 15px rgba(211, 38, 40, 0.35)',
                  transition: 'all 0.2s ease',
                }}
              >
                <span>{isUpcoming ? 'Register for VIP Booth Pass & Meeting' : 'Request Event Case Study & Specs'} &darr;</span>
              </a>

              <a
                href="tel:+918010807000"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  background: 'rgba(255, 255, 255, 0.1)',
                  border: '1px solid rgba(255, 255, 255, 0.3)',
                  color: '#FFFFFF',
                  padding: '0.9rem 1.5rem',
                  borderRadius: '8px',
                  fontWeight: 600,
                  fontSize: '0.9375rem',
                  textDecoration: 'none',
                }}
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
                </svg>
                <span>Hotline: +91 8010 807 000</span>
              </a>
            </div>
          </div>
        </section>

        {/* 2. Main Body Grid: Details & Registration Form */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '2.5rem', marginBottom: '4rem' }}>
          {/* Left Column: Technical Overview & Highlights */}
          <div>
            {/* Overview Section */}
            <div
              style={{
                background: '#FFFFFF',
                border: '1px solid #E2E8F0',
                borderRadius: 'var(--radius-lg)',
                padding: '2.5rem',
                marginBottom: '2rem',
                boxShadow: '0 4px 15px rgba(0, 0, 0, 0.04)',
              }}
            >
              <span
                style={{
                  color: 'var(--color-logo-red)',
                  fontWeight: 800,
                  fontSize: '0.8125rem',
                  textTransform: 'uppercase',
                  letterSpacing: '0.08em',
                  display: 'block',
                  marginBottom: '0.4rem',
                }}
              >
                Event Brief &amp; Focus
              </span>
              <h2
                style={{
                  fontFamily: "'Lexend', sans-serif",
                  fontSize: 'var(--site-h2-size)',
                  fontWeight: 800,
                  color: 'var(--color-logo-blue)',
                  marginBottom: '1rem',
                }}
              >
                Engineering Significance &amp; Exhibition Scope
              </h2>

              {event.overviewHtml ? (
                <div
                  style={{ color: '#475569', fontSize: '0.9625rem', lineHeight: 1.7 }}
                  dangerouslySetInnerHTML={{ __html: event.overviewHtml }}
                />
              ) : (
                <p style={{ color: '#475569', fontSize: '0.9625rem', lineHeight: 1.7 }}>
                  {event.description}
                </p>
              )}

              {event.expectedAttendees && (
                <div
                  style={{
                    marginTop: '1.5rem',
                    background: '#F8FAFC',
                    border: '1px solid #E2E8F0',
                    borderRadius: '8px',
                    padding: '1rem 1.25rem',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.75rem',
                  }}
                >
                  <span style={{ fontSize: '1.4rem' }}>👥</span>
                  <div>
                    <div style={{ fontSize: '0.75rem', color: '#64748B', fontWeight: 600, textTransform: 'uppercase' }}>
                      Audience &amp; Industry Reach
                    </div>
                    <div style={{ fontSize: '0.92rem', color: '#0F172A', fontWeight: 700 }}>
                      {event.expectedAttendees}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Technical Highlights */}
            <div
              style={{
                background: '#FFFFFF',
                border: '1px solid #E2E8F0',
                borderRadius: 'var(--radius-lg)',
                padding: '2.5rem',
                marginBottom: '2rem',
                boxShadow: '0 4px 15px rgba(0, 0, 0, 0.04)',
              }}
            >
              <span
                style={{
                  color: 'var(--color-logo-blue)',
                  fontWeight: 800,
                  fontSize: '0.8125rem',
                  textTransform: 'uppercase',
                  letterSpacing: '0.08em',
                  display: 'block',
                  marginBottom: '0.4rem',
                }}
              >
                Key Demonstrations
              </span>
              <h2
                style={{
                  fontFamily: "'Lexend', sans-serif",
                  fontSize: 'var(--site-h2-size)',
                  fontWeight: 800,
                  color: 'var(--color-logo-blue)',
                  marginBottom: '1.25rem',
                }}
              >
                Live Demonstrations &amp; Technical Briefings
              </h2>

              <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                {event.achievements.map((item, idx) => (
                  <li
                    key={idx}
                    style={{
                      display: 'flex',
                      alignItems: 'flex-start',
                      gap: '0.75rem',
                      background: '#F8FAFC',
                      padding: '0.9rem 1rem',
                      borderRadius: '8px',
                      border: '1px solid #E2E8F0',
                    }}
                  >
                    <svg
                      width="20"
                      height="20"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="#10B981"
                      strokeWidth="2.5"
                      style={{ flexShrink: 0, marginTop: '2px' }}
                    >
                      <polyline points="20 6 9 17 4 12" />
                    </svg>
                    <span style={{ fontSize: '0.92rem', color: '#1E293B', lineHeight: 1.5, fontWeight: 500 }}>
                      {item}
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Booth Perks or Recap Highlights */}
            {(event.boothPerks || event.recapHighlights) && (
              <div
                style={{
                  background: 'linear-gradient(135deg, #F8FAFC 0%, #EFF6FF 100%)',
                  border: '1px solid #BFDBFE',
                  borderRadius: 'var(--radius-lg)',
                  padding: '2rem',
                  boxShadow: '0 4px 15px rgba(0, 0, 0, 0.03)',
                }}
              >
                <h3
                  style={{
                    fontFamily: "'Lexend', sans-serif",
                    fontSize: 'var(--site-h3-size)',
                    fontWeight: 700,
                    color: '#01358B',
                    marginBottom: '1rem',
                  }}
                >
                  {isUpcoming ? 'VIP Delegate & Booth Perks' : 'Event Milestones & Achievements'}
                </h3>
                <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
                  {(event.boothPerks || event.recapHighlights || []).map((perk, pIdx) => (
                    <li key={pIdx} style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', fontSize: '0.88rem', color: '#334155' }}>
                      <span style={{ color: '#01358B', fontWeight: 800 }}>✓</span>
                      <span>{perk}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {/* Right Column: Interactive Registration & Meeting Scheduler Form */}
          <div>
            <div
              id="event-registration"
              style={{
                scrollMarginTop: '120px',
                background: '#FFFFFF',
                border: '2px solid #01358B',
                borderRadius: 'var(--radius-lg)',
                padding: '2.5rem',
                boxShadow: '0 8px 30px rgba(1, 53, 139, 0.1)',
                position: 'sticky',
                top: '120px',
              }}
            >
              <div style={{ marginBottom: '1.5rem', borderBottom: '1px solid #E2E8F0', paddingBottom: '1rem' }}>
                <span
                  style={{
                    color: '#D32628',
                    fontWeight: 800,
                    fontSize: '0.8125rem',
                    textTransform: 'uppercase',
                    letterSpacing: '0.08em',
                    display: 'block',
                    marginBottom: '0.25rem',
                  }}
                >
                  {isUpcoming ? 'Official Delegate Booking' : 'Technical Inquiries'}
                </span>
                <h2
                  style={{
                    fontFamily: "'Lexend', sans-serif",
                    fontSize: 'var(--site-h2-size)',
                    fontWeight: 800,
                    color: '#0F172A',
                    lineHeight: 1.3,
                    margin: 0,
                  }}
                >
                  {isUpcoming
                    ? `Schedule VIP Stall Meeting at ${event.shortName}`
                    : `Inquire About ${event.shortName} Deployment`}
                </h2>
                <p style={{ fontSize: '0.85rem', color: '#64748B', marginTop: '0.4rem', marginBottom: 0 }}>
                  {isUpcoming
                    ? `Pre-register for ${event.booth} at ${event.venueName} to bypass lines and meet senior engineers.`
                    : `Request technical dossiers, CAD drawings, and presentation materials from this summit.`}
                </p>
              </div>

              {submitted ? (
                <div
                  style={{
                    background: '#ECFDF5',
                    border: '1px solid #A7F3D0',
                    borderRadius: '10px',
                    padding: '2rem 1.5rem',
                    textAlign: 'center',
                  }}
                >
                  <div style={{ fontSize: '2.5rem', marginBottom: '0.5rem' }}>✅</div>
                  <h3 style={{ fontFamily: "'Lexend', sans-serif", fontSize: 'var(--site-h3-size)', fontWeight: 800, color: '#065F46', marginBottom: '0.5rem' }}>
                    Registration Successfully Logged!
                  </h3>
                  <p style={{ fontSize: '0.9rem', color: '#047857', lineHeight: 1.6, marginBottom: '1.5rem' }}>
                    Thank you, <strong>{fullName}</strong>. Your meeting request for <strong>{event.shortName}</strong> has been transferred directly to the engineering team. Our conference coordinator will reach out shortly with pass confirmation.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSubmitted(false);
                      setFullName('');
                      setEmail('');
                      setPhone('');
                      setCompany('');
                      setMessage('');
                    }}
                    style={{
                      background: '#047857',
                      color: '#FFFFFF',
                      border: 'none',
                      padding: '0.65rem 1.25rem',
                      borderRadius: '6px',
                      fontWeight: 700,
                      cursor: 'pointer',
                      fontSize: '0.85rem',
                    }}
                  >
                    Submit Another Request
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                  {submitError && (
                    <div
                      style={{
                        background: '#FEF2F2',
                        border: '1px solid #F87171',
                        borderRadius: '6px',
                        padding: '0.75rem',
                        color: '#991B1B',
                        fontSize: '0.85rem',
                      }}
                    >
                      {submitError}
                    </div>
                  )}

                  <div>
                    <label style={{ display: 'block', fontSize: '0.8125rem', fontWeight: 700, color: '#334155', marginBottom: '0.35rem' }}>
                      Full Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="e.g. Rajesh Kumar"
                      style={{
                        width: '100%',
                        padding: '0.75rem 1rem',
                        borderRadius: '6px',
                        border: '1px solid #CBD5E1',
                        fontSize: '0.9rem',
                        outline: 'none',
                      }}
                    />
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.8125rem', fontWeight: 700, color: '#334155', marginBottom: '0.35rem' }}>
                        Work Email *
                      </label>
                      <input
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="name@company.com"
                        style={{
                          width: '100%',
                          padding: '0.75rem 1rem',
                          borderRadius: '6px',
                          border: '1px solid #CBD5E1',
                          fontSize: '0.9rem',
                          outline: 'none',
                        }}
                      />
                    </div>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.8125rem', fontWeight: 700, color: '#334155', marginBottom: '0.35rem' }}>
                        Mobile Phone *
                      </label>
                      <input
                        type="tel"
                        required
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="+91 98765 43210"
                        style={{
                          width: '100%',
                          padding: '0.75rem 1rem',
                          borderRadius: '6px',
                          border: '1px solid #CBD5E1',
                          fontSize: '0.9rem',
                          outline: 'none',
                        }}
                      />
                    </div>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.8125rem', fontWeight: 700, color: '#334155', marginBottom: '0.35rem' }}>
                        Company / Organization
                      </label>
                      <input
                        type="text"
                        value={company}
                        onChange={(e) => setCompany(e.target.value)}
                        placeholder="e.g. L&T / GMR / CPWD"
                        style={{
                          width: '100%',
                          padding: '0.75rem 1rem',
                          borderRadius: '6px',
                          border: '1px solid #CBD5E1',
                          fontSize: '0.9rem',
                          outline: 'none',
                        }}
                      />
                    </div>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.8125rem', fontWeight: 700, color: '#334155', marginBottom: '0.35rem' }}>
                        Designation / Role
                      </label>
                      <input
                        type="text"
                        value={jobTitle}
                        onChange={(e) => setJobTitle(e.target.value)}
                        placeholder="e.g. Chief Security Officer"
                        style={{
                          width: '100%',
                          padding: '0.75rem 1rem',
                          borderRadius: '6px',
                          border: '1px solid #CBD5E1',
                          fontSize: '0.9rem',
                          outline: 'none',
                        }}
                      />
                    </div>
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '0.8125rem', fontWeight: 700, color: '#334155', marginBottom: '0.35rem' }}>
                      Primary Area of Technical Interest
                    </label>
                    <select
                      value={interest}
                      onChange={(e) => setInterest(e.target.value)}
                      style={{
                        width: '100%',
                        padding: '0.75rem 1rem',
                        borderRadius: '6px',
                        border: '1px solid #CBD5E1',
                        fontSize: '0.9rem',
                        outline: 'none',
                        background: '#FFFFFF',
                      }}
                    >
                      <option value="Crash Bollards & Hostile Vehicle Mitigation">
                        Crash Bollards &amp; Hostile Vehicle Mitigation (HVM)
                      </option>
                      <option value="Automatic Boom Barriers (BLDC & Hydraulic)">
                        Automatic Boom Barriers (BLDC &amp; Hydraulic)
                      </option>
                      <option value="Smart Parking Management & FASTag Tolling">
                        Smart Parking Management &amp; FASTag Tolling
                      </option>
                      <option value="Pedestrian Optical Speed Gates & Flap Turnstiles">
                        Pedestrian Optical Speed Gates &amp; Flap Turnstiles
                      </option>
                      <option value="Road Blockers & Tyre Killers">
                        Road Blockers &amp; Tyre Killers
                      </option>
                      <option value="Turnkey EPC & Civil Foundation Consultation">
                        Turnkey EPC &amp; Civil Foundation Consultation
                      </option>
                    </select>
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '0.8125rem', fontWeight: 700, color: '#334155', marginBottom: '0.35rem' }}>
                      Specific Project Requirements / Notes
                    </label>
                    <textarea
                      rows={3}
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      placeholder="Mention facility type, number of entry lanes, expected date of visit, or specific tender inquiries..."
                      style={{
                        width: '100%',
                        padding: '0.75rem 1rem',
                        borderRadius: '6px',
                        border: '1px solid #CBD5E1',
                        fontSize: '0.9rem',
                        outline: 'none',
                        resize: 'vertical',
                      }}
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    style={{
                      background: '#D32628',
                      color: '#FFFFFF',
                      border: 'none',
                      borderRadius: '8px',
                      padding: '0.95rem 1.5rem',
                      fontWeight: 800,
                      fontSize: '0.95rem',
                      cursor: submitting ? 'wait' : 'pointer',
                      boxShadow: '0 4px 15px rgba(211, 38, 40, 0.35)',
                      transition: 'background 0.2s ease',
                      marginTop: '0.5rem',
                    }}
                  >
                    {submitting ? 'Transmitting Registration...' : isUpcoming ? 'Confirm VIP Booth Visit' : 'Submit Technical Inquiry'}
                  </button>
                  <p style={{ fontSize: '0.75rem', color: '#94A3B8', textAlign: 'center', margin: 0 }}>
                    🔒 Direct transmission to Neptune Senior Engineering Secretariat &bull; Real-time CRM logging
                  </p>
                </form>
              )}
            </div>
          </div>
        </div>

        {/* 3. Products & Solutions Exhibited */}
        <section style={{ marginBottom: '4rem' }}>
          <div style={{ borderBottom: '2px solid #E2E8F0', paddingBottom: '0.75rem', marginBottom: '2rem' }}>
            <span style={{ color: 'var(--color-logo-red)', fontWeight: 800, fontSize: '0.8125rem', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
              Equipment Showcase
            </span>
            <h2 style={{ fontFamily: "'Lexend', sans-serif", fontSize: 'var(--site-h2-size)', fontWeight: 800, color: 'var(--color-logo-blue)', margin: 0 }}>
              Hardware &amp; Systems Exhibited at {event.shortName}
            </h2>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '1.5rem' }}>
            {event.productsShowcase.map((prod, pIdx) => (
              <div
                key={pIdx}
                style={{
                  background: '#FFFFFF',
                  border: '1px solid #E2E8F0',
                  borderRadius: '12px',
                  overflow: 'hidden',
                  display: 'flex',
                  flexDirection: 'column',
                  boxShadow: '0 4px 15px rgba(0, 0, 0, 0.05)',
                  transition: 'transform 0.2s ease, box-shadow 0.2s ease',
                }}
              >
                <div style={{ position: 'relative', height: '170px', background: '#F8FAFC' }}>
                  <Image
                    src={prod.image}
                    alt={prod.name}
                    fill
                    sizes="(max-width: 768px) 100vw, 300px"
                    style={{ objectFit: 'contain', padding: '1rem' }}
                  />
                </div>
                <div style={{ padding: '1.25rem', display: 'flex', flexDirection: 'column', flexGrow: 1, justifyContent: 'space-between' }}>
                  <div>
                    <span style={{ fontSize: '0.72rem', color: '#01358B', fontWeight: 700, textTransform: 'uppercase', display: 'block', marginBottom: '0.25rem' }}>
                      {prod.categoryName}
                    </span>
                    <h3 style={{ fontFamily: "'Lexend', sans-serif", fontSize: 'var(--site-h3-size)', fontWeight: 700, color: '#0F172A', marginBottom: '0.5rem' }}>
                      {prod.name}
                    </h3>
                    <p style={{ fontSize: '0.85rem', color: '#64748B', lineHeight: 1.5, margin: 0 }}>
                      {prod.description}
                    </p>
                  </div>

                  <Link
                    href={`/products/${prod.categorySlug}`}
                    style={{
                      marginTop: '1rem',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.4rem',
                      color: 'var(--color-logo-blue)',
                      fontWeight: 700,
                      fontSize: '0.8125rem',
                      textDecoration: 'none',
                    }}
                  >
                    <span>View Technical Range</span>
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                      <polyline points="9 18 15 12 9 6" />
                    </svg>
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* 4. Cross-Navigation: Other Events */}
        <section
          style={{
            background: '#F8FAFC',
            border: '1px solid #E2E8F0',
            borderRadius: 'var(--radius-lg)',
            padding: '2.5rem',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
            <div>
              <span style={{ color: 'var(--color-logo-blue)', fontWeight: 800, fontSize: '0.8125rem', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
                Timeline Portfolio
              </span>
              <h2 style={{ fontFamily: "'Lexend', sans-serif", fontSize: 'var(--site-h2-size)', fontWeight: 800, color: '#0F172A', margin: 0 }}>
                Explore Other Trade Events &amp; Summits
              </h2>
            </div>
            <Link
              href="/events"
              style={{
                color: 'var(--color-logo-blue)',
                fontWeight: 700,
                fontSize: '0.875rem',
                textDecoration: 'none',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.4rem',
              }}
            >
              <span>Back to Full Events Timeline</span>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <line x1="5" y1="12" x2="19" y2="12" />
                <polyline points="12 5 19 12 12 19" />
              </svg>
            </Link>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '1.25rem' }}>
            {otherEvents.map((oe) => (
              <Link
                key={oe.slug}
                href={`/events/${oe.slug}`}
                style={{
                  background: '#FFFFFF',
                  border: '1px solid #CBD5E1',
                  borderRadius: '10px',
                  padding: '1.25rem',
                  textDecoration: 'none',
                  color: 'inherit',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  boxShadow: '0 2px 8px rgba(0, 0, 0, 0.04)',
                }}
              >
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                    <span
                      style={{
                        fontSize: '0.7rem',
                        fontWeight: 700,
                        textTransform: 'uppercase',
                        padding: '0.15rem 0.5rem',
                        borderRadius: '4px',
                        background: oe.type === 'upcoming' ? 'rgba(1, 53, 139, 0.1)' : 'rgba(16, 185, 129, 0.1)',
                        color: oe.type === 'upcoming' ? 'var(--color-logo-blue)' : '#059669',
                      }}
                    >
                      {oe.type === 'upcoming' ? 'Upcoming' : 'Past Event'}
                    </span>
                    <span style={{ fontSize: '0.8rem', color: '#64748B', fontWeight: 600 }}>{oe.year}</span>
                  </div>
                  <h4 style={{ fontFamily: "'Lexend', sans-serif", fontSize: 'var(--site-h4-size)', fontWeight: 700, color: 'var(--color-logo-blue)', marginBottom: '0.35rem' }}>
                    {oe.shortName}
                  </h4>
                  <p style={{ fontSize: '0.8rem', color: '#64748B', lineHeight: 1.45, margin: 0 }}>
                    {oe.location}
                  </p>
                </div>

                <div style={{ marginTop: '1rem', fontSize: '0.8125rem', fontWeight: 700, color: 'var(--color-logo-blue)', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                  <span>View Dedicated Page</span>
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                    <polyline points="9 18 15 12 9 6" />
                  </svg>
                </div>
              </Link>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
