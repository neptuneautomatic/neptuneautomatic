'use client';

import React, { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { useModal } from '@/context/ModalContext';

export default function DatasheetModal() {
  const router = useRouter();
  const { isDatasheetOpen, datasheetData, closeDatasheet } = useModal();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [company, setCompany] = useState('');
  const [step, setStep] = useState<'details' | 'otp'>('details');
  const [otp, setOtp] = useState('');
  const [otpToken, setOtpToken] = useState('');
  const [infoMessage, setInfoMessage] = useState('');
  const [resendCooldown, setResendCooldown] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const nameInputRef = useRef<HTMLInputElement>(null);
  const otpInputRef = useRef<HTMLInputElement>(null);

  // Focus name input & reset state when modal opens/closes
  useEffect(() => {
    if (isDatasheetOpen) {
      setSubmitted(false);
      setStep('details');
      setOtp('');
      setOtpToken('');
      setInfoMessage('');
      setResendCooldown(0);
      setErrorMessage('');
      const timer = setTimeout(() => {
        nameInputRef.current?.focus();
      }, 100);
      return () => clearTimeout(timer);
    }
  }, [isDatasheetOpen]);

  // Countdown timer for Resend OTP
  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = setTimeout(() => setResendCooldown((prev) => prev - 1), 1000);
    return () => clearTimeout(timer);
  }, [resendCooldown]);

  // Focus OTP input when entering OTP step
  useEffect(() => {
    if (isDatasheetOpen && step === 'otp') {
      const timer = setTimeout(() => {
        otpInputRef.current?.focus();
      }, 80);
      return () => clearTimeout(timer);
    }
  }, [isDatasheetOpen, step]);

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
    (datasheetData?.slug
      ? `/api/datasheet?slug=${encodeURIComponent(datasheetData.slug)}`
      : `/api/datasheet?name=${encodeURIComponent(datasheetData?.productName || 'Neptune Product')}`);

  const executeDownload = () => {
    if (typeof window === 'undefined') return;
    if (targetDownloadUrl.startsWith('http') || targetDownloadUrl.startsWith('/')) {
      const link = document.createElement('a');
      link.href = targetDownloadUrl;
      const isStaticPdf = targetDownloadUrl.toLowerCase().split('?')[0].endsWith('.pdf');
      if (isStaticPdf) {
        const filename = `${(datasheetData?.productName || 'Neptune_Datasheet').replace(/[^a-zA-Z0-9_-]/g, '_')}_Datasheet.pdf`;
        link.setAttribute('download', filename);
      } else {
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
      }
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  };

  const requestOtp = async () => {
    setErrorMessage('');
    setInfoMessage('');

    if (!name.trim()) {
      setErrorMessage('Please enter your name.');
      return;
    }
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setErrorMessage('Please enter a valid email address.');
      return;
    }
    if (!company.trim()) {
      setErrorMessage('Please enter your company name.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/datasheet/otp/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'send',
          name: name.trim(),
          email: email.trim(),
          productName: datasheetData?.productName || 'Neptune Product',
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.otpToken) {
        throw new Error(json.error || 'Failed to send verification OTP.');
      }

      setOtpToken(json.otpToken);
      setOtp('');
      setInfoMessage(json.message || `A 6-digit verification code has been sent to ${email.trim()}.`);
      setStep('otp');
      setResendCooldown(30);
    } catch (err: any) {
      setErrorMessage(err.message || 'Could not send OTP. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDetailsSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await requestOtp();
  };

  const handleVerifyAndDownload = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage('');

    if (!/^\d{6}$/.test(otp.trim())) {
      setErrorMessage('Please enter the 6-digit OTP code sent to your email.');
      return;
    }

    setSubmitting(true);

    try {
      // 1. Verify Email OTP server-side
      const verifyRes = await fetch('/api/datasheet/otp/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'verify',
          email: email.trim(),
          otp: otp.trim(),
          otpToken,
        }),
      });
      const verifyJson = await verifyRes.json().catch(() => ({}));
      if (!verifyRes.ok || !verifyJson.verified) {
        throw new Error(verifyJson.error || 'Invalid or expired OTP.');
      }

      // 2. Submit to the centralized form submission API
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
            otpVerified: true,
            verificationMethod: 'email_otp',
            product: datasheetData?.productName || 'Neptune Product',
            modelCode: datasheetData?.modelCode || '',
            category: datasheetData?.categoryName || '',
            datasheetUrl: targetDownloadUrl,
            slug: datasheetData?.slug || '',
            isDatasheet: true,
            subject: `Datasheet Download: ${datasheetData?.productName || 'Product'}${datasheetData?.modelCode ? ` (${datasheetData.modelCode})` : ''}`,
            message: `Email OTP-verified datasheet request for ${datasheetData?.productName || 'Product'} (${datasheetData?.modelCode || 'N/A'}). Company: ${company.trim()}`,
          },
        }),
      });

      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.error || 'Failed to process request');
      }

      const submitJson = await res.json().catch(() => ({}));

      // 3. Track successful events in the analytics engine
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

      // 4. Initiate the download and redirect to datasheet thank-you page
      executeDownload();
      const params = new URLSearchParams();
      if (submitJson.submissionId) params.set('ref', submitJson.submissionId);
      if (datasheetData?.productName) params.set('product', datasheetData.productName);
      if (targetDownloadUrl) params.set('download', targetDownloadUrl);
      closeDatasheet();
      router.push(`/thank-you/datasheet?${params.toString()}`);

    } catch (err: any) {
      console.error('Email OTP verification error:', err);
      setErrorMessage(err.message || 'Verification failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="modal-backdrop open is-open"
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
          maxWidth: '480px',
          padding: '1.65rem 1.85rem',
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
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#0F172A', fontWeight: 700 }}>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#D32628" strokeWidth="2.5">
                  <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                  <polyline points="14 2 14 8 20 8" />
                  <line x1="16" y1="13" x2="8" y2="13" />
                  <line x1="16" y1="17" x2="8" y2="17" />
                  <polyline points="10 9 9 9 8 9" />
                </svg>
                <span>{datasheetData?.productName} — Official Datasheet (PDF)</span>
              </div>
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
                {step === 'otp' ? 'Verify OTP to Download Datasheet' : 'Download Technical Datasheet (PDF)'}
              </h3>
              <p style={{ color: '#64748B', fontSize: '0.875rem', margin: 0 }}>
                {step === 'otp'
                  ? `Enter the 6-digit verification code sent to ${email}.`
                  : 'Please provide your details to receive an email OTP verification code and unlock the PDF.'}
              </p>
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

            {step === 'details' ? (
              <form onSubmit={handleDetailsSubmit} data-form="datasheet-download" id="datasheetDownloadForm">
                {/* Field 1: Name */}
                <div className="form-group" style={{ marginBottom: '0.85rem' }}>
                  <label className="form-label" htmlFor="datasheetName" style={{ fontSize: '0.8125rem', fontWeight: 700 }}>
                    Name <span style={{ color: '#D32628' }}>*</span>
                  </label>
                  <div style={{ position: 'relative' }}>
                    <input
                      ref={nameInputRef}
                      type="text"
                      id="datasheetName"
                      name="name"
                      className="form-input"
                      placeholder="Enter your name"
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

                {/* Field 2: Email */}
                <div className="form-group" style={{ marginBottom: '0.85rem' }}>
                  <label className="form-label" htmlFor="datasheetEmail" style={{ fontSize: '0.8125rem', fontWeight: 700 }}>
                    Email <span style={{ color: '#D32628' }}>*</span>
                  </label>
                  <div style={{ position: 'relative' }}>
                    <input
                      type="email"
                      id="datasheetEmail"
                      name="email"
                      className="form-input"
                      placeholder="Enter your email"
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

                {/* Field 3: Company Name */}
                <div className="form-group" style={{ marginBottom: '1.15rem' }}>
                  <label className="form-label" htmlFor="datasheetCompany" style={{ fontSize: '0.8125rem', fontWeight: 700 }}>
                    Company Name <span style={{ color: '#D32628' }}>*</span>
                  </label>
                  <div style={{ position: 'relative' }}>
                    <input
                      type="text"
                      id="datasheetCompany"
                      name="company"
                      className="form-input"
                      placeholder="Enter your company name"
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

                {/* Submit Button -> Send OTP */}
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
                    boxShadow: '0 4px 15px rgba(1, 53, 139, 0.25)',
                  }}
                >
                  <span>{submitting ? 'Sending OTP...' : 'Send Verification OTP'}</span>
                </button>
              </form>
            ) : (
              <form onSubmit={handleVerifyAndDownload} id="datasheetOtpForm">
                {infoMessage && (
                  <div
                    style={{
                      background: '#EFF6FF',
                      border: '1px solid #BFDBFE',
                      color: '#1E3A8A',
                      borderRadius: '8px',
                      padding: '0.65rem 0.9rem',
                      marginBottom: '0.9rem',
                      fontSize: '0.8125rem',
                      fontWeight: 600,
                    }}
                  >
                    {infoMessage}
                  </div>
                )}

                <div className="form-group" style={{ marginBottom: '1rem' }}>
                  <label className="form-label" htmlFor="datasheetOtpInput" style={{ fontSize: '0.8125rem', fontWeight: 700 }}>
                    6-Digit OTP Verification Code <span style={{ color: '#D32628' }}>*</span>
                  </label>
                  <input
                    ref={otpInputRef}
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    maxLength={6}
                    id="datasheetOtpInput"
                    name="otp"
                    className="form-input"
                    placeholder="Enter 6-digit OTP"
                    required
                    value={otp}
                    onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    style={{
                      textAlign: 'center',
                      fontSize: '1.25rem',
                      fontWeight: 800,
                      letterSpacing: '0.35em',
                    }}
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting || otp.length !== 6}
                  className="btn btn-primary"
                  style={{
                    width: '100%',
                    padding: '0.85rem 1.5rem',
                    fontSize: '0.95rem',
                    justifyContent: 'center',
                    fontWeight: 700,
                  }}
                >
                  {submitting ? (
                    <span>Verifying &amp; Downloading...</span>
                  ) : (
                    <>
                      <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                        <polyline points="7 10 12 15 17 10" />
                        <line x1="12" y1="15" x2="12" y2="3" />
                      </svg>
                      <span>Verify &amp; Download Datasheet (PDF)</span>
                    </>
                  )}
                </button>

                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    marginTop: '0.85rem',
                    fontSize: '0.8rem',
                  }}
                >
                  <button
                    type="button"
                    onClick={() => {
                      setStep('details');
                      setErrorMessage('');
                      setInfoMessage('');
                    }}
                    style={{
                      background: 'none',
                      border: 'none',
                      color: '#475569',
                      fontWeight: 600,
                      cursor: 'pointer',
                      padding: 0,
                    }}
                  >
                    &larr; Edit Details
                  </button>

                  <button
                    type="button"
                    disabled={submitting || resendCooldown > 0}
                    onClick={requestOtp}
                    style={{
                      background: 'none',
                      border: 'none',
                      color: resendCooldown > 0 ? '#94A3B8' : 'var(--color-logo-blue, #01358B)',
                      fontWeight: 700,
                      cursor: resendCooldown > 0 ? 'not-allowed' : 'pointer',
                      padding: 0,
                    }}
                  >
                    {resendCooldown > 0 ? `Resend OTP in ${resendCooldown}s` : 'Resend OTP'}
                  </button>
                </div>
              </form>
            )}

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
          </div>
        )}
      </div>
    </div>
  );
}
