'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { EventDetail } from '@/data/eventsData';

interface EventRegistrationFormProps {
  event: EventDetail;
}

export default function EventRegistrationForm({ event }: EventRegistrationFormProps) {
  const router = useRouter();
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

      if (typeof window !== 'undefined' && typeof (window as any).naplTrack === 'function') {
        (window as any).naplTrack('form_submit', {
          formSlug: 'event-registration',
          submissionId: data.submissionId || undefined,
          eventSlug: event.slug,
        });
      }

      const params = new URLSearchParams();
      if (data.submissionId) params.set('ref', data.submissionId);
      params.set('event', event.shortName);
      router.push(`/thank-you/event-registration?${params.toString()}`);
    } catch (err: any) {
      setSubmitError(err.message || 'Network error occurred. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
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
        <h2
          style={{
            fontFamily: "'IBM Plex Sans', sans-serif",
            fontSize: 'var(--site-h2-size)',
            fontWeight: 800,
            color: '#0F172A',
            lineHeight: 1.3,
            margin: 0,
          }}
        >
          Event Registration
        </h2>
        <p style={{ fontSize: '0.85rem', color: '#000000', marginTop: '0.4rem', marginBottom: 0 }}>
          Register now to join us at our upcoming event. Fill in the details below, and our team will get in touch with you.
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
          <h3 style={{ fontFamily: "'IBM Plex Sans', sans-serif", fontSize: 'var(--site-h3-size)', fontWeight: 800, color: '#065F46', marginBottom: '0.5rem' }}>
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
              setJobTitle('');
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
        <form onSubmit={handleSubmit} data-form="event-registration" id="eventRegistrationForm" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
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
              placeholder=""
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

          <div className="responsive-grid-2" style={{ gap: '0.75rem' }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.8125rem', fontWeight: 700, color: '#334155', marginBottom: '0.35rem' }}>
                Work Email *
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder=""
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
                placeholder=""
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

          <div className="responsive-grid-2" style={{ gap: '0.75rem' }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.8125rem', fontWeight: 700, color: '#334155', marginBottom: '0.35rem' }}>
                Company / Organization
              </label>
              <input
                type="text"
                value={company}
                onChange={(e) => setCompany(e.target.value)}
                placeholder=""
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
                placeholder=""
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
              placeholder=""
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
            {submitting ? 'Booking Meeting...' : 'Book a Meeting'}
          </button>
        </form>
      )}
    </div>
  );
}
