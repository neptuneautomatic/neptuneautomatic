'use client';

import React, { useState } from 'react';
import { getCategoryFaqs } from '@/data/categoryFaqsData';

interface CategoryFaqSectionProps {
  categorySlug: string;
  categoryName: string;
}

export default function CategoryFaqSection({
  categorySlug,
  categoryName,
}: CategoryFaqSectionProps) {
  const faqs = getCategoryFaqs(categorySlug, categoryName);
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  if (!faqs || faqs.length === 0) return null;

  const toggleItem = (idx: number) => {
    setOpenIndex((prev) => (prev === idx ? null : idx));
  };

  return (
    <section
      id="category-faqs"
      aria-label={`${categoryName} Frequently Asked Questions`}
      style={{
        marginTop: '3.5rem',
        marginBottom: '2.5rem',
        scrollMarginTop: '120px',
      }}
    >
      <div style={{ marginBottom: '1.75rem' }}>
        <span
          style={{
            display: 'inline-block',
            fontSize: '0.75rem',
            fontWeight: 700,
            textTransform: 'uppercase',
            letterSpacing: '0.08em',
            color: 'var(--color-logo-red)',
            marginBottom: '0.4rem',
          }}
        >
          Technical &amp; Deployment FAQs
        </span>
        <h2
          style={{
            fontFamily: "'IBM Plex Sans', sans-serif",
            fontSize: 'var(--site-h2-size)',
            fontWeight: 800,
            color: 'var(--color-logo-blue)',
            margin: '0 0 0.5rem 0',
            lineHeight: 1.25,
          }}
        >
          Frequently Asked Questions — {categoryName}
        </h2>
        <p
          style={{
            fontSize: '0.95rem',
            color: '#475569',
            margin: 0,
            maxWidth: '760px',
            lineHeight: 1.55,
          }}
        >
          Key engineering, integration, installation, and maintenance answers for Neptune {categoryName}.
        </p>
      </div>

      <div className="faqs-accordion-list expanded">
        {faqs.map((faq, idx) => {
          const isOpen = openIndex === idx;
          return (
            <div
              key={idx}
              className={`faq-item ${isOpen ? 'active' : ''}`}
            >
              <button
                type="button"
                className="faq-trigger"
                aria-expanded={isOpen}
                onClick={() => toggleItem(idx)}
              >
                <div className="faq-trigger-main">
                  <span className="faq-category-pill">FAQ 0{idx + 1}</span>
                  <span className="faq-question">{faq.question}</span>
                </div>
                <span className="faq-toggle-icon" aria-hidden="true">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                    <polyline points="6 9 12 15 18 9" />
                  </svg>
                </span>
              </button>
              <div className="faq-panel">
                <p>{faq.answer}</p>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
