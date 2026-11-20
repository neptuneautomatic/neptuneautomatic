'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useModal } from '@/context/ModalContext';

export default function DatasheetModal() {
  const { isDatasheetOpen, datasheetData, closeDatasheet } = useModal();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [company, setCompany] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const nameInputRef = useRef<HTMLInputElement>(null);

  // Focus name input when modal opens
  useEffect(() => {
    if (isDatasheetOpen) {
      setSubmitted(false);
      setErrorMessage('');
      const timer = setTimeout(() => {
        nameInputRef.current?.focus();
      }, 100);
      return () => clearTimeout(timer);
    }
  }, [isDatasheetOpen]);

  // Track form_view event
  useEffect(() => {
    if (isDatasheetOpen && typeof window !== 'undefined' && (window as any).naplTrack) {
      (window as any).naplTrack('form_view', {
        formSlug: 'datasheet-download',
        product: datasheetData?.productName || 'Neptune Product',
        modelCode: datasheetData?.modelCode || '',
        category: datasheetData?.categoryName || '',
        featureKey: 'datasheet_modal',
      });
    }
  }, [isDatasheetOpen, datasheetData]);

  // Handle ESC key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isDatasheetOpen) {
        closeDatasheet();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isDatasheetOpen, closeDatasheet]);

  if (!isDatasheetOpen) return null;

  const targetDownloadUrl =
    datasheetData?.datasheetUrl ||
    (datasheetData?.slug ? `/api/datasheet?slug=${encodeURIComponent(datasheetData.slug)}` : '/contact');

  const executeDownload = () => {
    if (typeof window === 'undefined') return;
    if (targetDownloadUrl.startsWith('http') || targetDownloadUrl.startsWith('/')) {
      const link = document.createElement('a');
      link.href = targetDownloadUrl;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      const filename = `${(datasheetData?.productName || 'Neptune_Datasheet').replace(/[^a-zA-Z0-9_-]/g, '_')}_Datasheet.pdf`;
      link.setAttribute('download', filename);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');

    if (!name.trim()) {
      setErrorMessage('Please enter your full name.');
      return;
    }
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setErrorMessage('Please enter a valid work email address.');
      return;
    }
    if (!company.trim()) {
      setErrorMessage('Please enter your organization or company name.');
      return;
    }

    setSubmitting(true);

    try {
      // 1. Submit to the centralized form submission API (which persists to DB & triggers notifications + emails)
      const res = await fetch('/api/forms/submit/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          formSlug: 'datasheet-download',
          formCode: 'datasheet-download',
          sourcePage: typeof window !== 'undefined' ? window.location.pathname : '/',
          data: {
            name: name.trim(),
            email: email.trim(),
            company: company.trim(),
            product: datasheetData?.productName || 'Neptune Product',
            modelCode: datasheetData?.modelCode || '',
            category: datasheetData?.categoryName || '',
            datasheetUrl: targetDownloadUrl,
            slug: datasheetData?.slug || '',
            isDatasheet: true,
            subject: `Datasheet Download: ${datasheetData?.productName || 'Product'}${datasheetData?.modelCode ? ` (${datasheetData.modelCode})` : ''}`,
            message: `User requested technical engineering datasheet for ${datasheetData?.productName || 'Product'} (${datasheetData?.modelCode || 'N/A'}). Organization: ${company.trim()}`,
          },
        }),
      });

      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.error || 'Failed to process request');
      }

      // 2. Track successful events in the analytics engine
      if (typeof window !== 'undefined' && (window as any).naplTrack) {
        (window as any).naplTrack('form_submit', {
          formSlug: 'datasheet-download',
          product: datasheetData?.productName || 'Neptune Product',
          modelCode: datasheetData?.modelCode || '',
          company: company.trim(),
          featureKey: 'datasheet_modal',
        });

        (window as any).naplTrack('file_download', {
          fileName: `${(datasheetData?.productName || 'Datasheet').replace(/\s+/g, '_')}_Datasheet.pdf`,
          fileUrl: targetDownloadUrl,
          productSlug: datasheetData?.slug || '',
          featureKey: 'brochure_download_engine',
        });

        (window as any).naplTrack('datasheet_download', {
          product: datasheetData?.productName || 'Neptune Product',
          modelCode: datasheetData?.modelCode || '',
          url: targetDownloadUrl,
          fileName: `${(datasheetData?.productName || 'Datasheet').replace(/\s+/g, '_')}.pdf`,
        });

        (window as any).naplTrack('conversion', {
          conversionType: 'datasheet_lead',
          product: datasheetData?.productName || 'Neptune Product',
          company: company.trim(),
        });
      }

      setSubmitted(true);

      // 3. Automatically initiate the download
      setTimeout(() => {
        executeDownload();
      }, 600);

    } catch (err: any) {
      console.error('Datasheet submission error:', err);
      setErrorMessage(err.message || 'Something went wrong. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="modal-backdrop is-open"
      id="datasheetModal"
      role="dialog"
      aria-modal="true"
      aria-labelledby="datasheetModalTitle"
      onClick={(e) => {
        if (e.target === e.currentTarget) closeDatasheet();
      }}
      style={{ zIndex: 100050 }}
    >
      <div
        className="modal-dialog"
        style={{
          maxWidth: '560px',
          padding: '2rem 2.25rem',
          borderRadius: '16px',
          boxShadow: '0 25px 70px rgba(0, 0, 0, 0.45)',
        }}
      >
        <button
          className="modal-close-btn"
          aria-label="Close modal"
          type="button"
          onClick={closeDatasheet}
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
                fontFamily: "'Lexend', sans-serif",
                fontSize: '1.4rem',
                fontWeight: 800,
                color: 'var(--color-logo-blue, #0A1128)',
                marginBottom: '0.6rem',
              }}
            >
              Datasheet Access Granted!
            </h3>

            <p style={{ color: '#475569', fontSize: '0.925rem', lineHeight: 1.6, marginBottom: '1.25rem' }}>
              Thank you, <strong>{name}</strong>. Your technical datasheet for{' '}
              <strong>{datasheetData?.productName || 'this solution'}</strong> has been generated and download initiated.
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
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#0F172A', fontWeight: 700, marginBottom: '0.35rem' }}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#D32628" strokeWidth="2.5">
                  <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                  <polyline points="14 2 14 8 20 8" />
                  <line x1="16" y1="13" x2="8" y2="13" />
                  <line x1="16" y1="17" x2="8" y2="17" />
                  <polyline points="10 9 9 9 8 9" />
                </svg>
                <span>{datasheetData?.productName} — Official Datasheet (PDF)</span>
              </div>
              <div>Sent to: <strong>{email}</strong> ({company})</div>
            </div>

            <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'center', flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn btn-primary"
                onClick={executeDownload}
                style={{ padding: '0.75rem 1.4rem', fontSize: '0.875rem' }}
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                  <polyline points="7 10 12 15 17 10" />
                  <line x1="12" y1="15" x2="12" y2="3" />
                </svg>
                <span>Download PDF Again</span>
              </button>

              <button
                type="button"
                className="btn btn-outline"
                onClick={closeDatasheet}
                style={{ padding: '0.75rem 1.4rem', fontSize: '0.875rem' }}
              >
                <span>Close</span>
              </button>
            </div>
          </div>
        ) : (
          <div>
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
                  gap: '0.4rem',
                  marginBottom: '0.4rem',
                }}
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                  <polyline points="14 2 14 8 20 8" />
                </svg>
                Engineering Documentation
              </span>
              <h3
                id="datasheetModalTitle"
                style={{
                  fontFamily: "'Lexend', sans-serif",
                  fontSize: '1.35rem',
                  fontWeight: 800,
                  color: 'var(--color-logo-blue, #0A1128)',
                  margin: '0 0 0.4rem 0',
                }}
              >
                Download Technical Datasheet (PDF)
              </h3>
              <p style={{ color: '#64748B', fontSize: '0.875rem', margin: 0 }}>
                Please provide your verified details to unlock the official specifications, civil schematics, and wiring schedules.
              </p>
            </div>

            {/* Target Product Pill Box */}
            <div
              style={{
                background: 'linear-gradient(135deg, #F1F5F9 0%, #E2E8F0 100%)',
                border: '1px solid #CBD5E1',
                borderRadius: '10px',
                padding: '0.85rem 1rem',
                marginBottom: '1.25rem',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '0.75rem',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', overflow: 'hidden' }}>
                <div
                  style={{
                    width: '36px',
                    height: '36px',
                    borderRadius: '8px',
                    background: '#D32628',
                    color: '#FFFFFF',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                    fontWeight: 800,
                    fontSize: '0.8rem',
                  }}
                >
                  PDF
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
                    {datasheetData?.productName || 'Neptune Access Automation'}
                  </div>
                  <div style={{ fontSize: '0.75rem', color: '#64748B' }}>
                    {datasheetData?.modelCode ? `Model: ${datasheetData.modelCode}` : 'Engineering Specifications'}
                  </div>
                </div>
              </div>

              <span
                style={{
                  background: '#FFFFFF',
                  border: '1px solid #CBD5E1',
                  borderRadius: '999px',
                  padding: '0.2rem 0.6rem',
                  fontSize: '0.6875rem',
                  fontWeight: 700,
                  color: '#10B981',
                  whiteSpace: 'nowrap',
                  flexShrink: 0,
                }}
              >
                Instant Access
              </span>
            </div>

            {errorMessage && (
              <div
                style={{
                  background: '#FEF2F2',
                  border: '1px solid #F87171',
                  color: '#991B1B',
                  borderRadius: '8px',
                  padding: '0.65rem 0.9rem',
                  marginBottom: '1rem',
                  fontSize: '0.8125rem',
                  fontWeight: 600,
                }}
              >
                {errorMessage}
              </div>
            )}

            <form onSubmit={handleSubmit} data-form="datasheet-download" id="datasheetDownloadForm">
              {/* Field 1: Full Name */}
              <div className="form-group" style={{ marginBottom: '1rem' }}>
                <label className="form-label" htmlFor="datasheetName" style={{ fontSize: '0.8125rem', fontWeight: 700 }}>
                  Full Name <span style={{ color: '#D32628' }}>*</span>
                </label>
                <div style={{ position: 'relative' }}>
                  <input
                    ref={nameInputRef}
                    type="text"
                    id="datasheetName"
                    name="name"
                    className="form-input"
                    placeholder="e.g. Vikram Malhotra"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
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

              {/* Field 2: Work Email */}
              <div className="form-group" style={{ marginBottom: '1rem' }}>
                <label className="form-label" htmlFor="datasheetEmail" style={{ fontSize: '0.8125rem', fontWeight: 700 }}>
                  Work Email ID <span style={{ color: '#D32628' }}>*</span>
                </label>
                <div style={{ position: 'relative' }}>
                  <input
                    type="email"
                    id="datasheetEmail"
                    name="email"
                    className="form-input"
                    placeholder="name@company.com"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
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

              {/* Field 3: Organization Name */}
              <div className="form-group" style={{ marginBottom: '1.25rem' }}>
                <label className="form-label" htmlFor="datasheetCompany" style={{ fontSize: '0.8125rem', fontWeight: 700 }}>
                  Organization / Company Name <span style={{ color: '#D32628' }}>*</span>
                </label>
                <div style={{ position: 'relative' }}>
                  <input
                    type="text"
                    id="datasheetCompany"
                    name="company"
                    className="form-input"
                    placeholder="e.g. DLF, L&amp;T, Godrej Properties, GMR"
                    required
                    value={company}
                    onChange={(e) => setCompany(e.target.value)}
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
                    <rect x="2" y="7" width="20" height="14" rx="2" ry="2" />
                    <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16" />
                  </svg>
                </div>
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={submitting}
                className="btn btn-primary"
                style={{
                  width: '100%',
                  padding: '0.85rem 1.5rem',
                  fontSize: '0.95rem',
                  justifyContent: 'center',
                  fontWeight: 700,
                  boxShadow: '0 4px 15px rgba(211, 38, 40, 0.25)',
                }}
              >
                {submitting ? (
                  <span>Generating Datasheet...</span>
                ) : (
                  <>
                    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                      <polyline points="7 10 12 15 17 10" />
                      <line x1="12" y1="15" x2="12" y2="3" />
                    </svg>
                    <span>Download Datasheet (PDF)</span>
                  </>
                )}
              </button>

              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '0.4rem',
                  marginTop: '0.85rem',
                  fontSize: '0.75rem',
                  color: '#94A3B8',
                }}
              >
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
                </svg>
                <span>ISO 9001:2015 Verified &bull; Privacy protected &bull; No spam</span>
              </div>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
