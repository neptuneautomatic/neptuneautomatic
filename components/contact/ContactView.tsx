'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useSiteConfig } from '@/context/SiteConfigContext';

export default function ContactView() {
  const router = useRouter();
  const siteConfig = useSiteConfig();
  const phoneHref = `tel:${siteConfig.contactPhone.replace(/[^+\d]/g, '') || '+918010807000'}`;
  const salesHref = `tel:${siteConfig.salesPhone.replace(/[^+\d]/g, '') || '+919555500300'}`;
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    company: '',
    city: '',
    interest: 'Automatic Boom Barrier',
    message: '',
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch('/api/forms/submit/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          formCode: 'contact-general',
          sourcePage: '/contact',
          data: {
            ...formData,
            sourcePage: '/contact',
          },
        }),
      });
      if (res.ok) {
        const d = await res.json().catch(() => ({}));
        if (typeof window !== 'undefined' && typeof (window as any).naplTrack === 'function') {
          (window as any).naplTrack('form_submit', {
            formSlug: 'contact-general',
            submissionId: d.submissionId || undefined,
            interest: formData.interest,
            featureKey: 'contact_form_landing',
          });
        }
        const params = new URLSearchParams();
        if (d.submissionId) params.set('ref', d.submissionId);
        if (formData.interest) params.set('product', formData.interest);
        router.push(`/thank-you/contact?${params.toString()}`);
        return;
      } else {
        const d = await res.json().catch(() => ({}));
        alert(d.error || 'Submission failed. Please check your details and try again.');
      }
    } catch (err) {
      console.error('Failed to submit inquiry to backend', err);
      setSubmitted(true);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="contact-page" style={{ paddingTop: '140px', paddingBottom: '90px' }}>
      <div className="layout-container">
        {/* Breadcrumb Navigation */}
        <nav className="breadcrumb-nav" aria-label="Breadcrumb" style={{ marginBottom: '1.5rem' }}>
          <Link href="/">Home</Link>
          <span className="breadcrumb-separator">/</span>
          <span className="breadcrumb-current">Contact Us</span>
        </nav>

        {/* Hero Section */}
        <section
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
              <span>24/7 Technical SLA Hotline &bull; Neptune Engineering Support</span>
            </div>

            <h1
              className="force-white-heading contact-hero-heading"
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
              Contact Neptune Automatic
            </h1>

            <p
              style={{
                fontSize: '1.125rem',
                lineHeight: 1.6,
                color: '#FFFFFF',
                marginBottom: '2rem',
                maxWidth: '780px',
              }}
            >
              Speak directly with our access automation engineers, request on-site feasibility surveys, or connect with our specialized project sizing team.
            </p>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem', alignItems: 'center' }}>
              <a href={phoneHref} className="btn btn-primary" style={{ padding: '0.85rem 1.75rem', fontWeight: 700 }}>
                <span>{siteConfig.contactPhone}</span>
              </a>
              <a href={salesHref} className="btn btn-primary" style={{ padding: '0.85rem 1.75rem', fontWeight: 700, background: '#D32628', borderColor: '#D32628' }}>
                <span>{siteConfig.salesPhone}</span>
              </a>
              <a href={`mailto:${siteConfig.contactEmail}`} className="btn btn-outline" style={{ color: '#FFFFFF', borderColor: 'rgba(255,255,255,0.3)', padding: '0.85rem 1.5rem', fontWeight: 600 }}>
                <span>Email: {siteConfig.contactEmail}</span>
              </a>
            </div>
          </div>
        </section>

        {/* 2-Column: Inquiry Form + Fast Contact Info */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 310px), 1fr))', gap: '2.5rem', marginBottom: '4rem' }}>
          {/* Inquiry Form */}
          <div
            style={{
              background: '#FFFFFF',
              border: '1px solid var(--theme-border)',
              borderRadius: 'var(--radius-lg)',
              padding: 'clamp(1.25rem, 4vw, 2.5rem)',
              boxShadow: '0 8px 24px rgba(10, 17, 40, 0.06)',
            }}
          >
            <span style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--color-logo-blue)', textTransform: 'uppercase', letterSpacing: '0.06em', display: 'block', marginBottom: '0.25rem' }}>
              Direct Inquiry
            </span>
            <h2 style={{ fontFamily: "'IBM Plex Sans', sans-serif", fontSize: 'var(--site-h2-size)', fontWeight: 800, color: 'var(--theme-text-primary)', marginBottom: '0.75rem' }}>
              Enquiry Form
            </h2>
            <p style={{ color: '#000000', fontSize: '0.88rem', marginBottom: '1.5rem' }}>
              Our Senior Sizing Engineers reply within 2 business hours with formal CAD specs, datasheets, and project pricing.
            </p>

            {submitted ? (
              <div style={{ background: '#ECFDF5', border: '1px solid #A7F3D0', borderRadius: 'var(--radius-md)', padding: '2rem', textAlign: 'center' }}>
                <div style={{ width: '56px', height: '56px', borderRadius: '50%', background: '#D1FAE5', color: '#10B981', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', marginBottom: '1rem' }}>
                  <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                </div>
                <h3 style={{ fontSize: 'var(--site-h3-size)', fontWeight: 800, color: '#065F46', marginBottom: '0.5rem' }}>
                  Inquiry Dispatched!
                </h3>
                <p style={{ fontSize: '0.9rem', color: '#047857', letterSpacing: 'var(--cds-body-02-letter-spacing, 0)', lineHeight: 'var(--cds-body-02-line-height, 1.5)', marginBottom: '1.25rem' }}>
                  Thank you <strong>{formData.name}</strong> ({formData.company}). Your request regarding <strong>{formData.interest}</strong> has been assigned to our Regional Project Lead.
                </p>
                <button type="button" className="btn btn-primary" onClick={() => setSubmitted(false)}>
                  Send Another Inquiry
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} data-form="contact-general" id="contactGeneralForm">
                <div className="responsive-grid-2" style={{ gap: '1rem', marginBottom: '1rem' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: 'var(--theme-text-primary)', marginBottom: '4px' }}>
                      Your Name *
                    </label>
                    <input
                      type="text"
                      name="name"
                      required
                      placeholder=""
                      style={{ width: '100%', padding: '0.75rem', borderRadius: 'var(--radius-sm)', border: '1px solid var(--theme-border)', outline: 'none' }}
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: 'var(--theme-text-primary)', marginBottom: '4px' }}>
                      Company / Organization *
                    </label>
                    <input
                      type="text"
                      name="company"
                      required
                      placeholder=""
                      style={{ width: '100%', padding: '0.75rem', borderRadius: 'var(--radius-sm)', border: '1px solid var(--theme-border)', outline: 'none' }}
                      value={formData.company}
                      onChange={(e) => setFormData({ ...formData, company: e.target.value })}
                    />
                  </div>
                </div>

                <div className="responsive-grid-2" style={{ gap: '1rem', marginBottom: '1rem' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: 'var(--theme-text-primary)', marginBottom: '4px' }}>
                      Work Email *
                    </label>
                    <input
                      type="email"
                      name="email"
                      required
                      placeholder=""
                      style={{ width: '100%', padding: '0.75rem', borderRadius: 'var(--radius-sm)', border: '1px solid var(--theme-border)', outline: 'none' }}
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: 'var(--theme-text-primary)', marginBottom: '4px' }}>
                      Phone / Mobile *
                    </label>
                    <input
                      type="tel"
                      name="phone"
                      required
                      placeholder=""
                      style={{ width: '100%', padding: '0.75rem', borderRadius: 'var(--radius-sm)', border: '1px solid var(--theme-border)', outline: 'none' }}
                      value={formData.phone}
                      onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    />
                  </div>
                </div>

                <div className="responsive-grid-2" style={{ gap: '1rem', marginBottom: '1rem' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: 'var(--theme-text-primary)', marginBottom: '4px' }}>
                      Project City &amp; State
                    </label>
                    <input
                      type="text"
                      name="city"
                      placeholder=""
                      style={{ width: '100%', padding: '0.75rem', borderRadius: 'var(--radius-sm)', border: '1px solid var(--theme-border)', outline: 'none' }}
                      value={formData.city}
                      onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                    />
                  </div>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: 'var(--theme-text-primary)', marginBottom: '4px' }}>
                      Product Category Interest
                    </label>
                    <select
                      name="interest"
                      style={{ width: '100%', padding: '0.75rem', borderRadius: 'var(--radius-sm)', border: '1px solid var(--theme-border)', outline: 'none', background: '#FFFFFF' }}
                      value={formData.interest}
                      onChange={(e) => setFormData({ ...formData, interest: e.target.value })}
                    >
                      <option value="Automatic Boom Barrier">Automatic Boom Barrier</option>
                      <option value="Gate Automation SWING / SLIDING">Gate Automation SWING / SLIDING</option>
                      <option value="Door Automation SWING / SLIDING">Door Automation SWING / SLIDING</option>
                      <option value="Garage Door Automation">Garage Door Automation</option>
                      <option value="Speed Gate / Flap Barrier">Speed Gate / Flap Barrier</option>
                      <option value="Turnstile / Full Height Turnstile">Turnstile / Full Height Turnstile</option>
                      <option value="EV Charging Station">EV Charging Station</option>
                      <option value="Neptune India Products">Neptune India Products</option>
                      <option value="Automatic Bollards">Automatic Bollards</option>
                      <option value="Road Blockers">Road Blockers</option>
                      <option value="Crash Rated Boom Barrier / Strong Arm Barrier">Crash Rated Boom Barrier / Strong Arm Barrier</option>
                      <option value="Tyre Killer / Axle Breaker">Tyre Killer / Axle Breaker</option>
                      <option value="RFID Solution">RFID Solution</option>
                      <option value="Parking Management Solution">Parking Management Solution</option>
                      <option value="FASTag Based Solution">FASTag Based Solution</option>
                      <option value="Neptune Systems Products">Neptune Systems Products</option>
                    </select>
                  </div>
                </div>

                <div style={{ marginBottom: '1.25rem' }}>
                  <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: 'var(--theme-text-primary)', marginBottom: '4px' }}>
                    Project Specifications / Sizing Requirements
                  </label>
                  <textarea
                    rows={4}
                    name="message"
                    placeholder=""
                    style={{ width: '100%', padding: '0.75rem', borderRadius: 'var(--radius-sm)', border: '1px solid var(--theme-border)', outline: 'none' }}
                    value={formData.message}
                    onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="btn btn-primary"
                  style={{ width: '100%', padding: '0.9rem', fontSize: '1rem', fontWeight: 700 }}
                >
                  <span>{submitting ? 'Sending...' : 'Send'}</span>
                </button>
              </form>
            )}
          </div>

          {/* Quick Contact & Working Hours Card */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            {/* Operating Hours & Factory Location */}
            <div
              style={{
                background: '#FFFFFF',
                border: '1px solid var(--theme-border)',
                borderRadius: 'var(--radius-lg)',
                padding: '2rem',
                boxShadow: '0 4px 14px rgba(10, 17, 40, 0.04)',
              }}
            >
              <h4 style={{ fontFamily: "'IBM Plex Sans', sans-serif", fontSize: 'var(--site-h4-size)', fontWeight: 700, color: 'var(--theme-text-primary)', marginBottom: '0.75rem' }}>
                Operational Hours
              </h4>
              <ul style={{ listStyle: 'none', padding: 0, margin: '0 0 1.25rem 0', fontSize: '0.88rem', color: 'var(--theme-text-secondary)', lineHeight: 1.6 }}>
                <li>{siteConfig.contactHours}</li>
              </ul>

              <h4 style={{ fontFamily: "'IBM Plex Sans', sans-serif", fontSize: 'var(--site-h4-size)', fontWeight: 700, color: 'var(--theme-text-primary)', marginBottom: '0.4rem' }}>
                Head Quarter and Manufacturing
              </h4>
              <p style={{ fontSize: '0.88rem', color: '#000000', letterSpacing: 'var(--cds-body-02-letter-spacing, 0)', lineHeight: 'var(--cds-body-02-line-height, 1.5)', margin: '0 0 1rem 0' }}>
                Sector 156, Noida, Uttar Pradesh 201304
              </p>

              <h4 style={{ fontFamily: "'IBM Plex Sans', sans-serif", fontSize: 'var(--site-h4-size)', fontWeight: 700, color: 'var(--theme-text-primary)', marginBottom: '0.4rem' }}>
                Operational Office
              </h4>
              <p style={{ fontSize: '0.88rem', color: '#000000', letterSpacing: 'var(--cds-body-02-letter-spacing, 0)', lineHeight: 'var(--cds-body-02-line-height, 1.5)', margin: 0 }}>
                A-11, A Block, Sector 59, Noida, Uttar Pradesh 201309
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
