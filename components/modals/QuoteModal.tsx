'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useModal } from '@/context/ModalContext';

const PRESET_SOLUTIONS = [
  'Automatic Boom Barriers',
  'High Security Automatic Bollards',
  'Intelligent Parking Management (PMS)',
  'Smart Parking Guidance (PGS)',
  'ANPR & FASTag Solutions',
  'Sliding & Swing Gate Automation',
  'Road Blockers & Tyre Killers',
  'Pedestrian Turnstiles & Speed Gates',
  'Complete Enterprise Automation Portfolio',
];

export default function QuoteModal() {
  const router = useRouter();
  const { isQuoteOpen, quoteProduct, closeQuote } = useModal();
  const [product, setProduct] = useState(quoteProduct || '');
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [referenceId, setReferenceId] = useState('');
  const [name, setName] = useState('');
  const [company, setCompany] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (isQuoteOpen) {
      setProduct(quoteProduct || '');
      setSubmitted(false);
      setErrorMessage('');
      setReferenceId('');
    }
  }, [isQuoteOpen, quoteProduct]);

  useEffect(() => {
    if (isQuoteOpen && typeof window !== 'undefined' && window.naplTrack) {
      window.naplTrack('form_view', {
        formSlug: 'quote-modal',
        product: quoteProduct || 'General Enquiry',
        featureKey: 'quote_modal',
      });
    }
  }, [isQuoteOpen, quoteProduct]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isQuoteOpen) {
        closeQuote();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isQuoteOpen, closeQuote]);

  if (!isQuoteOpen) return null;

  const isCustomProduct = Boolean(product && !PRESET_SOLUTIONS.includes(product));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');
    setSubmitting(true);
    try {
      const res = await fetch('/api/forms/submit/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          formSlug: 'product-enquiry',
          formCode: 'product-enquiry',
          sourcePage: typeof window !== 'undefined' ? window.location.pathname : '/',
          data: {
            name,
            company,
            email,
            phone,
            product,
            message,
            items: product ? [{ name: product, quantity: 1 }] : [],
            subject: `Product Enquiry: ${product || 'General Solutions'}`,
          },
        }),
      });

      const result = await res.json().catch(() => ({}));
      if (!res.ok || !result.success) {
        throw new Error(result.error || 'Unable to submit enquiry. Please check your details and try again.');
      }

      if (typeof window !== 'undefined' && window.naplTrack) {
        window.naplTrack('form_submit', {
          formSlug: 'quote-modal',
          product,
          featureKey: 'quote_modal',
        });
      }

      setReferenceId(result.submissionId || '');
      const params = new URLSearchParams();
      if (result.submissionId) params.set('ref', result.submissionId);
      if (product) params.set('product', product);
      setName('');
      setCompany('');
      setEmail('');
      setPhone('');
      setMessage('');
      closeQuote();
      router.push(`/thank-you/quote?${params.toString()}`);
    } catch (err: any) {
      console.error('Failed to submit enquiry request', err);
      setErrorMessage(err?.message || 'Failed to submit enquiry. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="modal-backdrop is-open"
      id="quoteModal"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modalTitle"
      onClick={(e) => {
        if (e.target === e.currentTarget) closeQuote();
      }}
    >
      <div className="modal-dialog">
        <button
          className="modal-close-btn"
          aria-label="Close modal"
          type="button"
          onClick={closeQuote}
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <line x1="18" y1="6" x2="6" y2="18"></line>
            <line x1="6" y1="6" x2="18" y2="18"></line>
          </svg>
        </button>

        <div className="modal-header">
          <span className="mono-tag" style={{ color: 'var(--color-accent)' }}>
            Neptune Engineering Enquiry
          </span>
          <h3 id="modalTitle">Enquire Now &mdash; Technical Proposal &amp; Quote</h3>
          <p>
            Tell us about your premise access or parking requirements, and our engineers will provide an itemized system specification and quote.
          </p>
        </div>

        {submitted ? (
          <div style={{ padding: '2rem 1rem', textAlign: 'center' }}>
            <div style={{ color: '#10B981', fontSize: '1.25rem', fontWeight: 700, marginBottom: '0.5rem' }}>
              &#10003; Enquiry Submitted Successfully
            </div>
            {referenceId && (
              <div style={{
                display: 'inline-block',
                margin: '0.5rem 0 0.75rem',
                padding: '0.35rem 0.85rem',
                borderRadius: '6px',
                background: '#EFF6FF',
                border: '1px solid #BFDBFE',
                color: '#01358B',
                fontWeight: 700,
                fontSize: '0.85rem',
                fontFamily: 'monospace',
              }}>
                Reference ID: {referenceId}
              </div>
            )}
            <p style={{ color: '#64748B', marginBottom: '1.25rem' }}>
              Our senior engineering consultant will review your site requirements and contact you shortly. A confirmation has been sent to your email.
            </p>
            <button
              type="button"
              className="btn btn-primary"
              onClick={closeQuote}
              style={{ minWidth: '140px', justifyContent: 'center' }}
            >
              <span>Close</span>
            </button>
          </div>
        ) : (
          <form className="modal-form" id="quoteForm" onSubmit={handleSubmit}>
            {errorMessage && (
              <div
                className="form-group-full"
                role="alert"
                style={{
                  background: '#FEF2F2',
                  border: '1px solid #FECACA',
                  color: '#B91C1C',
                  borderRadius: '8px',
                  padding: '0.75rem 1rem',
                  fontSize: '0.875rem',
                  fontWeight: 600,
                }}
              >
                {errorMessage}
              </div>
            )}

            <div className="form-group">
              <label className="form-label" htmlFor="quoteName">Full Name *</label>
              <input
                type="text"
                id="quoteName"
                className="form-input"
                placeholder=""
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="quoteCompany">Organization / Facility *</label>
              <input
                type="text"
                id="quoteCompany"
                className="form-input"
                placeholder=""
                required
                value={company}
                onChange={(e) => setCompany(e.target.value)}
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="quoteEmail">Work Email *</label>
              <input
                type="email"
                id="quoteEmail"
                className="form-input"
                placeholder=""
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="quotePhone">Phone / Mobile *</label>
              <input
                type="tel"
                id="quotePhone"
                className="form-input"
                placeholder=""
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
            </div>

            <div className="form-group-full">
              <label className="form-label" htmlFor="quoteProduct">Product / Solution (Optional)</label>
              <select
                id="quoteProduct"
                className="form-select"
                value={product}
                onChange={(e) => setProduct(e.target.value)}
              >
                <option value="">Select a product / solution (optional)</option>
                {isCustomProduct && (
                  <option value={product}>{product}</option>
                )}
                {PRESET_SOLUTIONS.map((sol) => (
                  <option key={sol} value={sol}>
                    {sol}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group-full">
              <label className="form-label" htmlFor="quoteMessage">Site Details / Special Requirements</label>
              <textarea
                id="quoteMessage"
                className="form-textarea"
                placeholder=""
                value={message}
                onChange={(e) => setMessage(e.target.value)}
              ></textarea>
            </div>

            <div className="form-group-full" style={{ marginTop: '0.5rem' }}>
              <button type="submit" disabled={submitting} className="btn btn-primary" style={{ width: '100%', justifyContent: 'center' }}>
                <span>{submitting ? 'Submitting Enquiry...' : 'Submit Enquiry'}</span>
                <svg className="btn-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <line x1="5" y1="12" x2="19" y2="12"></line>
                  <polyline points="12 5 19 12 12 19"></polyline>
                </svg>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
