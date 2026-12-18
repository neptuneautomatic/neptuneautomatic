'use client';

import React, { useEffect } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { THANK_YOU_CONFIGS } from '@/data/thankYouConfigs';

export default function ThankYouView({ type }: { type: string }) {
  const searchParams = useSearchParams();
  const config = THANK_YOU_CONFIGS[type] || THANK_YOU_CONFIGS.enquiry;

  const refId = searchParams.get('ref') || '';
  const product = searchParams.get('product') || searchParams.get('event') || searchParams.get('role') || '';
  const rawDownloadUrl = searchParams.get('download') || '';
  const downloadUrl = rawDownloadUrl.startsWith('/') ? rawDownloadUrl : '';
  const hasUploadedDatasheet = config.type === 'datasheet' && Boolean(downloadUrl);

  const displayTitle = hasUploadedDatasheet
    ? 'Thank You — Your Technical Datasheet Is Ready'
    : config.title;
  const displaySubtitle = hasUploadedDatasheet
    ? 'Your email has been verified and your technical datasheet PDF download has started. You can also re-download it below anytime.'
    : config.subtitle;
  const displayNextSteps = hasUploadedDatasheet
    ? [
        'Your technical datasheet PDF download has been initiated automatically.',
        'Use the download button above if your browser blocked the automatic download.',
        'Our engineering desk is available at +91 8010 807 000 for site sizing or tender support.',
      ]
    : config.nextSteps;

  useEffect(() => {
    if (typeof window === 'undefined') return;

    if (typeof (window as any).naplTrack === 'function') {
      (window as any).naplTrack('conversion', {
        conversionType: config.leadCategory,
        formType: config.type,
        referenceId: refId || undefined,
        product: product || undefined,
        pagePath: window.location.pathname,
      });
    }

    if (Array.isArray((window as any).dataLayer)) {
      (window as any).dataLayer.push({
        event: 'lead_conversion_thank_you',
        form_type: config.type,
        lead_category: config.leadCategory,
        reference_id: refId || '',
        product_focus: product || '',
      });
    }
  }, [config.type, config.leadCategory, refId, product]);

  return (
    <div className="thank-you-page" style={{ paddingTop: '140px', paddingBottom: '90px' }}>
      <div className="layout-container">
        <div
          style={{
            maxWidth: '760px',
            margin: '0 auto',
            background: '#FFFFFF',
            border: '1px solid #E2E8F0',
            borderRadius: '16px',
            boxShadow: '0 14px 40px rgba(1, 53, 139, 0.08)',
            overflow: 'hidden',
          }}
        >
          <div
            style={{
              background: 'linear-gradient(135deg, #062179 0%, #2d50a1 60%, #385aa4 100%)',
              color: '#FFFFFF',
              padding: '2.75rem 2rem',
              textAlign: 'center',
            }}
          >
            <div
              style={{
                width: '64px',
                height: '64px',
                borderRadius: '50%',
                background: 'rgba(16, 185, 129, 0.2)',
                border: '2px solid #34D399',
                color: '#34D399',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: '1rem',
              }}
            >
              <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.8">
                <polyline points="20 6 9 17 4 12" />
              </svg>
            </div>
            <div
              style={{
                display: 'inline-block',
                background: 'rgba(86, 172, 221, 0.2)',
                border: '1px solid rgba(86, 172, 221, 0.45)',
                color: '#7DD3FC',
                fontSize: '0.75rem',
                fontWeight: 800,
                textTransform: 'uppercase',
                letterSpacing: '0.08em',
                padding: '0.3rem 0.85rem',
                borderRadius: '9999px',
                marginBottom: '0.9rem',
              }}
            >
              {config.badge}
            </div>
            <h1
              className="force-white-heading"
              style={{
                fontFamily: "'IBM Plex Sans', sans-serif",
                fontSize: 'var(--site-h1-size)',
                fontWeight: 800,
                color: '#FFFFFF',
                WebkitTextFillColor: '#FFFFFF',
                margin: '0 0 0.75rem 0',
                lineHeight: 1.2,
              }}
            >
              {displayTitle}
            </h1>
            <p
              style={{
                fontSize: '1rem',
                color: '#E2E8F0',
                maxWidth: '580px',
                margin: '0 auto',
                letterSpacing: 'var(--cds-body-02-letter-spacing, 0)',
                lineHeight: 'var(--cds-body-02-line-height, 1.5)',
              }}
            >
              {displaySubtitle}
            </p>
          </div>

          <div style={{ padding: '2.25rem 2rem' }}>
            {(refId || product) && (
              <div
                style={{
                  background: '#F8FAFC',
                  border: '1px solid #CBD5E1',
                  borderRadius: '10px',
                  padding: '1rem 1.25rem',
                  marginBottom: '1.75rem',
                  display: 'flex',
                  flexWrap: 'wrap',
                  justifyContent: 'space-between',
                  gap: '0.75rem',
                  fontSize: '0.9rem',
                }}
              >
                {product && (
                  <div>
                    <span style={{ color: '#64748B', fontWeight: 600 }}>Reference Focus: </span>
                    <strong style={{ color: '#0F172A' }}>{product}</strong>
                  </div>
                )}
                {refId && (
                  <div>
                    <span style={{ color: '#64748B', fontWeight: 600 }}>Reference ID: </span>
                    <strong style={{ color: '#01358B', fontFamily: 'monospace' }}>{refId}</strong>
                  </div>
                )}
              </div>
            )}

            {config.type === 'datasheet' && hasUploadedDatasheet && (
              <div
                style={{
                  background: '#ECFDF5',
                  border: '1px solid #A7F3D0',
                  borderRadius: '10px',
                  padding: '1.15rem 1.25rem',
                  marginBottom: '1.75rem',
                  display: 'flex',
                  flexWrap: 'wrap',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '1rem',
                }}
              >
                <div style={{ fontSize: '0.9rem', color: '#065F46', fontWeight: 600, lineHeight: 1.5 }}>
                  Your verified technical datasheet PDF is ready for immediate download.
                </div>
                <a
                  href={downloadUrl}
                  download={`${(product || 'Datasheet').replace(/[^a-z0-9-_]+/gi, '_')}_Datasheet.pdf`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-primary"
                  style={{ whiteSpace: 'nowrap' }}
                >
                  <span>Download Datasheet (PDF)</span>
                </a>
              </div>
            )}

            {config.type === 'datasheet' && !hasUploadedDatasheet && (
              <div
                style={{
                  background: '#FFFBEB',
                  border: '1px solid #FDE68A',
                  borderRadius: '10px',
                  padding: '1.15rem 1.25rem',
                  marginBottom: '1.75rem',
                  fontSize: '0.9rem',
                  color: '#92400E',
                  fontWeight: 600,
                  lineHeight: 1.55,
                }}
              >
                Our team will share the technical datasheet soon to your verified email.
              </div>
            )}

            <h2
              style={{
                fontFamily: "'IBM Plex Sans', sans-serif",
                fontSize: '1.1rem',
                fontWeight: 800,
                color: '#01358B',
                marginBottom: '0.85rem',
              }}
            >
              What Happens Next
            </h2>
            <ul
              style={{
                listStyle: 'none',
                padding: 0,
                margin: '0 0 2rem 0',
                display: 'flex',
                flexDirection: 'column',
                gap: '0.7rem',
              }}
            >
              {displayNextSteps.map((step, idx) => (
                <li
                  key={idx}
                  style={{
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: '0.65rem',
                    fontSize: '0.92rem',
                    color: '#334155',
                    lineHeight: 1.55,
                  }}
                >
                  <span
                    style={{
                      width: '22px',
                      height: '22px',
                      borderRadius: '50%',
                      background: '#EFF6FF',
                      color: '#01358B',
                      fontWeight: 800,
                      fontSize: '0.75rem',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                      marginTop: '2px',
                    }}
                  >
                    {idx + 1}
                  </span>
                  <span>{step}</span>
                </li>
              ))}
            </ul>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.85rem', justifyContent: 'center' }}>
              <Link href={config.primaryCta.href} className="btn btn-primary">
                <span>{config.primaryCta.label}</span>
              </Link>
              <Link href={config.secondaryCta.href} className="btn btn-outline">
                <span>{config.secondaryCta.label}</span>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
