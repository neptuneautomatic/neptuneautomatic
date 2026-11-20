'use client';

import React from 'react';
import { PageSection } from '../visual-builder/builderTypes';
import ElementRenderer from '../visual-builder/ElementRenderer';

interface PageLivePreviewProps {
  title: string;
  slug: string;
  template?: string;
  status?: string;
  contentHtml?: string;
  featuredImage?: string;
  visualSections?: PageSection[];
}

export default function PageLivePreview({
  title,
  slug,
  template = 'default',
  status = 'published',
  contentHtml,
  featuredImage,
  visualSections,
}: PageLivePreviewProps) {
  const displayTitle = title || 'Page Title';

  return (
    <div style={{ backgroundColor: '#FFFFFF', minHeight: '100%', color: '#1E293B', fontFamily: "'Lexend', sans-serif" }}>
      {/* Top Breadcrumb Bar */}
      <div style={{ backgroundColor: '#F8FAFC', borderBottom: '1px solid #E2E8F0', padding: '12px 24px', fontSize: '0.8rem', color: '#64748B', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <span>Neptune Automatic</span>
          <span>/</span>
          <span>Pages</span>
          <span>/</span>
          <span style={{ color: '#01358B', fontWeight: 600 }}>{displayTitle}</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span style={{ padding: '2px 8px', borderRadius: '999px', fontSize: '0.72rem', fontWeight: 700, backgroundColor: status === 'published' ? '#DCFCE7' : '#FEF3C7', color: status === 'published' ? '#15803D' : '#D97706', textTransform: 'uppercase' }}>
            {status}
          </span>
          <span style={{ fontSize: '0.75rem', color: '#94A3B8' }}>/{slug || 'page-slug'}</span>
        </div>
      </div>

      {/* Hero Header */}
      <section
        style={{
          background: 'linear-gradient(135deg, #0A1128 0%, #01358B 100%)',
          color: '#FFFFFF',
          padding: '48px 24px',
          textAlign: 'center',
        }}
      >
        <div style={{ maxWidth: '880px', margin: '0 auto' }}>
          <div style={{ display: 'inline-block', background: 'rgba(255,255,255,0.15)', padding: '4px 12px', borderRadius: '999px', fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '12px' }}>
            Template: {template}
          </div>
          <h1
            className="force-white-heading"
            style={{
              fontSize: 'var(--site-h1-size, clamp(2rem, 3.5vw, 2.75rem))',
              fontWeight: 800,
              color: '#FFFFFF',
              WebkitTextFillColor: '#FFFFFF',
              margin: '0 0 12px 0',
            }}
          >
            {displayTitle}
          </h1>
          <p style={{ color: '#CBD5E1', fontSize: '1rem', margin: 0 }}>
            Neptune Automatic Private Limited &bull; Verified Production Page
          </p>
        </div>
      </section>

      {/* Visual Sections (if constructed with Visual Page Builder) */}
      {visualSections && visualSections.length > 0 && (
        <div style={{ maxWidth: '1160px', margin: '32px auto', padding: '0 20px' }}>
          {visualSections.map((sec) => (
            <div key={sec.id} style={{ marginBottom: '28px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: sec.columns.map(c => `${c.widthPercent}%`).join(' '), gap: '20px' }}>
                {sec.columns.map((col) => (
                  <div key={col.id}>
                    {col.elements.map((el) => (
                      <ElementRenderer key={el.id} element={el} />
                    ))}
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* HTML Content (if standard editor used) */}
      {contentHtml ? (
        <div style={{ maxWidth: '960px', margin: '40px auto', padding: '0 20px', fontSize: '1rem', lineHeight: 1.7, color: '#334155' }}>
          <div dangerouslySetInnerHTML={{ __html: contentHtml }} />
        </div>
      ) : !visualSections || visualSections.length === 0 ? (
        <div style={{ maxWidth: '800px', margin: '60px auto', padding: '40px', textAlign: 'center', background: '#F8FAFC', borderRadius: '12px', border: '1px dashed #CBD5E1' }}>
          <div style={{ fontSize: '2rem', marginBottom: '12px' }}>🎨</div>
          <div style={{ fontWeight: 700, color: '#0F172A', marginBottom: '6px' }}>Empty Page Content</div>
          <div style={{ fontSize: '0.85rem', color: '#64748B' }}>
            Switch to the <strong>Visual Page Builder</strong> or <strong>Page Editor</strong> to add content blocks, sections, or typography.
          </div>
        </div>
      ) : null}
    </div>
  );
}
