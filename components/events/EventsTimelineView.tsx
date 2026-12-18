'use client';

import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useModal } from '@/context/ModalContext';
import { ALL_EVENTS, EventDetail, isEventOver } from '@/data/eventsData';

function getEventMonthShort(evt: EventDetail): string {
  const d = new Date(evt.isoDate || evt.date);
  if (!isNaN(d.getTime())) {
    return d.toLocaleString('en-US', { month: 'short', timeZone: 'UTC' }).toUpperCase();
  }
  const match = evt.date.match(/[A-Za-z]{3}/);
  return match ? match[0].toUpperCase() : '';
}

export default function EventsTimelineView({ events }: { events?: EventDetail[] }) {
  const { openQuote } = useModal();

  // Always sort strictly by date descending (greater / newest to smaller / oldest)
  const sortedEvents = [...(events && events.length > 0 ? events : ALL_EVENTS)].sort((a, b) => {
    const timeA = new Date(a.isoDate || a.date).getTime();
    const timeB = new Date(b.isoDate || b.date).getTime();
    if (!isNaN(timeA) && !isNaN(timeB) && timeA !== timeB) {
      return timeB - timeA;
    }
    return Number(b.year) - Number(a.year);
  });

  return (
    <div className="events-timeline-page" style={{ paddingTop: '140px', paddingBottom: '90px' }}>
      <div className="layout-container">
        {/* Breadcrumb Navigation */}
        <nav className="breadcrumb-nav" aria-label="Breadcrumb" style={{ marginBottom: '1.5rem' }}>
          <Link href="/">Home</Link>
          <span className="breadcrumb-separator">/</span>
          <span className="breadcrumb-current">Resources &amp; Trade Events</span>
        </nav>

        {/* Hero Section */}
        <section
          className="category-hero-banner"
          style={{
            background: 'linear-gradient(135deg, #062179 0%, #2d50a1 60%, #385aa4 100%)',
            color: '#FFFFFF',
            borderRadius: 'var(--radius-lg)',
            padding: '3rem 2.5rem',
            marginBottom: '2.5rem',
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
              width: '420px',
              height: '420px',
              background: 'radial-gradient(circle, rgba(86, 172, 221, 0.22) 0%, transparent 70%)',
              pointerEvents: 'none',
            }}
          />

          <div style={{ position: 'relative', zIndex: 1, maxWidth: '820px' }}>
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
              <span>Trade Summits &bull; National Security Deployments</span>
            </div>

            <h1
              className="force-white-heading"
              style={{
                fontFamily: "'IBM Plex Sans', sans-serif",
                fontSize: 'var(--site-h1-size)',
                fontWeight: 800,
                lineHeight: 1.2,
                marginBottom: '1rem',
                color: '#FFFFFF',
                WebkitTextFillColor: '#FFFFFF',
              }}
            >
              Event and Expos
            </h1>

            <p
              style={{
                fontSize: '1.0625rem',
                lineHeight: 1.6,
                color: '#FFFFFF',
                marginBottom: '2rem',
                maxWidth: '740px',
              }}
            >
              Follow Neptune Automatic on the global and national stage. From high-threat defense and homeland security expos at IFSEC and ELECRAMA to critical infrastructure demonstrations at FSIE, explore our milestones.
            </p>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem', alignItems: 'center' }}>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => openQuote('Expo Stall Meeting Request: IFSEC 2026 & ELECRAMA 2027')}
                style={{ padding: '0.85rem 1.75rem', fontWeight: 700 }}
              >
                <span>Schedule a Meeting at Our Next Expo</span>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <line x1="5" y1="12" x2="19" y2="12" />
                  <polyline points="12 5 19 12 12 19" />
                </svg>
              </button>

              <Link
                href="/clientele"
                className="btn btn-outline"
                style={{
                  background: 'rgba(255, 255, 255, 0.08)',
                  borderColor: 'rgba(255, 255, 255, 0.25)',
                  color: '#FFFFFF',
                  padding: '0.85rem 1.5rem',
                  fontWeight: 600,
                }}
              >
                <span>View Clientele &amp; Reference Projects &rarr;</span>
              </Link>
            </div>
          </div>
        </section>

        {/* Timeline Flow */}
        <div className="timeline-container" style={{ position: 'relative', maxWidth: '1000px', margin: '0 auto' }}>
          {/* Vertical central rail */}
          <div
            style={{
              position: 'absolute',
              top: '20px',
              bottom: '20px',
              left: '32px',
              width: '3px',
              background: 'linear-gradient(to bottom, var(--color-logo-blue) 0%, #56ACDD 60%, #CBD5E1 100%)',
              borderRadius: '2px',
            }}
          />

          <div style={{ display: 'flex', flexDirection: 'column', gap: '3rem' }}>
            {sortedEvents.map((evt) => (
              <div
                key={evt.id}
                style={{
                  position: 'relative',
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: '2rem',
                }}
              >
                {/* Timeline Node Badge */}
                <div
                  style={{
                    position: 'relative',
                    zIndex: 2,
                    width: '66px',
                    height: '66px',
                    borderRadius: '50%',
                    background: isEventOver(evt) ? '#0A1128' : 'var(--color-logo-blue)',
                    border: '4px solid #FFFFFF',
                    boxShadow: '0 4px 14px rgba(0, 0, 0, 0.15)',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: '#FFFFFF',
                    flexShrink: 0,
                  }}
                >
                  <span style={{ fontSize: '0.72rem', fontWeight: 600, textTransform: 'uppercase', opacity: 0.9 }}>
                    {getEventMonthShort(evt)}
                  </span>
                  <span style={{ fontSize: '0.92rem', fontWeight: 800 }}>{evt.year}</span>
                </div>

                {/* Event Card */}
                <div
                  className="event-timeline-card"
                  style={{
                    flex: 1,
                    background: '#FFFFFF',
                    border: '1px solid var(--theme-border)',
                    borderRadius: 'var(--radius-lg)',
                    overflow: 'hidden',
                    boxShadow: '0 6px 20px rgba(10, 17, 40, 0.06)',
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
                    gap: '1.75rem',
                    padding: '1.75rem',
                    transition: 'border-color 0.2s ease, box-shadow 0.2s ease, transform 0.2s ease',
                  }}
                >
                  {/* Card Content Left */}
                  <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                    <div>
                      <h2
                        style={{
                          fontFamily: "'IBM Plex Sans', sans-serif",
                          fontSize: 'var(--site-h2-size)',
                          fontWeight: 800,
                          color: 'var(--theme-text-primary)',
                          lineHeight: 1.3,
                          marginBottom: '0.75rem',
                        }}
                      >
                        <Link href={`/events/${evt.slug}`} style={{ color: 'inherit', textDecoration: 'none' }}>
                          {evt.shortName}
                        </Link>
                      </h2>

                      {/* Date & Location Pill */}
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '12px',
                          fontSize: '0.85rem',
                          color: 'var(--theme-text-secondary)',
                          marginBottom: '1rem',
                          flexWrap: 'wrap',
                        }}
                      >
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', fontWeight: 600 }}>
                          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                            <line x1="16" y1="2" x2="16" y2="6" />
                            <line x1="8" y1="2" x2="8" y2="6" />
                            <line x1="3" y1="10" x2="21" y2="10" />
                          </svg>
                          {evt.date}
                        </span>

                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '5px' }}>
                          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                            <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z" />
                            <circle cx="12" cy="10" r="3" />
                          </svg>
                          {evt.location}
                        </span>

                        {evt.booth && (
                          <span style={{ background: '#EFF6FF', color: 'var(--color-logo-blue)', padding: '0.15rem 0.5rem', borderRadius: '4px', fontWeight: 700, fontSize: '0.78rem' }}>
                            {evt.booth}
                          </span>
                        )}
                      </div>

                      <p style={{ fontSize: '0.9rem', letterSpacing: 'var(--cds-body-02-letter-spacing, 0)', lineHeight: 'var(--cds-body-02-line-height, 1.5)', color: '#000000', marginBottom: '1.5rem' }}>
                        {evt.description}
                      </p>
                    </div>

                    {/* Action Buttons */}
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', alignItems: 'center' }}>
                      <Link
                        href={isEventOver(evt) ? `/events/${evt.slug}#event-gallery` : `/events/${evt.slug}`}
                        className="btn btn-primary btn-sm"
                        style={{ textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}
                      >
                        <span>{isEventOver(evt) ? 'See Event Gallery' : 'Book a Meeting'}</span>
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                          <polyline points="9 18 15 12 9 6" />
                        </svg>
                      </Link>
                    </div>
                  </div>

                  {/* Card Visual Right */}
                  <div
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'center',
                      alignItems: 'center',
                      width: '100%',
                    }}
                  >
                    <div
                      style={{
                        position: 'relative',
                        width: '100%',
                        aspectRatio: '1 / 1',
                        borderRadius: 'var(--radius-md)',
                        overflow: 'hidden',
                        background: evt.image.endsWith('-featured.png') ? '#F8FAFC' : '#0A1128',
                        padding: evt.image.endsWith('-featured.png') ? '1rem' : 0,
                        boxShadow: '0 4px 14px rgba(0, 0, 0, 0.08)',
                      }}
                    >
                      <Image
                        src={evt.image}
                        alt={evt.title}
                        width={1080}
                        height={1080}
                        sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 450px"
                        style={{
                          width: '100%',
                          height: '100%',
                          objectFit: evt.image.endsWith('-featured.png') ? 'contain' : 'cover',
                          aspectRatio: '1 / 1',
                        }}
                      />
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Bottom Consultation CTA */}
        <section
          style={{
            marginTop: '4rem',
            background: '#F8FAFC',
            border: '1px solid var(--theme-border)',
            borderRadius: 'var(--radius-lg)',
            padding: '2.5rem',
            textAlign: 'center',
          }}
        >
          <h2 style={{ fontFamily: "'IBM Plex Sans', sans-serif", fontSize: 'var(--site-h2-size)', fontWeight: 800, color: 'var(--theme-text-primary)', marginBottom: '0.75rem' }}>
            Planning an Infrastructure Summit or High-Security Project?
          </h2>
          <p style={{ color: '#000000', maxWidth: '650px', margin: '0 auto 1.5rem auto', letterSpacing: 'var(--cds-body-02-letter-spacing, 0)', lineHeight: 'var(--cds-body-02-line-height, 1.5)' }}>
            Partner with our senior engineering team for technical keynote sessions, live crash-barrier demonstrations, and ready-to-deploy CAD specifications tailored for EPC consultants, architects, and infrastructure developers.
          </p>
          <div style={{ display: 'flex', justifyContent: 'center', gap: '1rem', flexWrap: 'wrap' }}>
            <Link href="/contact" className="btn btn-primary">
              <span>Contact Us</span>
            </Link>
            <a href="tel:+918010807000" className="btn btn-outline">
              <span>Call Direct: +91 8010 807 000</span>
            </a>
          </div>
        </section>
      </div>
    </div>
  );
}
