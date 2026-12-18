'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { BuilderDevice, PageElement, ElementStyle } from './builderTypes';
import { sanitizeCmsHtml } from '@/lib/security/sanitizeHtml';
import DynamicFormRenderer from '@/components/forms/DynamicFormRenderer';
import DynamicWidgetDataView from './DynamicWidgetDataView';
import { useModal } from '@/context/ModalContext';

interface ElementRendererProps {
  element: PageElement;
  isEditing?: boolean;
  isSelected?: boolean;
  previewDevice?: BuilderDevice;
  onSelect?: () => void;
  onUpdateContent?: (patch: Record<string, any>) => void;
  onMoveUp?: () => void;
  onMoveDown?: () => void;
  onDuplicate?: () => void;
  onCopy?: () => void;
  onDelete?: () => void;
}

export function compileInlineStyles(
  style: ElementStyle = {},
  previewDevice?: BuilderDevice
): React.CSSProperties {
  const responsivePatch =
    previewDevice === 'tablet'
      ? style.responsive?.tablet || {}
      : previewDevice === 'mobile'
        ? style.responsive?.mobile || {}
        : {};

  const merged: Record<string, any> = { ...style, ...responsivePatch };
  const css: React.CSSProperties = {};

  if (merged.fontSize) css.fontSize = merged.fontSize;
  if (merged.fontWeight) css.fontWeight = merged.fontWeight as any;
  if (merged.fontFamily) css.fontFamily = merged.fontFamily;
  if (merged.textAlign) css.textAlign = merged.textAlign;
  if (merged.textColor) css.color = merged.textColor;
  if (merged.lineHeight) css.lineHeight = merged.lineHeight;
  if (merged.letterSpacing) css.letterSpacing = merged.letterSpacing;

  if (merged.backgroundColor) css.backgroundColor = merged.backgroundColor;
  if (merged.backgroundGradient) css.background = merged.backgroundGradient;
  if (merged.backgroundImage) {
    css.backgroundImage = `url(${merged.backgroundImage})`;
    css.backgroundSize = 'cover';
    css.backgroundPosition = 'center';
  }
  if (merged.opacity !== undefined) css.opacity = Number(merged.opacity);
  if (merged.overflow) css.overflow = merged.overflow as any;

  if (merged.display) css.display = merged.display as any;
  if (merged.flexDirection) css.flexDirection = merged.flexDirection as any;
  if (merged.justifyContent) css.justifyContent = merged.justifyContent as any;
  if (merged.alignItems) css.alignItems = merged.alignItems as any;
  if (merged.flexWrap) css.flexWrap = merged.flexWrap as any;
  if (merged.gridTemplateColumns) css.gridTemplateColumns = merged.gridTemplateColumns;
  if (merged.gap) css.gap = merged.gap;
  if (merged.columnGap) css.columnGap = merged.columnGap;
  if (merged.rowGap) css.rowGap = merged.rowGap;

  if (merged.paddingTop) css.paddingTop = merged.paddingTop;
  if (merged.paddingRight) css.paddingRight = merged.paddingRight;
  if (merged.paddingBottom) css.paddingBottom = merged.paddingBottom;
  if (merged.paddingLeft) css.paddingLeft = merged.paddingLeft;

  if (merged.marginTop) css.marginTop = merged.marginTop;
  if (merged.marginRight) css.marginRight = merged.marginRight;
  if (merged.marginBottom) css.marginBottom = merged.marginBottom;
  if (merged.marginLeft) css.marginLeft = merged.marginLeft;

  if (merged.borderWidth) css.borderWidth = merged.borderWidth;
  if (merged.borderStyle) css.borderStyle = merged.borderStyle;
  if (merged.borderColor) css.borderColor = merged.borderColor;
  if (merged.borderRadius) css.borderRadius = merged.borderRadius;
  if (merged.boxShadow) css.boxShadow = merged.boxShadow;

  if (merged.width) css.width = merged.width;
  if (merged.maxWidth) css.maxWidth = merged.maxWidth;
  if (merged.minHeight) css.minHeight = merged.minHeight;
  if (merged.position && merged.position !== 'static') css.position = merged.position;
  if (merged.zIndex) css.zIndex = Number(merged.zIndex);
  if (merged.top) css.top = merged.top;
  if (merged.right) css.right = merged.right;
  if (merged.bottom) css.bottom = merged.bottom;
  if (merged.left) css.left = merged.left;
  if (merged.order) css.order = Number(merged.order);

  return css;
}

const DYNAMIC_DATA_TYPES = new Set([
  'posts_grid', 'posts_list', 'related_posts', 'blog_carousel', 'blog_category_listing',
  'product_grid', 'product_carousel', 'related_products', 'product_category', 'product_comparison',
  'event_listing', 'event_calendar', 'related_events',
  'logo_carousel', 'search_bar', 'nav_menu',
]);

