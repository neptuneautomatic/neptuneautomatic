'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { PageElement, ElementStyle } from './builderTypes';

interface ElementRendererProps {
  element: PageElement;
  isEditing?: boolean;
  isSelected?: boolean;
  onSelect?: () => void;
  onMoveUp?: () => void;
  onMoveDown?: () => void;
  onDuplicate?: () => void;
  onDelete?: () => void;
}

export function compileInlineStyles(style: ElementStyle = {}): React.CSSProperties {
  const css: React.CSSProperties = {};

  if (style.fontSize) css.fontSize = style.fontSize;
  if (style.fontWeight) css.fontWeight = style.fontWeight as any;
  if (style.textAlign) css.textAlign = style.textAlign;
  if (style.textColor) css.color = style.textColor;
  if (style.lineHeight) css.lineHeight = style.lineHeight;
  if (style.letterSpacing) css.letterSpacing = style.letterSpacing;

  if (style.backgroundColor) css.backgroundColor = style.backgroundColor;
  if (style.backgroundGradient) css.background = style.backgroundGradient;

  if (style.paddingTop) css.paddingTop = style.paddingTop;
  if (style.paddingRight) css.paddingRight = style.paddingRight;
  if (style.paddingBottom) css.paddingBottom = style.paddingBottom;
  if (style.paddingLeft) css.paddingLeft = style.paddingLeft;

  if (style.marginTop) css.marginTop = style.marginTop;
  if (style.marginRight) css.marginRight = style.marginRight;
  if (style.marginBottom) css.marginBottom = style.marginBottom;
  if (style.marginLeft) css.marginLeft = style.marginLeft;

  if (style.borderWidth) css.borderWidth = style.borderWidth;
  if (style.borderStyle) css.borderStyle = style.borderStyle;
  if (style.borderColor) css.borderColor = style.borderColor;
  if (style.borderRadius) css.borderRadius = style.borderRadius;
  if (style.boxShadow) css.boxShadow = style.boxShadow;

  if (style.maxWidth) css.maxWidth = style.maxWidth;
  if (style.minHeight) css.minHeight = style.minHeight;

  return css;
}

