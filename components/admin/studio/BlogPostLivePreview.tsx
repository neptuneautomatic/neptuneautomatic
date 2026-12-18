'use client';

import React from 'react';
import Link from 'next/link';
import { PageSection } from '../visual-builder/builderTypes';
import ElementRenderer from '../visual-builder/ElementRenderer';

interface BlogPostLivePreviewProps {
  title: string;
  slug: string;
  excerpt?: string;
  content?: string;
  contentHtml?: string;
  contentJson?: any;
  keyTakeaways?: string | string[];
  featuredImage?: string;
  authorName?: string;
  readingTime?: number;
  categoryName?: string;
  tags?: string[];
  status?: string;
  visualSections?: PageSection[];
}

export default function BlogPostLivePreview({
  title,
  slug,
  excerpt,
  content,
  contentHtml,
  contentJson,
  keyTakeaways,
  featuredImage,
  authorName = 'Neptune Editorial',
  readingTime = 5,
  categoryName = 'Security & Access Automation',
  tags = [],
  status = 'published',
  visualSections,
}: BlogPostLivePreviewProps) {
  const displayTitle = title || 'Untitled Blog Article';
  const displayImage = featuredImage || '/assets/images/blog/blog-1.jpg';
  const displayAuthor = authorName || 'Neptune Editorial';
  const displayExcerpt = excerpt || 'Overview of perimeter automation engineering, standards, and practical deployment considerations.';

  const DEFAULT_KEY_TAKEAWAYS = [
    'Hostile vehicle mitigation and perimeter automation require certified crash-rated standards (PAS 68, IWA 14-1, ASTM F2656).',
    'Seamless throughput in high-volume traffic plazas demands 100% continuous duty cycle motors with sub-second opening times.',
    'Neptune provides end-to-end turnkey engineering: site surveys, civil foundation design, sensor integration, and pan-India 24/7 SLA maintenance.',
  ];

  let displayTakeaways: string[] = DEFAULT_KEY_TAKEAWAYS;
  if (Array.isArray(keyTakeaways) && keyTakeaways.length > 0) {
    displayTakeaways = keyTakeaways.filter(Boolean);
  } else if (typeof keyTakeaways === 'string' && keyTakeaways.trim()) {
    const trimmed = keyTakeaways.trim();
    if (trimmed.startsWith('[')) {
      try {
        const arr = JSON.parse(trimmed);
        if (Array.isArray(arr) && arr.length > 0) {
          displayTakeaways = arr.map(String).filter(Boolean);
        }
      } catch {}
    }
    if (displayTakeaways === DEFAULT_KEY_TAKEAWAYS) {
      const lines = trimmed.split('\n').map((l) => l.replace(/^[•\-\*]\s*/, '').trim()).filter(Boolean);
      if (lines.length > 0) displayTakeaways = lines;
    }
  }

  // Check if we have blocks from BlockEditor
  const blocks = Array.isArray(contentJson) ? contentJson : null;

  return (
    <div style={{ backgroundColor: '#FFFFFF', minHeight: '100%', color: '#1E293B', fontFamily: "'IBM Plex Sans', sans-serif" }}>
      {/* Top Breadcrumb Bar */}
      <div style={{ backgroundColor: '#F8FAFC', borderBottom: '1px solid #E2E8F0', padding: '12px 24px', fontSize: '0.8rem', color: '#64748B', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <span>Home</span>
          <span>/</span>
          <span>Blogs</span>
          <span>/</span>
          <span style={{ color: '#01358B', fontWeight: 600 }}>{categoryName}</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span style={{ padding: '2px 8px', borderRadius: '999px', fontSize: '0.72rem', fontWeight: 700, backgroundColor: status === 'published' ? '#DCFCE7' : '#FEF3C7', color: status === 'published' ? '#15803D' : '#D97706', textTransform: 'uppercase' }}>
            {status}
          </span>
          <span style={{ fontSize: '0.75rem', color: '#94A3B8' }}>/blogs/{slug || 'post-slug'}</span>
        </div>
      </div>

      <div style={{ maxWidth: '1120px', margin: '0 auto', padding: '32px 20px' }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 320px', gap: '40px', alignItems: 'start' }}>
          {/* Main Article Content */}
          <div>
            {/* Meta Pill */}
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', backgroundColor: '#EFF6FF', color: '#01358B', padding: '4px 12px', borderRadius: '999px', fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '16px' }}>
              <span>{categoryName}</span>
              <span>&bull;</span>
              <span>{readingTime} Min Read</span>
            </div>

            {/* Article H1 Title */}
            <h1
              style={{
                fontSize: 'var(--site-h1-size, clamp(2rem, 3.5vw, 2.75rem))',
                fontWeight: 800,
                lineHeight: 1.25,
                color: 'var(--color-logo-blue, #01358b)',
                marginBottom: '16px',
                letterSpacing: '-0.015em',
              }}
            >
              {displayTitle}
            </h1>

            {/* Author Byline */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '14px', borderBottom: '1px solid #E2E8F0', paddingBottom: '20px', marginBottom: '24px' }}>
              <div style={{ width: 44, height: 44, borderRadius: '50%', backgroundColor: '#01358B', color: '#FFFFFF', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: '1rem', flexShrink: 0 }}>
                {displayAuthor.charAt(0)}
              </div>
              <div>
                <div style={{ fontWeight: 700, fontSize: '0.92rem', color: '#0F172A' }}>
                  {displayAuthor}
                </div>
                <div style={{ fontSize: '0.78rem', color: '#64748B' }}>
                  Neptune Systems Engineering Secretariat &bull; Published {new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                </div>
              </div>
            </div>

            {/* Featured Image */}
            {displayImage && (
              <div style={{ marginBottom: '28px', borderRadius: '12px', overflow: 'hidden', boxShadow: '0 8px 24px rgba(10, 17, 40, 0.08)', border: '1px solid #E2E8F0' }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={displayImage}
                  alt={displayTitle}
                  style={{ width: '100%', maxHeight: '420px', objectFit: 'cover', display: 'block' }}
                />
              </div>
            )}

            {/* Excerpt Lead */}
            {displayExcerpt && (
              <div style={{ fontSize: '1.1rem', lineHeight: 1.6, color: '#334155', fontWeight: 500, borderLeft: '4px solid #01358B', paddingLeft: '18px', margin: '0 0 28px 0', backgroundColor: '#F8FAFC', padding: '16px 20px', borderRadius: '0 8px 8px 0' }}>
                {displayExcerpt}
              </div>
            )}

            {/* Visual Sections (if constructed with Visual Builder) */}
            {visualSections && visualSections.length > 0 && (
              <div style={{ marginBottom: '32px' }}>
                {visualSections.map((sec) => (
                  <div key={sec.id} style={{ marginBottom: '24px' }}>
                    <div style={{ display: 'grid', gridTemplateColumns: sec.columns.map(c => `${c.widthPercent}%`).join(' '), gap: '16px' }}>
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

            {/* Structured Content Blocks (from BlockEditor) */}
            {blocks && blocks.length > 0 ? (
              <div style={{ fontSize: '1rem', lineHeight: 1.75, color: '#334155' }}>
                {blocks.map((block: any, idx: number) => {
                  if (block.type === 'heading') {
                    const level = block.data?.level || 2;
                    const HeadingTag = `h${level}` as any;
                    return (
                      <HeadingTag
                        key={idx}
                        style={{
                          fontSize: level === 2 ? 'var(--site-h2-size, 1.85rem)' : 'var(--site-h3-size, 1.35rem)',
                          fontWeight: 800,
                          color: '#01358B',
                          marginTop: '28px',
                          marginBottom: '12px',
                        }}
                      >
                        {block.data?.text}
                      </HeadingTag>
                    );
                  }
                  if (block.type === 'paragraph') {
                    return (
                      <p key={idx} style={{ marginBottom: '18px', lineHeight: 1.7 }}>
                        {block.data?.text}
                      </p>
                    );
                  }
                  if (block.type === 'image') {
                    return (
                      <div key={idx} style={{ margin: '24px 0', borderRadius: '8px', overflow: 'hidden' }}>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={block.data?.url} alt={block.data?.caption || ''} style={{ width: '100%', borderRadius: 8 }} />
                        {block.data?.caption && <div style={{ fontSize: '0.8rem', color: '#64748B', textAlign: 'center', marginTop: 6 }}>{block.data.caption}</div>}
                      </div>
                    );
                  }
                  if (block.type === 'quote') {
                    return (
                      <blockquote key={idx} style={{ borderLeft: '4px solid #D32628', padding: '14px 20px', background: '#FEF2F2', margin: '24px 0', fontStyle: 'italic', color: '#1E293B' }}>
                        &ldquo;{block.data?.text}&rdquo;
                        {block.data?.author && <div style={{ fontStyle: 'normal', fontWeight: 700, fontSize: '0.85rem', marginTop: 8, color: '#991B1B' }}>&mdash; {block.data.author}</div>}
                      </blockquote>
                    );
                  }
                  if (block.type === 'list') {
                    return (
                      <ul key={idx} style={{ paddingLeft: '24px', marginBottom: '20px' }}>
                        {(block.data?.items || []).map((item: string, i: number) => (
                          <li key={i} style={{ marginBottom: '6px' }}>{item}</li>
                        ))}
                      </ul>
                    );
                  }
                  return null;
                })}
              </div>
            ) : contentHtml || content ? (
              <div
                style={{ fontSize: '1rem', lineHeight: 1.75, color: '#334155' }}
                dangerouslySetInnerHTML={{ __html: contentHtml || content || '' }}
              />
            ) : (
              <div style={{ padding: '32px', textAlign: 'center', background: '#F8FAFC', borderRadius: '8px', color: '#94A3B8' }}>
                <div style={{ fontSize: '1.5rem', marginBottom: '8px' }}>📝</div>
                <div>Start typing your article body or add visual blocks to see live formatting.</div>
              </div>
            )}

            {/* Technical Key Takeaways Callout Box */}
            <section
              style={{
                marginTop: '2.5rem',
                marginBottom: '2rem',
                background: '#F8FAFC',
                border: '1px solid #E2E8F0',
                borderRadius: '12px',
                padding: '1.5rem 1.75rem',
                textAlign: 'left',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '0.75rem' }}>
                <span
                  style={{
                    background: '#D32628',
                    color: '#FFFFFF',
                    borderRadius: '50%',
                    width: '22px',
                    height: '22px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '0.75rem',
                    fontWeight: 800,
                  }}
                >
                  ✓
                </span>
                <h3
                  style={{
                    fontFamily: "'IBM Plex Sans', sans-serif",
                    fontSize: '1.1rem',
                    fontWeight: 800,
                    color: '#01358b',
                    margin: 0,
                  }}
                >
                  Key Takeaways
                </h3>
              </div>

              <ul style={{ margin: 0, paddingLeft: '1.5rem', color: '#475569', fontSize: '0.9rem', lineHeight: 1.7 }}>
                {displayTakeaways.map((item, idx) => (
                  <li key={idx} style={{ marginBottom: '0.35rem' }}>{item}</li>
                ))}
              </ul>
            </section>

            {/* Tags Footer */}
            {tags && tags.length > 0 && (
              <div style={{ marginTop: '36px', paddingTop: '20px', borderTop: '1px solid #E2E8F0', display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
                <span style={{ fontSize: '0.8rem', fontWeight: 700, color: '#475569', textTransform: 'uppercase' }}>Filed under:</span>
                {tags.map((tag, tIdx) => (
                  <span key={tIdx} style={{ background: '#F1F5F9', border: '1px solid #CBD5E1', padding: '3px 10px', borderRadius: '999px', fontSize: '0.75rem', fontWeight: 600, color: '#334155' }}>
                    #{tag}
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Right Column: Technical Inquiry & Specs Box */}
          <div>
            <div style={{ background: 'linear-gradient(135deg, #0A1128 0%, #01358B 100%)', color: '#FFFFFF', padding: '24px', borderRadius: '12px', boxShadow: '0 8px 24px rgba(1, 53, 139, 0.15)', marginBottom: '24px' }}>
              <span style={{ fontSize: '0.72rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', color: '#56ACDD', display: 'block', marginBottom: '8px' }}>
                Engineering Inquiry
              </span>
              <h3 style={{ fontSize: 'var(--site-h3-size, 1.35rem)', fontWeight: 800, color: '#FFFFFF', margin: '0 0 10px 0', lineHeight: 1.3 }}>
                Need Assistance With Access Automation?
              </h3>
              <p style={{ fontSize: '0.85rem', color: '#CBD5E1', lineHeight: 1.5, marginBottom: '18px' }}>
                Connect directly with Neptune Automatic senior site sizing engineers for turnkey CAD layout specs and project pricing.
              </p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <div style={{ background: 'rgba(255,255,255,0.1)', padding: '10px 14px', borderRadius: '6px', fontSize: '0.82rem' }}>
                  📞 <strong>Helpline:</strong> +91 8010 807 000
                </div>
                <div style={{ background: 'rgba(255,255,255,0.1)', padding: '10px 14px', borderRadius: '6px', fontSize: '0.82rem' }}>
                  ✉️ <strong>Email:</strong> connect@neptuneautomatic.com
                </div>
              </div>
            </div>

            <div style={{ background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: '12px', padding: '20px' }}>
              <div style={{ fontSize: '0.82rem', fontWeight: 700, color: '#0F172A', textTransform: 'uppercase', marginBottom: '12px', letterSpacing: '0.05em' }}>
                Verified Deployments
              </div>
              <ul style={{ listStyle: 'none', padding: 0, margin: 0, fontSize: '0.8rem', color: '#475569', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <li style={{ display: 'flex', gap: '8px' }}><span style={{ color: '#01358B', fontWeight: 800 }}>✓</span> G20 Summit Bharat Mandapam</li>
                <li style={{ display: 'flex', gap: '8px' }}><span style={{ color: '#01358B', fontWeight: 800 }}>✓</span> 200+ Smart Cities &amp; Toll Plazas</li>
                <li style={{ display: 'flex', gap: '8px' }}><span style={{ color: '#01358B', fontWeight: 800 }}>✓</span> International Airports (DIAL / MIAL)</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
