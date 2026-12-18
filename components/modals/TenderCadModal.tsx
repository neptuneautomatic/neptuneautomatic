'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { useModal } from '@/context/ModalContext';

export default function TenderCadModal() {
  const router = useRouter();
  const { isTenderCadOpen, tenderCadData, closeTenderCad } = useModal();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [organization, setOrganization] = useState('');
  const [phone, setPhone] = useState('');
  const [requirements, setRequirements] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const nameInputRef = useRef<HTMLInputElement>(null);

  const productName = tenderCadData?.productName || 'Neptune Product Equipment';
  const modelCode = tenderCadData?.modelCode || '';

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isTenderCadOpen) {
        closeTenderCad();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isTenderCadOpen, closeTenderCad]);

  useEffect(() => {
    if (isTenderCadOpen) {
      if (typeof window !== 'undefined' && typeof (window as any).naplTrack === 'function') {
        (window as any).naplTrack('form_view', {
          formSlug: 'cad-tender-request',
          product: productName,
          modelCode,
        });
      }
      setTimeout(() => {
        nameInputRef.current?.focus();
      }, 100);
    }
  }, [isTenderCadOpen, productName, modelCode]);

  if (!isTenderCadOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setErrorMessage('');

    try {
      const res = await fetch('/api/forms/submit/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          formSlug: 'cad-tender-request',
          formCode: 'cad-tender-request',
          sourcePage: typeof window !== 'undefined' ? window.location.pathname : '/',
          data: {
            name: fullName,
            email,
            phone,
            company: organization,
            product: `${productName}${modelCode ? ` [${modelCode}]` : ''}`,
            subject: `Request for Custom CAD / Tender Specs: ${productName} — ${fullName} (${organization})`,
            message: requirements || `Requesting custom CAD foundation layout, civil schematics, and tender specification files for ${productName}.`,
            isTenderCad: true,
          },
        }),
      });

      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || 'Failed to submit request. Please try again.');
      }

      if (typeof window !== 'undefined' && typeof (window as any).naplTrack === 'function') {
        (window as any).naplTrack('form_submit', {
          formSlug: 'cad-tender-request',
          submissionId: json.submissionId || undefined,
          product: productName,
        });
      }

      const params = new URLSearchParams();
      if (json.submissionId) params.set('ref', json.submissionId);
      if (productName) params.set('product', productName);
      closeTenderCad();
      setSubmitted(false);
      setFullName('');
      setEmail('');
      setOrganization('');
      setPhone('');
      setRequirements('');
      router.push(`/thank-you/tender-cad?${params.toString()}`);
    } catch (err: any) {
      setErrorMessage(err.message || 'Network error occurred. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetAndClose = () => {
    closeTenderCad();
    setTimeout(() => {
      setSubmitted(false);
      setFullName('');
      setEmail('');
      setOrganization('');
      setPhone('');
      setRequirements('');
      setErrorMessage('');
    }, 250);
  };

  return (
    <div
      className="modal-backdrop is-open"
      id="tenderCadModal"
      role="dialog"
      aria-modal="true"
      aria-labelledby="tenderCadModalTitle"
      onClick={(e) => {
        if (e.target === e.currentTarget) handleResetAndClose();
      }}
      style={{ zIndex: 100050 }}
    >
      <div
        className="modal-dialog"
        style={{
          maxWidth: '580px',
          padding: '2rem 2.25rem',
          borderRadius: '16px',
          boxShadow: '0 25px 70px rgba(0, 0, 0, 0.45)',
          position: 'relative',
        }}
      >
        {/* Close Button */}
        <button
          className="modal-close-btn"
          aria-label="Close modal"
          type="button"
          onClick={handleResetAndClose}
        >
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <line x1="18" y1="6" x2="6" y2="18"></line>
            <line x1="6" y1="6" x2="18" y2="18"></line>
          </svg>
        </button>

        {submitted ? (
          <div style={{ textAlign: 'center', padding: '1.5rem 0.5rem' }}>
            <div
              style={{
                width: '68px',
                height: '68px',
                borderRadius: '50%',
                background: 'linear-gradient(135deg, #ECFDF5 0%, #D1FAE5 100%)',
                color: '#059669',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: '1.25rem',
                border: '2px solid #10B981',
                boxShadow: '0 10px 25px rgba(16, 185, 129, 0.25)',
              }}
            >
              <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
                <polyline points="20 6 9 17 4 12" />
              </svg>
            </div>

            <h3
              style={{
                fontFamily: "'IBM Plex Sans', sans-serif",
                fontSize: '1.35rem',
                fontWeight: 800,
                color: 'var(--color-logo-blue, #0A1128)',
                marginBottom: '0.6rem',
              }}
            >
              CAD &amp; Tender Request Submitted!
            </h3>

            <p style={{ color: '#000000', fontSize: '0.925rem', letterSpacing: 'var(--cds-body-02-letter-spacing, 0)', lineHeight: 'var(--cds-body-02-line-height, 1.5)', marginBottom: '1.25rem' }}>
              Thank you, <strong>{fullName}</strong>. Your custom CAD drawings, foundation civil schematics, and tender specification request for <strong>{productName}</strong> has been forwarded to our engineering team.
            </p>

            <div
              style={{
                background: '#F8FAFC',
                border: '1px solid #E2E8F0',
                borderRadius: '10px',
                padding: '1rem',
                marginBottom: '1.5rem',
                fontSize: '0.85rem',
                color: '#64748B',
                textAlign: 'left',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.35rem', color: '#1E293B', fontWeight: 700 }}>
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <polyline points="20 6 9 17 4 12" />
                </svg>
                <span>{productName} — CAD Foundation &amp; Civil Dossier</span>
              </div>
              <div>Confirmation email dispatched to: <strong>{email}</strong> ({organization})</div>
            </div>

            <button
              type="button"
              onClick={handleResetAndClose}
              className="btn btn-primary"
              style={{ padding: '0.75rem 2.5rem', fontWeight: 700 }}
            >
              Done
            </button>
          </div>
        ) : (
          <div>
            {/* Modal Header */}
            <div className="modal-header" style={{ marginBottom: '1.25rem' }}>
              <span
                style={{
                  color: 'var(--color-logo-red, #D32628)',
                  fontSize: '0.75rem',
                  fontWeight: 800,
                  textTransform: 'uppercase',
                  letterSpacing: '0.08em',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.45rem',
                  marginBottom: '0.45rem',
                }}
              >
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <polygon points="12 2 2 7 12 12 22 7 12 2" />
                  <polyline points="2 17 12 22 22 17" />
                  <polyline points="2 12 12 17 22 12" />
                </svg>
                Neptune Engineering Specifications
              </span>
              <h3
                id="tenderCadModalTitle"
                style={{
                  fontFamily: "'IBM Plex Sans', sans-serif",
                  fontSize: '1.35rem',
                  fontWeight: 800,
                  color: 'var(--color-logo-blue, #0A1128)',
                  margin: '0 0 0.4rem 0',
                }}
              >
                Request Custom CAD / Tender Specs
              </h3>
              <p style={{ color: '#000000', fontSize: '0.875rem', margin: 0, lineHeight: 1.5 }}>
                Get certified 2D/3D CAD (.DWG, .DXF), Revit BIM models, civil foundation schematics, and CSI master format tender specifications.
              </p>
            </div>

            {/* Target Product Pill Box */}
            <div
              style={{
                background: 'linear-gradient(135deg, #F8FAFC 0%, #EEF2F6 100%)',
                border: '1px solid #CBD5E1',
                borderRadius: '12px',
                padding: '0.85rem 1.1rem',
                marginBottom: '1.25rem',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '0.75rem',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', overflow: 'hidden' }}>
                <div
                  style={{
                    width: '40px',
                    height: '40px',
                    borderRadius: '8px',
                    background: 'linear-gradient(135deg, #062179 0%, #2d50a1 100%)',
                    color: '#FFFFFF',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                    fontWeight: 800,
                    fontSize: '0.75rem',
                    letterSpacing: '0.04em',
                    boxShadow: '0 4px 10px rgba(6, 33, 121, 0.25)',
                  }}
                >
                  CAD
                </div>
                <div style={{ overflow: 'hidden' }}>
                  <div
                    style={{
                      fontWeight: 800,
                      fontSize: '0.925rem',
                      color: '#0A1128',
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                    }}
                  >
                    {productName}
                  </div>
                  <div style={{ fontSize: '0.75rem', color: '#64748B' }}>
                    {modelCode ? `Model: ${modelCode}` : 'Civil & Foundation Layout Dossier'}
                  </div>
                </div>
              </div>

              <span
                style={{
                  background: '#FFFFFF',
                  border: '1px solid #A7F3D0',
                  borderRadius: '999px',
                  padding: '0.25rem 0.65rem',
                  fontSize: '0.7rem',
                  fontWeight: 700,
                  color: '#059669',
                  whiteSpace: 'nowrap',
                  flexShrink: 0,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '4px',
                  boxShadow: '0 2px 5px rgba(16, 185, 129, 0.1)',
                }}
              >
                <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
                  <polyline points="20 6 9 17 4 12" />
                </svg>
                <span>Instant Dispatch</span>
              </span>
            </div>

            {/* Error Message */}
            {errorMessage && (
              <div
                style={{
                  background: '#FEF2F2',
                  border: '1px solid #FCA5A5',
                  color: '#991B1B',
                  padding: '0.75rem 1rem',
                  borderRadius: '8px',
                  fontSize: '0.85rem',
                  marginBottom: '1rem',
                }}
              >
                {errorMessage}
              </div>
            )}

            {/* Form */}
            <form onSubmit={handleSubmit} data-form="cad-tender-request" id="tenderCadForm">
              {/* Field 1: Full Name */}
              <div className="form-group" style={{ marginBottom: '0.95rem' }}>
                <label className="form-label" htmlFor="tenderCadName" style={{ fontSize: '0.8125rem', fontWeight: 700 }}>
                  Full Name <span style={{ color: '#D32628' }}>*</span>
                </label>
                <div style={{ position: 'relative' }}>
                  <input
                    ref={nameInputRef}
                    type="text"
                    id="tenderCadName"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder=""
                    className="form-input"
                    style={{ paddingLeft: '2.5rem' }}
                  />
                  <svg
                    style={{ position: 'absolute', left: '0.85rem', top: '50%', transform: 'translateY(-50%)', color: '#94A3B8' }}
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                  >
                    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
                    <circle cx="12" cy="7" r="4" />
                  </svg>
                </div>
              </div>

              {/* Field 2: Organization Name */}
              <div className="form-group" style={{ marginBottom: '0.95rem' }}>
                <label className="form-label" htmlFor="tenderCadOrg" style={{ fontSize: '0.8125rem', fontWeight: 700 }}>
                  Organization / Facility Name <span style={{ color: '#D32628' }}>*</span>
                </label>
                <div style={{ position: 'relative' }}>
                  <input
                    type="text"
                    id="tenderCadOrg"
                    required
                    value={organization}
                    onChange={(e) => setOrganization(e.target.value)}
                    placeholder=""
                    className="form-input"
                    style={{ paddingLeft: '2.5rem' }}
                  />
                  <svg
                    style={{ position: 'absolute', left: '0.85rem', top: '50%', transform: 'translateY(-50%)', color: '#94A3B8' }}
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                  >
                    <path d="M3 21h18" />
                    <path d="M5 21V7l8-4v18" />
                    <path d="M19 21V11l-6-4" />
                    <line x1="9" y1="9" x2="9" y2="9.01" />
                    <line x1="9" y1="13" x2="9" y2="13.01" />
                    <line x1="9" y1="17" x2="9" y2="17.01" />
                  </svg>
                </div>
              </div>

              {/* 2-Column Row: Email & Phone */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '0.95rem', marginBottom: '0.95rem' }}>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label" htmlFor="tenderCadEmail" style={{ fontSize: '0.8125rem', fontWeight: 700 }}>
                    Work Email ID <span style={{ color: '#D32628' }}>*</span>
                  </label>
                  <div style={{ position: 'relative' }}>
                    <input
                      type="email"
                      id="tenderCadEmail"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder=""
                      className="form-input"
                      style={{ paddingLeft: '2.5rem' }}
                    />
                    <svg
                      style={{ position: 'absolute', left: '0.85rem', top: '50%', transform: 'translateY(-50%)', color: '#94A3B8' }}
                      width="16"
                      height="16"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                    >
                      <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
                      <polyline points="22,6 12,13 2,6" />
                    </svg>
                  </div>
                </div>

                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label" htmlFor="tenderCadPhone" style={{ fontSize: '0.8125rem', fontWeight: 700 }}>
                    Phone / Mobile <span style={{ color: '#D32628' }}>*</span>
                  </label>
                  <div style={{ position: 'relative' }}>
                    <input
                      type="tel"
                      id="tenderCadPhone"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder=""
                      className="form-input"
                      style={{ paddingLeft: '2.5rem' }}
                    />
                    <svg
                      style={{ position: 'absolute', left: '0.85rem', top: '50%', transform: 'translateY(-50%)', color: '#94A3B8' }}
                      width="16"
                      height="16"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                    >
                      <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
                    </svg>
                  </div>
                </div>
              </div>

              {/* Field 5: Specific Requirements */}
              <div className="form-group" style={{ marginBottom: '1.25rem' }}>
                <label className="form-label" htmlFor="tenderCadReqs" style={{ fontSize: '0.8125rem', fontWeight: 700 }}>
                  Specific CAD &amp; Tender Requirements <span style={{ color: '#64748B', fontWeight: 400 }}>(Optional)</span>
                </label>
                <div style={{ position: 'relative' }}>
                  <textarea
                    id="tenderCadReqs"
                    rows={3}
                    value={requirements}
                    onChange={(e) => setRequirements(e.target.value)}
                    placeholder=""
                    className="form-textarea"
                    style={{ paddingLeft: '2.5rem', resize: 'vertical' }}
                  />
                  <svg
                    style={{ position: 'absolute', left: '0.85rem', top: '0.85rem', color: '#94A3B8' }}
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                  >
                    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                    <polyline points="14 2 14 8 20 8" />
                    <line x1="16" y1="13" x2="8" y2="13" />
                    <line x1="16" y1="17" x2="8" y2="17" />
                    <polyline points="10 9 9 9 8 9" />
                  </svg>
                </div>
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={submitting}
                className="btn btn-primary btn-block"
                style={{
                  padding: '0.85rem',
                  fontWeight: 800,
                  fontSize: '0.95rem',
                  justifyContent: 'center',
                  boxShadow: '0 4px 14px rgba(1, 53, 139, 0.25)',
                  cursor: submitting ? 'wait' : 'pointer',
                }}
              >
                {submitting ? (
                  <span>Transmitting Request...</span>
                ) : (
                  <>
                    <span>Request CAD Drawings &amp; Tender Specs</span>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                      <line x1="5" y1="12" x2="19" y2="12" />
                      <polyline points="12 5 19 12 12 19" />
                    </svg>
                  </>
                )}
              </button>

              {/* Trust signals footer */}
              <div
                style={{
                  marginTop: '1rem',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '0.85rem',
                  fontSize: '0.75rem',
                  color: '#64748B',
                  flexWrap: 'wrap',
                }}
              >
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                    <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                    <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                  </svg>
                  Confidential &amp; NDA
                </span>
                <span>&bull;</span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                  ISO 9001:2015 Civil Layouts
                </span>
                <span>&bull;</span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                    <circle cx="12" cy="12" r="10" />
                    <polyline points="12 6 12 12 16 14" />
                  </svg>
                  Direct Engineering Access
                </span>
              </div>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