export default function ElementRenderer({
  element,
  isEditing = false,
  isSelected = false,
  onSelect,
  onMoveUp,
  onMoveDown,
  onDuplicate,
  onDelete,
}: ElementRendererProps) {
  const { type, content, style, cssClass, isVisible = true } = element;

  // Active state for Accordions
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);

  // Form submission state
  const [formSubmitting, setFormSubmitting] = useState(false);
  const [formSuccess, setFormSuccess] = useState(false);
  const [formError, setFormError] = useState('');
  const [formState, setFormState] = useState({
    name: '',
    email: '',
    phone: '',
    company: '',
    subject: content?.heading || 'Website Product Enquiry',
    message: '',
  });

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isEditing) {
      alert('Form submission is in interactive preview mode. In live view, this dispatches real leads and dual email notifications!');
      return;
    }

    setFormSubmitting(true);
    setFormError('');

    try {
      const res = await fetch('/api/forms/submit/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          formSlug: content.formSlug || 'product-enquiry',
          ...formState,
          sourcePage: typeof window !== 'undefined' ? window.location.pathname : '/',
        }),
      });

      const data = await res.json();
      if (res.ok) {
        setFormSuccess(true);
      } else {
        setFormError(data.error || 'Failed to submit enquiry');
      }
    } catch {
      setFormError('Network communication error. Please try again.');
    } finally {
      setFormSubmitting(false);
    }
  };

  const inlineCss = compileInlineStyles(style);

  // Render Widget Content
  const renderWidgetContent = () => {
    switch (type) {
      case 'heading': {
        const Tag = (content.tag || 'h2') as keyof JSX.IntrinsicElements;
        return (
          <Tag
            className={cssClass}
            style={{
              margin: 0,
              fontSize: style.fontSize || '2rem',
              fontWeight: style.fontWeight || '800',
              color: style.textColor || '#0A1128',
              textAlign: style.textAlign || 'left',
              lineHeight: style.lineHeight || 1.25,
              ...inlineCss,
            }}
          >
            {content.text || 'Heading Text'}
          </Tag>
        );
      }

      case 'text':
        return (
          <div
            className={`prose ${cssClass || ''}`}
            style={{
              fontSize: style.fontSize || '1rem',
              color: style.textColor || '#475569',
              lineHeight: style.lineHeight || 1.7,
              textAlign: style.textAlign || 'left',
              ...inlineCss,
            }}
            dangerouslySetInnerHTML={{ __html: content.html || content.text || '' }}
          />
        );

      case 'button': {
        const isAccent = content.variant === 'accent';
        const isOutline = content.variant === 'outline';
        const defaultBg = isAccent ? '#D32628' : isOutline ? 'transparent' : '#01358B';
        const defaultColor = isOutline ? '#01358B' : '#FFFFFF';
        const defaultBorder = isOutline ? '2px solid #01358B' : 'none';

        const buttonStyle: React.CSSProperties = {
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '8px',
          textDecoration: 'none',
          cursor: 'pointer',
          backgroundColor: style.backgroundColor || defaultBg,
          color: style.textColor || defaultColor,
          border: style.borderWidth ? `${style.borderWidth} ${style.borderStyle || 'solid'} ${style.borderColor || '#01358B'}` : defaultBorder,
          padding: `${style.paddingTop || '12px'} ${style.paddingRight || '24px'} ${style.paddingBottom || '12px'} ${style.paddingLeft || '24px'}`,
          borderRadius: style.borderRadius || '6px',
          fontSize: style.fontSize || '0.95rem',
          fontWeight: style.fontWeight || '700',
          boxShadow: style.boxShadow || '0 4px 14px rgba(0,0,0,0.1)',
          transition: 'all 0.2s ease',
        };

        if (isEditing) {
          return (
            <div style={{ textAlign: style.textAlign || 'left', margin: `${style.marginTop || '0px'} 0 ${style.marginBottom || '0px'} 0` }}>
              <span style={buttonStyle} className={cssClass}>
                {content.label || 'Action Button'} &rarr;
              </span>
            </div>
          );
        }

        return (
          <div style={{ textAlign: style.textAlign || 'left', margin: `${style.marginTop || '0px'} 0 ${style.marginBottom || '0px'} 0` }}>
            <Link
              href={content.url || '#'}
              target={content.target || '_self'}
              style={buttonStyle}
              className={cssClass}
            >
              {content.label || 'Action Button'} &rarr;
            </Link>
          </div>
        );
      }

      case 'image':
        return (
          <div style={{ textAlign: style.textAlign || 'left', margin: `${style.marginTop || '0'} 0 ${style.marginBottom || '0'} 0` }}>
            <img
              src={content.url || '/assets/images/boom-barrier.png'}
              alt={content.alt || 'Neptune Automatic'}
              className={cssClass}
              style={{
                display: 'block',
                width: '100%',
                maxWidth: style.maxWidth || '100%',
                height: 'auto',
                borderRadius: style.borderRadius || '8px',
                boxShadow: style.boxShadow || '0 4px 20px rgba(0,0,0,0.06)',
                objectFit: 'cover',
                ...inlineCss,
              }}
            />
            {content.caption && (
              <p style={{ fontSize: '0.8rem', color: '#64748B', marginTop: '6px', textAlign: style.textAlign || 'center' }}>
                {content.caption}
              </p>
            )}
          </div>
        );

      case 'hero':
        return (
          <div
            className={`hero-element-container ${cssClass || ''}`}
            style={{
              position: 'relative',
              borderRadius: style.borderRadius || '16px',
              overflow: 'hidden',
              minHeight: style.minHeight || '460px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: `${style.paddingTop || '60px'} ${style.paddingRight || '24px'} ${style.paddingBottom || '60px'} ${style.paddingLeft || '24px'}`,
              backgroundImage: `url(${content.backgroundImage || 'https://images.unsplash.com/photo-1590674899484-d5640e854abe?auto=format&fit=crop&w=1600&q=80'})`,
              backgroundSize: 'cover',
              backgroundPosition: 'center',
              color: style.textColor || '#FFFFFF',
              textAlign: (style.textAlign as any) || 'center',
              boxShadow: style.boxShadow || '0 20px 40px rgba(0,0,0,0.2)',
              marginTop: style.marginTop,
              marginBottom: style.marginBottom,
            }}
          >
            {/* Dark gradient overlay */}
            <div
              style={{
                position: 'absolute',
                top: 0,
                left: 0,
                right: 0,
                bottom: 0,
                backgroundColor: '#0A1128',
                opacity: content.overlayOpacity !== undefined ? content.overlayOpacity : 0.75,
                zIndex: 1,
              }}
            />

            <div style={{ position: 'relative', zIndex: 2, maxWidth: '850px', margin: '0 auto' }}>
              {content.badge && (
                <div style={{
                  display: 'inline-block',
                  backgroundColor: '#D32628',
                  color: '#FFFFFF',
                  fontWeight: 800,
                  fontSize: '0.75rem',
                  letterSpacing: '0.1em',
                  textTransform: 'uppercase',
                  padding: '4px 14px',
                  borderRadius: '9999px',
                  marginBottom: '1rem',
                }}>
                  <span dangerouslySetInnerHTML={{ __html: content.badge }} />
                </div>
              )}

              <h1 style={{
                fontSize: style.fontSize || '2.5rem',
                fontWeight: 900,
                color: '#FFFFFF',
                lineHeight: 1.2,
                margin: '0 0 1rem 0',
                textShadow: '0 2px 10px rgba(0,0,0,0.5)',
              }}>
                {content.heading || 'Hero Title Text'}
              </h1>

              {content.subheading && (
                <p style={{
                  fontSize: '1.1rem',
                  lineHeight: 1.6,
                  color: '#E2E8F0',
                  margin: '0 auto 2rem auto',
                  maxWidth: '720px',
                }}>
                  {content.subheading}
                </p>
              )}

              <div style={{ display: 'flex', gap: '1rem', justifyContent: (style.textAlign === 'left' ? 'flex-start' : style.textAlign === 'right' ? 'flex-end' : 'center'), flexWrap: 'wrap' }}>
                {content.primaryBtnText && (
                  <Link
                    href={content.primaryBtnUrl || '/contact'}
                    style={{
                      display: 'inline-block',
                      backgroundColor: '#01358B',
                      color: '#FFFFFF',
                      fontWeight: 700,
                      padding: '12px 28px',
                      borderRadius: '6px',
                      textDecoration: 'none',
                      fontSize: '0.95rem',
                      boxShadow: '0 4px 14px rgba(1, 53, 139, 0.4)',
                    }}
                  >
                    {content.primaryBtnText} &rarr;
                  </Link>
                )}

                {content.secondaryBtnText && (
                  <Link
                    href={content.secondaryBtnUrl || '/contact'}
                    style={{
                      display: 'inline-block',
                      backgroundColor: 'rgba(255,255,255,0.12)',
                      border: '1px solid rgba(255,255,255,0.3)',
                      color: '#FFFFFF',
                      fontWeight: 700,
                      padding: '12px 28px',
                      borderRadius: '6px',
                      textDecoration: 'none',
                      fontSize: '0.95rem',
                      backdropFilter: 'blur(4px)',
                    }}
                  >
                    {content.secondaryBtnText}
                  </Link>
                )}
              </div>
            </div>
          </div>
        );

      case 'feature_card':
        return (
          <div
            className={`feature-card ${cssClass || ''}`}
            style={{
              backgroundColor: style.backgroundColor || '#FFFFFF',
              borderRadius: style.borderRadius || '12px',
              padding: `${style.paddingTop || '28px'} ${style.paddingRight || '24px'} ${style.paddingBottom || '28px'} ${style.paddingLeft || '24px'}`,
              border: `${style.borderWidth || '1px'} ${style.borderStyle || 'solid'} ${style.borderColor || '#E2E8F0'}`,
              boxShadow: style.boxShadow || '0 4px 20px rgba(0,0,0,0.04)',
              textAlign: (style.textAlign as any) || 'left',
              marginTop: style.marginTop,
              marginBottom: style.marginBottom,
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
              height: '100%',
              ...inlineCss,
            }}
          >
            <div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem' }}>
                <div style={{ fontSize: '2rem' }}>{content.icon || '🛡️'}</div>
                {content.badge && (
                  <span style={{
                    fontSize: '0.72rem',
                    fontWeight: 700,
                    textTransform: 'uppercase',
                    letterSpacing: '0.06em',
                    backgroundColor: '#EFF6FF',
                    color: '#01358B',
                    padding: '3px 8px',
                    borderRadius: '4px',
                  }}>
                    {content.badge}
                  </span>
                )}
              </div>

              <h3 style={{
                fontSize: '1.25rem',
                fontWeight: 800,
                color: '#0A1128',
                margin: '0 0 0.5rem 0',
                lineHeight: 1.3,
              }}>
                {content.title || 'Feature Card Title'}
              </h3>

              <p style={{
                fontSize: '0.92rem',
                color: '#475569',
                lineHeight: 1.6,
                margin: '0 0 1.25rem 0',
              }}>
                {content.description || 'Feature card description goes here.'}
              </p>
            </div>

            {content.linkText && (
              <Link
                href={content.linkUrl || '#'}
                style={{
                  color: '#01358B',
                  fontWeight: 700,
                  fontSize: '0.88rem',
                  textDecoration: 'none',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '4px',
                }}
              >
                {content.linkText}
              </Link>
            )}
          </div>
        );

      case 'cards_grid':
        return (
          <div
            className={`cards-grid ${cssClass || ''}`}
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
              gap: '1.5rem',
              marginTop: style.marginTop || '1rem',
              marginBottom: style.marginBottom || '1rem',
            }}
          >
            {(content.cards || []).map((card: any, idx: number) => (
              <div
                key={idx}
                style={{
                  backgroundColor: '#FFFFFF',
                  borderRadius: '12px',
                  padding: '24px',
                  border: '1px solid #E2E8F0',
                  boxShadow: '0 4px 15px rgba(0,0,0,0.04)',
                }}
              >
                <div style={{ fontSize: '2rem', marginBottom: '12px' }}>{card.icon || '⚡'}</div>
                <h4 style={{ fontSize: '1.1rem', fontWeight: 800, color: '#0A1128', margin: '0 0 8px 0' }}>
                  {card.title}
                </h4>
                <p style={{ fontSize: '0.88rem', color: '#475569', lineHeight: 1.6, margin: '0 0 12px 0' }}>
                  {card.description}
                </p>
                {card.link && (
                  <Link
                    href={card.link}
                    style={{ color: '#01358B', fontWeight: 700, fontSize: '0.85rem', textDecoration: 'none' }}
                  >
                    Learn More &rarr;
                  </Link>
                )}
              </div>
            ))}
          </div>
        );

      case 'form':
        return (
          <div
            className={`lead-form-widget ${cssClass || ''}`}
            style={{
              backgroundColor: style.backgroundColor || '#FFFFFF',
              borderRadius: style.borderRadius || '12px',
              padding: `${style.paddingTop || '32px'} ${style.paddingRight || '28px'} ${style.paddingBottom || '32px'} ${style.paddingLeft || '28px'}`,
              border: `${style.borderWidth || '1px'} ${style.borderStyle || 'solid'} ${style.borderColor || '#E2E8F0'}`,
              boxShadow: style.boxShadow || '0 10px 30px rgba(0,0,0,0.06)',
              marginTop: style.marginTop,
              marginBottom: style.marginBottom,
              ...inlineCss,
            }}
          >
            <div style={{ marginBottom: '1.5rem' }}>
              <span style={{
                display: 'inline-block',
                backgroundColor: '#D32628',
                color: '#FFFFFF',
                fontWeight: 800,
                fontSize: '0.72rem',
                letterSpacing: '0.08em',
                textTransform: 'uppercase',
                padding: '3px 8px',
                borderRadius: '4px',
                marginBottom: '8px',
              }}>
                Instant Technical Quote
              </span>
              <h3 style={{ fontSize: '1.4rem', fontWeight: 800, color: '#0A1128', margin: '0 0 6px 0' }}>
                {content.heading || 'Request Official Commercial Quotation'}
              </h3>
              {content.subheading && (
                <p style={{ fontSize: '0.85rem', color: '#64748B', margin: 0, lineHeight: 1.5 }}>
                  {content.subheading}
                </p>
              )}
            </div>

            {formSuccess ? (
              <div style={{
                padding: '1.5rem',
                backgroundColor: '#DCFCE7',
                border: '1px solid #86EFAC',
                borderRadius: '8px',
                textAlign: 'center',
                color: '#15803D',
              }}>
                <div style={{ fontSize: '2rem', marginBottom: '8px' }}>✓</div>
                <h4 style={{ margin: '0 0 6px 0', fontSize: '1.1rem', fontWeight: 800 }}>
                  Quotation Request Dispatched!
                </h4>
                <p style={{ margin: 0, fontSize: '0.85rem', color: '#166534', lineHeight: 1.5 }}>
                  {content.successMessage || 'Thank you! Your quotation request has been routed to our systems engineering team.'}
                </p>
                <p style={{ margin: '8px 0 0 0', fontSize: '0.78rem', color: '#166534' }}>
                  A confirmation receipt has also been dispatched to your email address from <strong>connect@neptuneautomatic.com</strong>.
                </p>
                <button
                  type="button"
                  onClick={() => setFormSuccess(false)}
                  style={{
                    marginTop: '1rem',
                    background: '#15803D',
                    color: '#fff',
                    border: 'none',
                    borderRadius: '6px',
                    padding: '8px 16px',
                    fontWeight: 700,
                    fontSize: '0.82rem',
                    cursor: 'pointer',
                  }}
                >
                  Submit Another Enquiry
                </button>
              </div>
            ) : (
              <form onSubmit={handleFormSubmit}>
                {formError && (
                  <div style={{
                    padding: '0.6rem 0.8rem',
                    borderRadius: '6px',
                    backgroundColor: '#FEE2E2',
                    color: '#B91C1C',
                    fontSize: '0.82rem',
                    marginBottom: '1rem',
                  }}>
                    {formError}
                  </div>
                )}

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginBottom: '0.75rem' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#374151', marginBottom: '4px' }}>
                      Full Name *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Rajesh Kumar"
                      value={formState.name}
                      onChange={(e) => setFormState({ ...formState, name: e.target.value })}
                      style={{ width: '100%', padding: '9px 12px', borderRadius: '6px', border: '1px solid #D1D5DB', fontSize: '0.88rem' }}
                    />
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#374151', marginBottom: '4px' }}>
                      Work Email *
                    </label>
                    <input
                      type="email"
                      required
                      placeholder="e.g. rajesh@company.com"
                      value={formState.email}
                      onChange={(e) => setFormState({ ...formState, email: e.target.value })}
                      style={{ width: '100%', padding: '9px 12px', borderRadius: '6px', border: '1px solid #D1D5DB', fontSize: '0.88rem' }}
                    />
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginBottom: '0.75rem' }}>
                  <div>
                    <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#374151', marginBottom: '4px' }}>
                      Contact Phone *
                    </label>
                    <input
                      type="tel"
                      required
                      placeholder="+91 98765 43210"
                      value={formState.phone}
                      onChange={(e) => setFormState({ ...formState, phone: e.target.value })}
                      style={{ width: '100%', padding: '9px 12px', borderRadius: '6px', border: '1px solid #D1D5DB', fontSize: '0.88rem' }}
                    />
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#374151', marginBottom: '4px' }}>
                      Company / Organization
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. DLF Cybercity"
                      value={formState.company}
                      onChange={(e) => setFormState({ ...formState, company: e.target.value })}
                      style={{ width: '100%', padding: '9px 12px', borderRadius: '6px', border: '1px solid #D1D5DB', fontSize: '0.88rem' }}
                    />
                  </div>
                </div>

                <div style={{ marginBottom: '0.75rem' }}>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#374151', marginBottom: '4px' }}>
                    Project Requirements / Message
                  </label>
                  <textarea
                    rows={3}
                    placeholder="Describe your site specifications, lane widths, or expected throughput..."
                    value={formState.message}
                    onChange={(e) => setFormState({ ...formState, message: e.target.value })}
                    style={{ width: '100%', padding: '9px 12px', borderRadius: '6px', border: '1px solid #D1D5DB', fontSize: '0.88rem', resize: 'vertical' }}
                  />
                </div>

                <button
                  type="submit"
                  disabled={formSubmitting}
                  style={{
                    width: '100%',
                    backgroundColor: '#01358B',
                    color: '#FFFFFF',
                    border: 'none',
                    borderRadius: '6px',
                    padding: '12px',
                    fontWeight: 700,
                    fontSize: '0.95rem',
                    cursor: 'pointer',
                    boxShadow: '0 4px 14px rgba(1, 53, 139, 0.3)',
                  }}
                >
                  {formSubmitting ? 'Routing to Engineering Team...' : `${content.buttonText || 'Submit Quotation Request'} →`}
                </button>
              </form>
            )}
          </div>
        );

      case 'faq':
        return (
          <div
            className={`faq-accordion ${cssClass || ''}`}
            style={{
              marginTop: style.marginTop || '1rem',
              marginBottom: style.marginBottom || '1rem',
            }}
          >
            {(content.items || []).map((item: any, idx: number) => {
              const isOpen = openFaqIndex === idx;
              return (
                <div
                  key={idx}
                  style={{
                    border: '1px solid #E2E8F0',
                    borderRadius: '8px',
                    marginBottom: '8px',
                    overflow: 'hidden',
                    backgroundColor: '#FFFFFF',
                  }}
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                    style={{
                      width: '100%',
                      padding: '14px 18px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      backgroundColor: isOpen ? '#F8FAFC' : '#FFFFFF',
                      border: 'none',
                      textAlign: 'left',
                      cursor: 'pointer',
                      fontWeight: 700,
                      color: isOpen ? '#01358B' : '#0F172A',
                      fontSize: '0.95rem',
                    }}
                  >
                    <span>{item.q}</span>
                    <span style={{ fontSize: '1.2rem', transform: isOpen ? 'rotate(180deg)' : 'none', transition: 'transform 0.2s' }}>
                      ▾
                    </span>
                  </button>

                  {isOpen && (
                    <div style={{
                      padding: '14px 18px',
                      backgroundColor: '#FFFFFF',
                      borderTop: '1px solid #F1F5F9',
                      fontSize: '0.88rem',
                      color: '#475569',
                      lineHeight: 1.65,
                    }}>
                      {item.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        );

      case 'video':
        return (
          <div
            className={`video-widget ${cssClass || ''}`}
            style={{
              position: 'relative',
              paddingBottom: '56.25%',
              height: 0,
              overflow: 'hidden',
              borderRadius: style.borderRadius || '12px',
              boxShadow: style.boxShadow || '0 10px 25px rgba(0,0,0,0.1)',
              marginTop: style.marginTop,
              marginBottom: style.marginBottom,
            }}
          >
            <iframe
              src={content.videoUrl || 'https://www.youtube.com/embed/dQw4w9WgXcQ'}
              title={content.title || 'Neptune Video'}
              style={{
                position: 'absolute',
                top: 0,
                left: 0,
                width: '100%',
                height: '100%',
                border: 'none',
              }}
              allowFullScreen
            />
          </div>
        );

      case 'divider':
        return (
          <hr
            className={cssClass}
            style={{
              border: 'none',
              borderTop: `${style.borderWidth || '1px'} ${style.borderStyle || 'solid'} ${style.borderColor || '#E2E8F0'}`,
              marginTop: style.marginTop || '24px',
              marginBottom: style.marginBottom || '24px',
              width: style.maxWidth || '100%',
            }}
          />
        );

      case 'spacer':
        return <div style={{ height: style.minHeight || '40px' }} className={cssClass} />;

      case 'html':
        return (
          <div
            className={cssClass}
            style={inlineCss}
            dangerouslySetInnerHTML={{ __html: content.code || '' }}
          />
        );

      default:
        return <div>Unknown element type: {type}</div>;
    }
  };

  // If in Public Frontend Mode: Return raw rendered element
  if (!isEditing) {
    if (!isVisible) return null;
    return renderWidgetContent();
  }

  // If in Visual Studio Builder Mode: Add Elementor Hover / Selected Box & Toolbar
  return (
    <div
      onClick={(e) => {
        e.stopPropagation();
        onSelect?.();
      }}
      style={{
        position: 'relative',
        outline: isSelected ? '2px solid #2563EB' : '1px dashed rgba(37, 99, 235, 0.25)',
        outlineOffset: '2px',
        borderRadius: '4px',
        margin: '4px 0',
        cursor: 'pointer',
        transition: 'outline 0.15s ease',
      }}
      className="visual-builder-element"
    >
      {/* Selected Element Toolbar */}
      {isSelected && (
        <div
          style={{
            position: 'absolute',
            top: '-26px',
            right: '4px',
            backgroundColor: '#2563EB',
            color: '#FFFFFF',
            borderRadius: '4px 4px 0 0',
            padding: '2px 8px',
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            fontSize: '0.7rem',
            fontWeight: 700,
            zIndex: 30,
            boxShadow: '0 2px 6px rgba(0,0,0,0.15)',
          }}
          onClick={(e) => e.stopPropagation()}
        >
          <span style={{ textTransform: 'uppercase', letterSpacing: '0.05em' }}>
            {type.replace('_', ' ')}
          </span>
          <button
            type="button"
            title="Move Up"
            onClick={onMoveUp}
            style={{ background: 'none', border: 'none', color: '#fff', cursor: 'pointer', padding: '0 2px' }}
          >
            ▲
          </button>
          <button
            type="button"
            title="Move Down"
            onClick={onMoveDown}
            style={{ background: 'none', border: 'none', color: '#fff', cursor: 'pointer', padding: '0 2px' }}
          >
            ▼
          </button>
          <button
            type="button"
            title="Duplicate Element"
            onClick={onDuplicate}
            style={{ background: 'none', border: 'none', color: '#fff', cursor: 'pointer', padding: '0 2px' }}
          >
            ⧉
          </button>
          <button
            type="button"
            title="Delete Element"
            onClick={onDelete}
            style={{ background: 'none', border: 'none', color: '#FCA5A5', cursor: 'pointer', padding: '0 2px' }}
          >
            ✕
          </button>
        </div>
      )}

      {renderWidgetContent()}
    </div>
  );
}