export default function ElementRenderer({
  element,
  isEditing = false,
  isSelected = false,
  previewDevice = 'desktop',
  onSelect,
  onUpdateContent,
  onMoveUp,
  onMoveDown,
  onDuplicate,
  onCopy,
  onDelete,
}: ElementRendererProps) {
  const { openQuote, openDatasheet } = useModal();
  const { type, content = {}, style = {}, cssClass, cssId, isVisible = true } = element;

  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);
  const [activeTabIdx, setActiveTabIdx] = useState(0);
  const [carouselIdx, setCarouselIdx] = useState(0);
  const [lightboxImg, setLightboxImg] = useState<string | null>(null);
  const [inlineEditing, setInlineEditing] = useState(false);

  // Check device visibility during live preview or editing simulation
  const isDeviceHidden =
    (previewDevice === 'desktop' && style.hideOnDesktop) ||
    (previewDevice === 'tablet' && (style.hideOnTablet || style.responsive?.tablet?.hidden)) ||
    (previewDevice === 'mobile' && (style.hideOnMobile || style.responsive?.mobile?.hidden));

  if (!isEditing && (!isVisible || isDeviceHidden)) {
    return null;
  }

  const inlineCss = compileInlineStyles(style, isEditing ? previewDevice : undefined);

  const applyInlineFormat = (cmd: 'bold' | 'italic' | 'underline' | 'createLink') => {
    if (typeof document === 'undefined') return;
    if (cmd === 'createLink') {
      const url = prompt('Enter destination URL (e.g. /products or https://...)');
      if (url) document.execCommand('createLink', false, url);
    } else {
      document.execCommand(cmd, false);
    }
  };

  const renderWidgetContent = () => {
    if (DYNAMIC_DATA_TYPES.has(type)) {
      return (
        <DynamicWidgetDataView
          type={type}
          content={content}
          cssClass={cssClass}
          inlineCss={inlineCss}
          isEditing={isEditing}
        />
      );
    }

    switch (type) {
      case 'heading': {
        const Tag = (content.tag || 'h2') as keyof JSX.IntrinsicElements;
        if (isEditing && inlineEditing) {
          return (
            <div style={{ border: '1px solid #2563EB', borderRadius: 6, padding: 6, backgroundColor: '#fff' }} onClick={(e) => e.stopPropagation()}>
              <div style={{ display: 'flex', gap: 6, marginBottom: 4 }}>
                <span style={{ fontSize: '0.7rem', fontWeight: 700, color: '#2563EB' }}>Inline Heading Editor</span>
                <button type="button" onClick={() => setInlineEditing(false)} style={{ marginLeft: 'auto', fontSize: '0.7rem', border: '1px solid #CBD5E1', borderRadius: 4, padding: '1px 6px', cursor: 'pointer' }}>Done</button>
              </div>
              <input
                type="text"
                autoFocus
                value={content.text || ''}
                onChange={(e) => onUpdateContent?.({ text: e.target.value })}
                style={{ width: '100%', fontSize: style.fontSize || '1.75rem', fontWeight: 800, border: 'none', outline: 'none', color: style.textColor || '#0A1128' }}
              />
            </div>
          );
        }
        return (
          <Tag
            id={cssId || undefined}
            onDoubleClick={(e: React.MouseEvent) => {
              if (isEditing && onUpdateContent) {
                e.stopPropagation();
                setInlineEditing(true);
              }
            }}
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

      case 'text': {
        if (isEditing && inlineEditing) {
          return (
            <div style={{ border: '1px solid #2563EB', borderRadius: 6, padding: 8, backgroundColor: '#fff' }} onClick={(e) => e.stopPropagation()}>
              <div style={{ display: 'flex', gap: 6, marginBottom: 6, paddingBottom: 4, borderBottom: '1px solid #E2E8F0' }}>
                <button type="button" onMouseDown={(e) => { e.preventDefault(); applyInlineFormat('bold'); }} style={{ fontWeight: 800, fontSize: '0.75rem', padding: '2px 7px', border: '1px solid #CBD5E1', borderRadius: 4 }}>B</button>
                <button type="button" onMouseDown={(e) => { e.preventDefault(); applyInlineFormat('italic'); }} style={{ fontStyle: 'italic', fontSize: '0.75rem', padding: '2px 7px', border: '1px solid #CBD5E1', borderRadius: 4 }}>I</button>
                <button type="button" onMouseDown={(e) => { e.preventDefault(); applyInlineFormat('underline'); }} style={{ textDecoration: 'underline', fontSize: '0.75rem', padding: '2px 7px', border: '1px solid #CBD5E1', borderRadius: 4 }}>U</button>
                <button type="button" onMouseDown={(e) => { e.preventDefault(); applyInlineFormat('createLink'); }} style={{ fontSize: '0.75rem', padding: '2px 7px', border: '1px solid #CBD5E1', borderRadius: 4 }}>Link</button>
                <button type="button" onClick={() => setInlineEditing(false)} style={{ marginLeft: 'auto', fontSize: '0.72rem', fontWeight: 700, backgroundColor: '#01358b', color: '#fff', border: 'none', borderRadius: 4, padding: '2px 8px' }}>Done</button>
              </div>
              <div
                contentEditable
                suppressContentEditableWarning
                onBlur={(e) => onUpdateContent?.({ html: e.currentTarget.innerHTML })}
                dangerouslySetInnerHTML={{ __html: sanitizeCmsHtml(content.html || content.text || '') }}
                style={{ outline: 'none', minHeight: 60, fontSize: style.fontSize || '1rem', lineHeight: 1.65 }}
              />
            </div>
          );
        }
        return (
          <div
            id={cssId || undefined}
            onDoubleClick={(e) => {
              if (isEditing && onUpdateContent) {
                e.stopPropagation();
                setInlineEditing(true);
              }
            }}
            className={`prose ${cssClass || ''}`}
            style={{
              fontSize: style.fontSize || '1rem',
              color: style.textColor || '#475569',
              lineHeight: style.lineHeight || 1.7,
              textAlign: style.textAlign || 'left',
              ...inlineCss,
            }}
            dangerouslySetInnerHTML={{ __html: sanitizeCmsHtml(content.html || content.text || '') }}
          />
        );
      }

      case 'button': {
        const isAccent = content.variant === 'accent';
        const isOutline = content.variant === 'outline';
        const defaultBg = isAccent ? '#D32628' : isOutline ? 'transparent' : 'var(--vb-primary, #01358B)';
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
        const labelNode = (
          <>
            {content.icon && content.iconPosition !== 'right' && <span>{content.icon}</span>}
            <span>{content.label || 'Action Button'}</span>
            {content.icon && content.iconPosition === 'right' ? <span>{content.icon}</span> : <span>&rarr;</span>}
          </>
        );
        return (
          <div style={{ textAlign: style.textAlign || 'left', margin: `${style.marginTop || '0px'} 0 ${style.marginBottom || '0px'} 0` }}>
            {isEditing ? (
              <span style={buttonStyle} className={cssClass}>{labelNode}</span>
            ) : (
              <Link href={content.url || '#'} target={content.target || '_self'} style={buttonStyle} className={cssClass}>
                {labelNode}
              </Link>
            )}
          </div>
        );
      }

      case 'image':
      case 'product_image': {
        const imgUrl = content.url || '/assets/images/boom-barrier.png';
        const imgTag = (
          <img
            src={imgUrl}
            alt={content.alt || 'Neptune Automatic'}
            title={content.title || ''}
            loading={content.lazyLoad === false ? 'eager' : 'lazy'}
            onClick={() => {
              if (!isEditing && content.lightbox) setLightboxImg(imgUrl);
            }}
            className={cssClass}
            style={{
              display: 'block',
              width: style.width || '100%',
              maxWidth: style.maxWidth || '100%',
              aspectRatio: content.aspectRatio || undefined,
              height: 'auto',
              borderRadius: style.borderRadius || '8px',
              boxShadow: style.boxShadow || '0 4px 20px rgba(0,0,0,0.06)',
              objectFit: (content.objectFit as any) || 'cover',
              cursor: !isEditing && content.lightbox ? 'zoom-in' : undefined,
              ...inlineCss,
            }}
          />
        );
        return (
          <div style={{ textAlign: style.textAlign || 'left' }}>
            {content.linkUrl && !isEditing ? <Link href={content.linkUrl}>{imgTag}</Link> : imgTag}
            {content.caption && (
              <p style={{ fontSize: '0.8rem', color: '#64748B', marginTop: '6px', textAlign: style.textAlign || 'center' }}>
                {content.caption}
              </p>
            )}
          </div>
        );
      }

      case 'image_gallery':
      case 'product_gallery':
      case 'event_gallery': {
        const imgs: { url: string; alt?: string }[] = Array.isArray(content.images)
          ? content.images.map((x: any) => (typeof x === 'string' ? { url: x } : x))
          : [];
        return (
          <div className={cssClass} style={{ display: 'grid', gridTemplateColumns: `repeat(${content.columns || 3}, 1fr)`, gap: style.gap || '12px', ...inlineCss }}>
            {imgs.map((img, i) => (
              <img
                key={i}
                src={img.url}
                alt={img.alt || `Gallery ${i + 1}`}
                loading="lazy"
                onClick={() => !isEditing && setLightboxImg(img.url)}
                style={{ width: '100%', height: 180, objectFit: 'cover', borderRadius: style.borderRadius || '8px', cursor: isEditing ? 'default' : 'zoom-in' }}
              />
            ))}
          </div>
        );
      }

      case 'image_carousel': {
        const slides: { url: string; caption?: string }[] = Array.isArray(content.images) ? content.images : [];
        const current = slides[carouselIdx % Math.max(1, slides.length)];
        return (
          <div className={cssClass} style={{ position: 'relative', borderRadius: style.borderRadius || '12px', overflow: 'hidden', ...inlineCss }}>
            {current && <img src={current.url} alt={current.caption || ''} style={{ width: '100%', height: 320, objectFit: 'cover', display: 'block' }} />}
            {current?.caption && (
              <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, background: 'rgba(10,17,40,0.72)', color: '#fff', padding: '0.65rem 1rem', fontSize: '0.85rem' }}>
                {current.caption}
              </div>
            )}
            {slides.length > 1 && (
              <div style={{ position: 'absolute', top: '50%', left: 10, right: 10, display: 'flex', justifyContent: 'space-between', transform: 'translateY(-50%)' }}>
                <button type="button" onClick={() => setCarouselIdx((i) => (i - 1 + slides.length) % slides.length)} style={{ backgroundColor: 'rgba(255,255,255,0.85)', border: 'none', borderRadius: '50%', width: 32, height: 32, cursor: 'pointer', fontWeight: 800 }}>‹</button>
                <button type="button" onClick={() => setCarouselIdx((i) => (i + 1) % slides.length)} style={{ backgroundColor: 'rgba(255,255,255,0.85)', border: 'none', borderRadius: '50%', width: 32, height: 32, cursor: 'pointer', fontWeight: 800 }}>›</button>
              </div>
            )}
          </div>
        );
      }

      case 'icon':
        return (
          <div className={cssClass} style={{ textAlign: style.textAlign || 'center', ...inlineCss }}>
            <div style={{ fontSize: content.size || '36px' }}>{content.icon || '🛡️'}</div>
            {content.label && <div style={{ fontSize: '0.85rem', fontWeight: 700, marginTop: 4 }}>{content.label}</div>}
          </div>
        );

      case 'icon_box':
        return (
          <div className={cssClass} style={{ display: 'flex', gap: '0.9rem', alignItems: 'flex-start', ...inlineCss }}>
            <div style={{ fontSize: '1.85rem', flexShrink: 0 }}>{content.icon || '⚡'}</div>
            <div>
              <h4 style={{ margin: '0 0 0.3rem 0', fontSize: '1.05rem', fontWeight: 800, color: '#0A1128' }}>{content.heading || 'Icon Box Title'}</h4>
              <p style={{ margin: 0, fontSize: '0.88rem', color: '#475569', lineHeight: 1.55 }}>{content.text}</p>
            </div>
          </div>
        );

      case 'icon_list':
        return (
          <ul className={cssClass} style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: '0.45rem', ...inlineCss }}>
            {(content.items || []).map((item: string, i: number) => (
              <li key={i} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span style={{ color: '#15803D', fontWeight: 800 }}>✓</span>
                <span>{item}</span>
              </li>
            ))}
          </ul>
        );

      case 'star_rating': {
        const count = Math.min(5, Math.max(1, Number(content.rating || 5)));
        return (
          <div className={cssClass} style={{ display: 'flex', alignItems: 'center', gap: 6, ...inlineCss }}>
            <span>{'★'.repeat(count)}{'☆'.repeat(5 - count)}</span>
            {content.label && <span style={{ fontSize: '0.82rem', color: '#475569', fontWeight: 600 }}>{content.label}</span>}
          </div>
        );
      }

      case 'counter':
        return (
          <div className={cssClass} style={inlineCss}>
            <div style={{ fontSize: '2.2rem', fontWeight: 900, color: style.textColor || '#01358b' }}>
              {content.prefix || ''}{content.number || '5,000+'}{content.suffix || ''}
            </div>
            <div style={{ fontSize: '0.86rem', fontWeight: 700, color: '#475569', marginTop: 4 }}>{content.label || 'Installations'}</div>
          </div>
        );

      case 'progress_bar':
        return (
          <div className={cssClass} style={inlineCss}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', fontWeight: 700, marginBottom: 4 }}>
              <span>{content.label || 'Efficiency'}</span>
              <span>{content.percentage || 90}%</span>
            </div>
            <div style={{ height: 10, borderRadius: 999, backgroundColor: '#E2E8F0', overflow: 'hidden' }}>
              <div style={{ width: `${Math.min(100, Number(content.percentage || 90))}%`, height: '100%', backgroundColor: content.color || '#01358b' }} />
            </div>
          </div>
        );

      case 'google_maps':
        return (
          <iframe
            src={`https://www.google.com/maps?q=${encodeURIComponent(content.query || 'Neptune Automatic Noida')}&z=${content.zoom || 14}&output=embed`}
            style={{ width: '100%', height: content.height || '320px', border: 0, borderRadius: style.borderRadius || '12px' }}
            loading="lazy"
            title="Location Map"
          />
        );

      case 'social_icons':
        return (
          <div className={cssClass} style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap', ...inlineCss }}>
            {(content.links || []).map((l: any, i: number) => (
              <a key={i} href={isEditing ? '#' : l.url} target="_blank" rel="noreferrer" style={{ padding: '0.45rem 0.9rem', borderRadius: 6, backgroundColor: '#EFF6FF', color: '#01358b', fontWeight: 700, fontSize: '0.8rem', textDecoration: 'none' }}>
                {l.platform}
              </a>
            ))}
          </div>
        );

      case 'shortcode': {
        const sc = String(content.shortcode || '');
        const formMatch = sc.match(/\[form\s+slug=["']?([^"'\]]+)["']?\]/i);
        if (formMatch) {
          return <DynamicFormRenderer formSlug={formMatch[1]} previewOnly={isEditing} />;
        }
        return <div style={{ padding: '0.75rem', backgroundColor: '#F8FAFC', border: '1px dashed #CBD5E1', borderRadius: 6, fontFamily: 'monospace', fontSize: '0.82rem' }}>Shortcode: {sc}</div>;
      }

      case 'form':
      case 'contact_form':
      case 'enquiry_form':
      case 'newsletter_form':
      case 'registration_form': {
        const formSlug =
          content.formSlug ||
          (type === 'enquiry_form'
            ? 'product-enquiry'
            : type === 'newsletter_form'
              ? 'newsletter'
              : type === 'registration_form'
                ? 'event-registration'
                : 'contact-general');
        return (
          <div className={cssClass} style={inlineCss}>
            <DynamicFormRenderer formSlug={formSlug} previewOnly={isEditing} />
          </div>
        );
      }

      case 'hero':
        return (
          <div
            className={`hero-element-container ${cssClass || ''}`}
            style={{
              position: 'relative',
              borderRadius: style.borderRadius || '16px',
              overflow: 'hidden',
              minHeight: style.minHeight || '440px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              padding: `${style.paddingTop || '60px'} ${style.paddingRight || '24px'} ${style.paddingBottom || '60px'} ${style.paddingLeft || '24px'}`,
              backgroundImage: `url(${content.backgroundImage || '/assets/images/hero-builder-default.jpg'})`,
              backgroundSize: 'cover',
              backgroundPosition: 'center',
              color: style.textColor || '#FFFFFF',
              textAlign: (style.textAlign as any) || 'center',
              boxShadow: style.boxShadow || '0 20px 40px rgba(0,0,0,0.2)',
            }}
          >
            <div style={{ position: 'absolute', inset: 0, backgroundColor: '#0A1128', opacity: content.overlayOpacity ?? 0.75, zIndex: 1 }} />
            <div style={{ position: 'relative', zIndex: 2, maxWidth: '850px', margin: '0 auto' }}>
              {content.badge && (
                <div style={{ display: 'inline-block', backgroundColor: '#D32628', color: '#FFFFFF', fontWeight: 800, fontSize: '0.75rem', letterSpacing: '0.1em', textTransform: 'uppercase', padding: '4px 14px', borderRadius: '9999px', marginBottom: '1rem' }}>
                  {content.badge}
                </div>
              )}
              <h1 style={{ fontSize: style.fontSize || '2.5rem', fontWeight: 900, color: '#FFFFFF', lineHeight: 1.2, margin: '0 0 1rem 0' }}>
                {content.heading || 'Hero Title Text'}
              </h1>
              {content.subheading && (
                <p style={{ fontSize: '1.08rem', lineHeight: 1.6, color: '#E2E8F0', margin: '0 auto 2rem auto', maxWidth: '720px' }}>
                  {content.subheading}
                </p>
              )}
              <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center', flexWrap: 'wrap' }}>
                {content.primaryBtnText && (
                  <Link href={isEditing ? '#' : content.primaryBtnUrl || '/contact'} style={{ backgroundColor: '#01358B', color: '#FFFFFF', fontWeight: 700, padding: '12px 28px', borderRadius: '6px', textDecoration: 'none' }}>
                    {content.primaryBtnText} &rarr;
                  </Link>
                )}
                {content.secondaryBtnText && (
                  <Link href={isEditing ? '#' : content.secondaryBtnUrl || '/contact'} style={{ backgroundColor: 'rgba(255,255,255,0.14)', border: '1px solid rgba(255,255,255,0.35)', color: '#FFFFFF', fontWeight: 700, padding: '12px 28px', borderRadius: '6px', textDecoration: 'none' }}>
                    {content.secondaryBtnText}
                  </Link>
                )}
              </div>
            </div>
          </div>
        );

      case 'feature_card':
        return (
          <div className={`feature-card ${cssClass || ''}`} style={{ backgroundColor: style.backgroundColor || '#FFFFFF', borderRadius: style.borderRadius || '12px', padding: `${style.paddingTop || '24px'} ${style.paddingRight || '20px'} ${style.paddingBottom || '24px'} ${style.paddingLeft || '20px'}`, border: `${style.borderWidth || '1px'} ${style.borderStyle || 'solid'} ${style.borderColor || '#E2E8F0'}`, ...inlineCss }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.75rem' }}>
              <div style={{ fontSize: '1.85rem' }}>{content.icon || '🛡️'}</div>
              {content.badge && <span style={{ fontSize: '0.7rem', fontWeight: 700, backgroundColor: '#EFF6FF', color: '#01358B', padding: '2px 8px', borderRadius: 4, height: 'fit-content' }}>{content.badge}</span>}
            </div>
            <h3 style={{ fontSize: '1.2rem', fontWeight: 800, color: '#0A1128', margin: '0 0 0.5rem 0' }}>{content.title || 'Feature Title'}</h3>
            <p style={{ fontSize: '0.9rem', color: '#475569', lineHeight: 1.6, margin: '0 0 1rem 0' }}>{content.description}</p>
            {content.linkText && <Link href={isEditing ? '#' : content.linkUrl || '#'} style={{ color: '#01358B', fontWeight: 700, fontSize: '0.86rem', textDecoration: 'none' }}>{content.linkText}</Link>}
          </div>
        );

      case 'cards_grid':
        return (
          <div className={`cards-grid ${cssClass || ''}`} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))', gap: '1.25rem', ...inlineCss }}>
            {(content.cards || []).map((card: any, idx: number) => (
              <div key={idx} style={{ backgroundColor: '#FFFFFF', borderRadius: 12, padding: 20, border: '1px solid #E2E8F0' }}>
                <div style={{ fontSize: '1.75rem', marginBottom: 8 }}>{card.icon || '⚡'}</div>
                <h4 style={{ fontSize: '1.05rem', fontWeight: 800, color: '#0A1128', margin: '0 0 6px 0' }}>{card.title}</h4>
                <p style={{ fontSize: '0.85rem', color: '#475569', lineHeight: 1.55, margin: '0 0 10px 0' }}>{card.description}</p>
                {card.link && <Link href={isEditing ? '#' : card.link} style={{ color: '#01358B', fontWeight: 700, fontSize: '0.84rem', textDecoration: 'none' }}>Learn More &rarr;</Link>}
              </div>
            ))}
          </div>
        );

      case 'faq':
      case 'toggle':
        return (
          <div className={`faq-accordion ${cssClass || ''}`} style={inlineCss}>
            {(content.items || []).map((item: any, idx: number) => {
              const isOpen = openFaqIndex === idx;
              return (
                <div key={idx} style={{ border: '1px solid #E2E8F0', borderRadius: 8, marginBottom: 8, overflow: 'hidden', backgroundColor: '#FFFFFF' }}>
                  <button type="button" onClick={() => setOpenFaqIndex(isOpen ? null : idx)} style={{ width: '100%', padding: '12px 16px', display: 'flex', justifyContent: 'space-between', backgroundColor: isOpen ? '#F8FAFC' : '#FFFFFF', border: 'none', textAlign: 'left', cursor: 'pointer', fontWeight: 700, color: isOpen ? '#01358B' : '#0F172A' }}>
                    <span>{item.q}</span>
                    <span>{isOpen ? '▴' : '▾'}</span>
                  </button>
                  {isOpen && <div style={{ padding: '12px 16px', fontSize: '0.86rem', color: '#475569', lineHeight: 1.6 }}>{item.a}</div>}
                </div>
              );
            })}
          </div>
        );

      case 'tabs': {
        const tabsList: { label: string; body: string }[] = Array.isArray(content.tabs) ? content.tabs : [];
        return (
          <div className={cssClass} style={{ border: '1px solid #E2E8F0', borderRadius: 10, overflow: 'hidden', ...inlineCss }}>
            <div style={{ display: 'flex', backgroundColor: '#F8FAFC', borderBottom: '1px solid #E2E8F0' }}>
              {tabsList.map((t, i) => (
                <button key={i} type="button" onClick={() => setActiveTabIdx(i)} style={{ padding: '0.65rem 1.1rem', border: 'none', backgroundColor: activeTabIdx === i ? '#fff' : 'transparent', fontWeight: 700, color: activeTabIdx === i ? '#01358b' : '#64748B', borderBottom: activeTabIdx === i ? '2px solid #01358b' : 'none', cursor: 'pointer' }}>
                  {t.label}
                </button>
              ))}
            </div>
            <div style={{ padding: '1rem', fontSize: '0.88rem', color: '#334155', lineHeight: 1.65 }}>
              {tabsList[activeTabIdx]?.body || ''}
            </div>
          </div>
        );
      }

      case 'breadcrumbs':
        return (
          <div className={cssClass} style={{ fontSize: '0.84rem', color: '#64748B', display: 'flex', gap: 6, flexWrap: 'wrap', ...inlineCss }}>
            {(content.trail || ['Home', 'Page']).map((t: string, i: number, arr: string[]) => (
              <span key={i}>{t}{i < arr.length - 1 ? ' / ' : ''}</span>
            ))}
          </div>
        );

      case 'author_box':
      case 'author_biography':
        return (
          <div className={cssClass} style={{ display: 'flex', gap: '1rem', alignItems: 'center', ...inlineCss }}>
            <div style={{ width: 52, height: 52, borderRadius: '50%', backgroundColor: '#01358b', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, flexShrink: 0 }}>
              {(content.name || 'N').slice(0, 1)}
            </div>
            <div>
              <div style={{ fontWeight: 800, color: '#0F172A' }}>{content.name}</div>
              <div style={{ fontSize: '0.76rem', color: '#01358b', fontWeight: 600 }}>{content.designation}</div>
              <p style={{ margin: '4px 0 0 0', fontSize: '0.82rem', color: '#475569' }}>{content.bio}</p>
            </div>
          </div>
        );

      case 'table_of_contents':
        return (
          <div className={cssClass} style={{ padding: '1rem', backgroundColor: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: 8, ...inlineCss }}>
            <div style={{ fontWeight: 800, fontSize: '0.86rem', marginBottom: 6 }}>{content.heading || 'Table of Contents'}</div>
            <ol style={{ margin: 0, paddingLeft: '1.2rem', fontSize: '0.82rem', color: '#334155' }}>
              {(content.items || []).map((it: string, i: number) => <li key={i}>{it}</li>)}
            </ol>
          </div>
        );

      case 'testimonial':
      case 'testimonial_carousel':
        return (
          <div className={cssClass} style={inlineCss}>
            {(content.items || []).map((t: any, i: number) => (
              <blockquote key={i} style={{ margin: 0 }}>
                <p style={{ fontSize: '1rem', fontStyle: 'italic', color: '#1E293B', margin: '0 0 0.5rem 0' }}>&ldquo;{t.quote}&rdquo;</p>
                <footer style={{ fontSize: '0.8rem', fontWeight: 700, color: '#01358b' }}>— {t.author}{t.company ? `, ${t.company}` : ''}</footer>
              </blockquote>
            ))}
          </div>
        );

      case 'team_members':
        return (
          <div className={cssClass} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem', ...inlineCss }}>
            {(content.members || []).map((m: any, i: number) => (
              <div key={i} style={{ border: '1px solid #E2E8F0', borderRadius: 10, padding: '1rem', textAlign: 'center', backgroundColor: '#fff' }}>
                <img src={m.image || '/assets/images/logo.png'} alt={m.name} style={{ width: 64, height: 64, objectFit: 'contain', borderRadius: '50%', margin: '0 auto 0.5rem auto' }} />
                <div style={{ fontWeight: 800, color: '#0F172A' }}>{m.name}</div>
                <div style={{ fontSize: '0.76rem', color: '#64748B' }}>{m.role}</div>
              </div>
            ))}
          </div>
        );

      case 'cta_section':
        return (
          <div className={cssClass} style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: '1rem', ...inlineCss }}>
            <div>
              <h3 style={{ margin: 0, fontSize: '1.35rem', fontWeight: 800, color: style.textColor || '#fff' }}>{content.heading}</h3>
              {content.subheading && <p style={{ margin: '0.35rem 0 0 0', opacity: 0.9, fontSize: '0.9rem' }}>{content.subheading}</p>}
            </div>
            <Link href={isEditing ? '#' : content.buttonUrl || '/contact'} style={{ backgroundColor: '#D32628', color: '#fff', padding: '0.75rem 1.35rem', borderRadius: 8, fontWeight: 700, textDecoration: 'none' }}>
              {content.buttonText || 'Get Started'} →
            </Link>
          </div>
        );

      case 'pricing_table':
        return (
          <div className={cssClass} style={inlineCss}>
            <div style={{ fontWeight: 800, fontSize: '1.1rem', color: '#0A1128' }}>{content.title}</div>
            <div style={{ fontSize: '1.75rem', fontWeight: 900, color: '#01358b', margin: '0.35rem 0' }}>{content.price} <span style={{ fontSize: '0.8rem', color: '#64748B' }}>{content.period}</span></div>
            <ul style={{ paddingLeft: '1.1rem', fontSize: '0.84rem', color: '#475569' }}>
              {(content.features || []).map((f: string, i: number) => <li key={i}>{f}</li>)}
            </ul>
            <Link href={isEditing ? '#' : content.buttonUrl || '/contact'} style={{ display: 'inline-block', marginTop: 8, backgroundColor: '#01358b', color: '#fff', padding: '0.6rem 1.2rem', borderRadius: 6, fontWeight: 700, textDecoration: 'none' }}>
              {content.buttonText || 'Request Proposal'}
            </Link>
          </div>
        );

      case 'product_title':
        return <h1 className={cssClass} style={{ margin: 0, ...inlineCss }}>{content.name || 'Product Title'}</h1>;

      case 'product_description':
        return <p className={cssClass} style={{ lineHeight: 1.7, ...inlineCss }}>{content.text}</p>;

      case 'product_specs':
        return (
          <table className={cssClass} style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.86rem', ...inlineCss }}>
            <tbody>
              {(content.specs || []).map((s: any, i: number) => (
                <tr key={i}>
                  <td style={{ padding: '0.55rem 0.75rem', border: '1px solid #E2E8F0', fontWeight: 700, backgroundColor: '#F8FAFC' }}>{s.key}</td>
                  <td style={{ padding: '0.55rem 0.75rem', border: '1px solid #E2E8F0' }}>{s.value}</td>
                </tr>
              ))}
            </tbody>
          </table>
        );

      case 'product_features':
        return (
          <ul className={cssClass} style={{ paddingLeft: '1.2rem', margin: 0, fontSize: '0.9rem', color: '#334155', ...inlineCss }}>
            {(content.features || []).map((f: string, i: number) => <li key={i}>{f}</li>)}
          </ul>
        );

      case 'product_enquiry_btn':
        return (
          <button type="button" onClick={() => !isEditing && openQuote(content.productName || 'Product')} style={{ border: 'none', fontWeight: 700, cursor: 'pointer', ...inlineCss }}>
            {content.label || 'Enquire Now'}
          </button>
        );

      case 'product_download_btn':
        return (
          <button type="button" onClick={() => !isEditing && openDatasheet({ productName: content.productName || 'Product', datasheetUrl: content.url })} style={{ border: 'none', fontWeight: 700, cursor: 'pointer', ...inlineCss }}>
            {content.label || 'Download Datasheet'} ↓
          </button>
        );

      case 'event_details':
        return (
          <div className={cssClass} style={inlineCss}>
            <div style={{ fontWeight: 800, fontSize: '1.05rem', color: '#0F172A' }}>{content.shortName}</div>
            <div style={{ fontSize: '0.84rem', color: '#01358b', fontWeight: 700 }}>{content.date}</div>
            <div style={{ fontSize: '0.82rem', color: '#64748B' }}>{content.venue}</div>
          </div>
        );

      case 'event_date':
        return <div className={cssClass} style={{ display: 'inline-block', fontWeight: 700, ...inlineCss }}>{content.date} {content.time ? `• ${content.time}` : ''}</div>;

      case 'event_venue':
        return (
          <div className={cssClass} style={inlineCss}>
            <div style={{ fontWeight: 800 }}>{content.venue}</div>
            <div style={{ fontSize: '0.82rem', color: '#475569' }}>{content.booth} • {content.city}</div>
          </div>
        );

      case 'event_registration_btn':
        return (
          <Link href={isEditing ? '#' : content.url || '/contact'} style={{ display: 'inline-block', textDecoration: 'none', fontWeight: 700, ...inlineCss }}>
            {content.label || 'Register Now'} →
          </Link>
        );

      case 'site_logo':
        return (
          <Link href={isEditing ? '#' : content.linkUrl || '/'}>
            <img src={content.src || '/assets/images/neptune-logo.png'} alt="Neptune Automatic" style={{ height: content.height || '42px', width: 'auto', objectFit: 'contain' }} />
          </Link>
        );

      case 'video':
        return (
          <div className={`video-widget ${cssClass || ''}`} style={{ position: 'relative', paddingBottom: '56.25%', height: 0, overflow: 'hidden', borderRadius: style.borderRadius || '12px', ...inlineCss }}>
            <iframe
              src={content.videoUrl || 'https://www.youtube.com/embed/dQw4w9WgXcQ'}
              title={content.title || 'Neptune Video'}
              style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', border: 'none' }}
              allowFullScreen
            />
          </div>
        );

      case 'divider':
        return <hr className={cssClass} style={{ border: 'none', borderTop: `${style.borderWidth || '1px'} ${style.borderStyle || 'solid'} ${style.borderColor || '#E2E8F0'}`, marginTop: style.marginTop || '20px', marginBottom: style.marginBottom || '20px', width: style.maxWidth || '100%' }} />;

      case 'spacer':
        return <div style={{ height: style.minHeight || '40px' }} className={cssClass} />;

      case 'html':
        return <div className={cssClass} style={inlineCss} dangerouslySetInnerHTML={{ __html: sanitizeCmsHtml(content.code || '') }} />;

      default:
        return <div style={{ padding: 12, border: '1px dashed #CBD5E1', borderRadius: 6, fontSize: '0.8rem' }}>Widget: {type}</div>;
    }
  };

  if (!isEditing) {
    return (
      <>
        <div
          data-vb-id={element.id}
          className={[
            style.hideOnDesktop ? 'vb-hide-desktop' : '',
            style.hideOnTablet ? 'vb-hide-tablet' : '',
            style.hideOnMobile ? 'vb-hide-mobile' : '',
            style.motionEffect && style.motionEffect !== 'none' ? `vb-motion-${style.motionEffect}` : '',
          ].filter(Boolean).join(' ')}
        >
          {renderWidgetContent()}
        </div>
        {lightboxImg && (
          <div onClick={() => setLightboxImg(null)} style={{ position: 'fixed', inset: 0, zIndex: 9999, backgroundColor: 'rgba(10,17,40,0.88)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '2rem', cursor: 'zoom-out' }}>
            <img src={lightboxImg} alt="Enlarged view" style={{ maxWidth: '92vw', maxHeight: '88vh', borderRadius: 10 }} />
          </div>
        )}
      </>
    );
  }

  return (
    <div
      data-vb-id={element.id}
      onClick={(e) => {
        e.stopPropagation();
        onSelect?.();
      }}
      style={{
        position: 'relative',
        outline: isSelected ? '2px solid #2563EB' : '1px dashed rgba(37, 99, 235, 0.28)',
        outlineOffset: '2px',
        borderRadius: '4px',
        margin: '4px 0',
        cursor: 'pointer',
        opacity: isDeviceHidden ? 0.35 : 1,
        transition: 'outline 0.15s ease',
      }}
      className="visual-builder-element"
    >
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
            fontSize: '0.68rem',
            fontWeight: 700,
            zIndex: 30,
            boxShadow: '0 2px 6px rgba(0,0,0,0.18)',
          }}
          onClick={(e) => e.stopPropagation()}
        >
          <span style={{ textTransform: 'uppercase', letterSpacing: '0.04em' }}>{type.replace(/_/g, ' ')}</span>
          {(type === 'heading' || type === 'text') && onUpdateContent && (
            <button type="button" title="Inline Edit Text" onClick={() => setInlineEditing((v) => !v)} style={{ background: 'none', border: 'none', color: '#FEF08A', cursor: 'pointer', padding: '0 2px' }}>✎</button>
          )}
          <button type="button" title="Move Up" onClick={onMoveUp} style={{ background: 'none', border: 'none', color: '#fff', cursor: 'pointer', padding: '0 2px' }}>▲</button>
          <button type="button" title="Move Down" onClick={onMoveDown} style={{ background: 'none', border: 'none', color: '#fff', cursor: 'pointer', padding: '0 2px' }}>▼</button>
          {onCopy && <button type="button" title="Copy Element" onClick={onCopy} style={{ background: 'none', border: 'none', color: '#fff', cursor: 'pointer', padding: '0 2px' }}>📋</button>}
          <button type="button" title="Duplicate" onClick={onDuplicate} style={{ background: 'none', border: 'none', color: '#fff', cursor: 'pointer', padding: '0 2px' }}>⧉</button>
          <button type="button" title="Delete" onClick={onDelete} style={{ background: 'none', border: 'none', color: '#FCA5A5', cursor: 'pointer', padding: '0 2px' }}>✕</button>
        </div>
      )}

      {renderWidgetContent()}
    </div>
  );
}
