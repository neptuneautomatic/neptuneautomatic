import React from 'react';
import VisualPageRenderer from '@/components/admin/visual-builder/VisualPageRenderer';
import { PageSection } from '@/components/admin/visual-builder/builderTypes';
import { CmsPageOverride } from '@/lib/cms/pageOverride';
import { sanitizeCmsHtml } from '@/lib/security/sanitizeHtml';

export default function CmsOverrideRenderer({ page }: { page: CmsPageOverride }) {
  let sections: PageSection[] = [];
  if (page.contentJson) {
    try {
      const parsed = JSON.parse(page.contentJson);
      if (Array.isArray(parsed)) sections = parsed;
      else if (parsed && Array.isArray(parsed.sections)) sections = parsed.sections;
    } catch {}
  }

  let bgStyle: React.CSSProperties = {};
  if (page.backgroundConfigJson) {
    try {
      const bg = JSON.parse(page.backgroundConfigJson);
      if (bg.backgroundColor) bgStyle.backgroundColor = bg.backgroundColor;
      if (bg.backgroundImage) {
        bgStyle.backgroundImage = `url(${bg.backgroundImage})`;
        bgStyle.backgroundSize = bg.backgroundSize || 'cover';
      }
    } catch {}
  }

  const maxWidthStyle =
    page.fullWidth || page.contentWidth === 'full'
      ? '100%'
      : page.contentWidth === 'narrow'
        ? '860px'
        : '1240px';

  return (
    <div
      className={`cms-page-override ${page.cssClass || ''}`}
      style={{
        minHeight: '60vh',
        paddingTop: page.headerVisible ? '100px' : '24px',
        paddingBottom: '64px',
        ...bgStyle,
      }}
    >
      {!page.headerVisible && (
        <style>{`.site-header { display: none !important; }`}</style>
      )}
      {!page.footerVisible && (
        <style>{`.site-footer { display: none !important; }`}</style>
      )}
      {page.customCss && <style dangerouslySetInnerHTML={{ __html: page.customCss }} />}

      <div style={{ maxWidth: maxWidthStyle, margin: '0 auto', padding: page.fullWidth ? '0' : '0 20px' }}>
        {sections.length > 0 ? (
          <VisualPageRenderer sections={sections} />
        ) : (
          <article
            className="prose prose-slate max-w-none"
            style={{ lineHeight: 1.75, color: '#334155' }}
            dangerouslySetInnerHTML={{ __html: sanitizeCmsHtml(page.contentHtml) }}
          />
        )}
      </div>

      {page.customJs && <script dangerouslySetInnerHTML={{ __html: page.customJs }} />}
    </div>
  );
}
