'use client';

import React from 'react';
import { PageSection } from '../visual-builder/builderTypes';
import ElementRenderer from '../visual-builder/ElementRenderer';

interface ProductLivePreviewProps {
  name: string;
  slug: string;
  modelNumber?: string;
  categoryName?: string;
  categorySlug?: string;
  image?: string;
  shortDesc?: string;
  description?: string;
  specsText?: string;
  featuresText?: string;
  status?: string;
  visualSections?: PageSection[];
}

export default function ProductLivePreview({
  name,
  slug,
  modelNumber,
  categoryName = 'Automatic Boom Barriers',
  categorySlug = 'automatic-boom-barrier',
  image,
  shortDesc,
  description,
  specsText,
  featuresText,
  status = 'published',
  visualSections,
}: ProductLivePreviewProps) {
  const displayName = name || 'Product Model Name';
  const displayModel = modelNumber || 'NAPL-SERIES';
  const displayImage = image || '/assets/images/boom-barrier.png';
  const displayShort = shortDesc || 'High-throughput access automation hardware engineered for 100% continuous duty and intelligent integration.';
  const displayDesc = description || 'Built with industrial-grade mechanical components, precision optical safety encoders, and an anti-corrosion chassis engineered to withstand demanding Indian outdoor environmental conditions.';

  // Parse specsText (Key: Value per line)
  const specsList = (specsText || '')
    .split('\n')
    .map((line) => {
      const parts = line.split(':');
      if (parts.length >= 2) {
        return { key: parts[0].trim(), val: parts.slice(1).join(':').trim() };
      }
      return null;
    })
    .filter(Boolean) as { key: string; val: string }[];

  // Parse featuresText (One bullet per line)
  const featuresList = (featuresText || '')
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);

  return (
    <div style={{ backgroundColor: '#FFFFFF', minHeight: '100%', color: '#1E293B', fontFamily: "'IBM Plex Sans', sans-serif" }}>
      {/* Top Breadcrumb Bar */}
      <div style={{ backgroundColor: '#F8FAFC', borderBottom: '1px solid #E2E8F0', padding: '12px 24px', fontSize: '0.8rem', color: '#64748B', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '8px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <span>Home</span>
          <span>/</span>
          <span>Products</span>
          <span>/</span>
          <span>{categoryName}</span>
          <span>/</span>
          <span style={{ color: '#01358B', fontWeight: 600 }}>{displayModel}</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span style={{ padding: '2px 8px', borderRadius: '999px', fontSize: '0.72rem', fontWeight: 700, backgroundColor: status === 'published' ? '#DCFCE7' : '#FEF3C7', color: status === 'published' ? '#15803D' : '#D97706', textTransform: 'uppercase' }}>
            {status}
          </span>
          <span style={{ fontSize: '0.75rem', color: '#94A3B8' }}>/products/{categorySlug}/{slug || 'product-slug'}</span>
        </div>
      </div>

      <div style={{ maxWidth: '1120px', margin: '0 auto', padding: '36px 20px' }}>
        {/* Product Hero Top Grid */}
        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(300px, 460px) 1fr', gap: '40px', alignItems: 'start', marginBottom: '48px' }}>
          {/* Left: Product Image Box */}
          <div style={{ background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: '16px', padding: '24px', display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '380px', position: 'relative' }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={displayImage}
              alt={displayName}
              style={{ maxHeight: '320px', maxWidth: '90%', objectFit: 'contain' }}
            />
            <span style={{ position: 'absolute', top: '16px', left: '16px', background: '#01358B', color: '#FFFFFF', padding: '4px 10px', borderRadius: '999px', fontSize: '0.72rem', fontWeight: 700, textTransform: 'uppercase' }}>
              Neptune Certified
            </span>
          </div>

          {/* Right: Title, Specs & Action Area */}
          <div>
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', color: '#01358B', fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '8px' }}>
              <span>{categoryName}</span>
              <span>&bull;</span>
              <span>Model: {displayModel}</span>
            </div>

            <h1
              style={{
                fontSize: 'var(--site-h1-size, clamp(2rem, 3.5vw, 2.75rem))',
                fontWeight: 800,
                lineHeight: 1.2,
                color: '#01358B',
                margin: '0 0 16px 0',
              }}
            >
              {displayName}
            </h1>

            <p style={{ fontSize: '1rem', lineHeight: 1.6, color: '#475569', marginBottom: '24px' }}>
              {displayShort}
            </p>

            {/* Quick Specs Badges */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginBottom: '28px' }}>
              <div style={{ background: '#F1F5F9', padding: '10px 14px', borderRadius: '6px', fontSize: '0.8rem', color: '#334155' }}>
                <span style={{ color: '#64748B', display: 'block', fontSize: '0.72rem' }}>Duty Cycle:</span>
                <strong>100% Continuous Nonstop</strong>
              </div>
              <div style={{ background: '#F1F5F9', padding: '10px 14px', borderRadius: '6px', fontSize: '0.8rem', color: '#334155' }}>
                <span style={{ color: '#64748B', display: 'block', fontSize: '0.72rem' }}>Operating Voltage:</span>
                <strong>230V AC / 24V DC BLDC</strong>
              </div>
              <div style={{ background: '#F1F5F9', padding: '10px 14px', borderRadius: '6px', fontSize: '0.8rem', color: '#334155' }}>
                <span style={{ color: '#64748B', display: 'block', fontSize: '0.72rem' }}>Chassis Protection:</span>
                <strong>IP54 / IP65 Weatherproof</strong>
              </div>
              <div style={{ background: '#F1F5F9', padding: '10px 14px', borderRadius: '6px', fontSize: '0.8rem', color: '#334155' }}>
                <span style={{ color: '#64748B', display: 'block', fontSize: '0.72rem' }}>Integrations:</span>
                <strong>FASTag, RFID, UHF, ANPR</strong>
              </div>
            </div>

            {/* CTA Buttons */}
            <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
              <button
                type="button"
                style={{ background: '#01358B', color: '#FFFFFF', border: 'none', padding: '12px 24px', borderRadius: '6px', fontWeight: 700, fontSize: '0.9rem', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '8px' }}
              >
                <span>Request Technical Proposal &rarr;</span>
              </button>
              <button
                type="button"
                style={{ background: '#FFFFFF', color: '#01358B', border: '1px solid #01358B', padding: '12px 20px', borderRadius: '6px', fontWeight: 700, fontSize: '0.9rem', cursor: 'pointer' }}
              >
                + Add to Quotation Basket
              </button>
            </div>
          </div>
        </div>

        {/* Visual Sections (if constructed with Visual Builder) */}
        {visualSections && visualSections.length > 0 && (
          <div style={{ marginBottom: '40px' }}>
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

        {/* Specs Table & Features Split */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '32px', marginBottom: '40px' }}>
          {/* Specifications Table */}
          <div style={{ background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: '12px', padding: '24px' }}>
            <h3 style={{ fontSize: 'var(--site-h3-size, 1.25rem)', fontWeight: 800, color: '#01358B', margin: '0 0 16px 0' }}>
              Verified Hardware Specifications
            </h3>

            {specsList.length > 0 ? (
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
                <tbody>
                  {specsList.map((s, i) => (
                    <tr key={i} style={{ borderBottom: '1px solid #E2E8F0' }}>
                      <td style={{ padding: '8px 6px', fontWeight: 600, color: '#475569', width: '45%' }}>{s.key}</td>
                      <td style={{ padding: '8px 6px', color: '#0F172A', fontWeight: 500 }}>{s.val}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <div style={{ fontSize: '0.85rem', color: '#64748B', lineHeight: 1.6 }}>
                <div>• Boom Arm Length: Up to 6.0 Meters (Telescopic)</div>
                <div>• Opening / Closing Speed: 1.5 – 3.0 Seconds (Adjustable)</div>
                <div>• Duty Cycle: 100% Nonstop Intensive</div>
                <div>• Motor Technology: 24V Brushless DC Planetary Actuator</div>
                <div>• Operating Temperature: -20°C to +65°C</div>
              </div>
            )}
          </div>

          {/* Key Features Checklist */}
          <div style={{ background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: '12px', padding: '24px' }}>
            <h3 style={{ fontSize: 'var(--site-h3-size, 1.25rem)', fontWeight: 800, color: '#01358B', margin: '0 0 16px 0' }}>
              Key Operational Features
            </h3>

            {featuresList.length > 0 ? (
              <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '0.85rem', color: '#334155' }}>
                {featuresList.map((f, i) => (
                  <li key={i} style={{ display: 'flex', alignItems: 'flex-start', gap: '8px' }}>
                    <span style={{ color: '#01358B', fontWeight: 800 }}>✓</span>
                    <span>{f}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '0.85rem', color: '#334155' }}>
                <li style={{ display: 'flex', gap: '8px' }}><span style={{ color: '#01358B', fontWeight: 800 }}>✓</span> Precision optical encoder with auto-reversing safety logic</li>
                <li style={{ display: 'flex', gap: '8px' }}><span style={{ color: '#01358B', fontWeight: 800 }}>✓</span> Integrated manual release clutch for emergency power failure operation</li>
                <li style={{ display: 'flex', gap: '8px' }}><span style={{ color: '#01358B', fontWeight: 800 }}>✓</span> Dual-channel inductive vehicle loop detector interface built-in</li>
                <li style={{ display: 'flex', gap: '8px' }}><span style={{ color: '#01358B', fontWeight: 800 }}>✓</span> High-visibility red/green LED illuminated boom profile option</li>
              </ul>
            )}
          </div>
        </div>

        {/* Technical Description & Kinematics */}
        <section style={{ marginBottom: '40px' }}>
          <h2 style={{ fontSize: 'var(--site-h2-size, 1.85rem)', fontWeight: 800, color: '#01358B', marginBottom: '14px' }}>
            Engineering Kinematics &amp; Design Rationale
          </h2>
          <div style={{ fontSize: '0.95rem', lineHeight: 1.7, color: '#334155' }}>
            {displayDesc}
          </div>
        </section>
      </div>
    </div>
  );
}
