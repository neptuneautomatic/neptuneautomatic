'use client';

import React from 'react';
import { PageSection, PageColumn, ElementStyle } from './builderTypes';
import ElementRenderer, { compileInlineStyles } from './ElementRenderer';

interface VisualPageRendererProps {
  sections: PageSection[];
  customCss?: string | null;
  customJs?: string | null;
}

function buildCssDeclarations(obj: Record<string, any> | undefined): string {
  if (!obj) return '';
  const map: Record<string, string> = {
    fontSize: 'font-size',
    textAlign: 'text-align',
    width: 'width',
    maxWidth: 'max-width',
    minHeight: 'min-height',
    paddingTop: 'padding-top',
    paddingRight: 'padding-right',
    paddingBottom: 'padding-bottom',
    paddingLeft: 'padding-left',
    marginTop: 'margin-top',
    marginRight: 'margin-right',
    marginBottom: 'margin-bottom',
    marginLeft: 'margin-left',
    flexDirection: 'flex-direction',
    order: 'order',
    display: 'display',
  };

  const parts: string[] = [];
  for (const [k, prop] of Object.entries(map)) {
    if (obj[k] !== undefined && obj[k] !== '') {
      parts.push(`${prop}: ${obj[k]} !important;`);
    }
  }
  if (obj.hidden === true) parts.push('display: none !important;');
  return parts.join(' ');
}

function generateResponsiveStylesheet(sections: PageSection[]): string {
  const tabletRules: string[] = [];
  const mobileRules: string[] = [];
  const hoverRules: string[] = [];

  const collectNode = (id: string, style?: ElementStyle) => {
    if (!style) return;
    if (style.hoverBackgroundColor || style.hoverTextColor) {
      hoverRules.push(
        `[data-vb-id="${id}"]:hover { ${
          style.hoverBackgroundColor ? `background-color: ${style.hoverBackgroundColor} !important;` : ''
        } ${style.hoverTextColor ? `color: ${style.hoverTextColor} !important;` : ''} }`
      );
    }
    const tDecl = buildCssDeclarations(style.responsive?.tablet);
    if (tDecl) tabletRules.push(`[data-vb-id="${id}"] { ${tDecl} }`);
    const mDecl = buildCssDeclarations(style.responsive?.mobile);
    if (mDecl) mobileRules.push(`[data-vb-id="${id}"] { ${mDecl} }`);
  };

  for (const sec of sections) {
    collectNode(sec.id, sec.style);
    for (const col of sec.columns || []) {
      collectNode(col.id, col.style);
      for (const el of col.elements || []) {
        collectNode(el.id, el.style);
      }
    }
  }

  return `
    @media (min-width: 1025px) { .vb-hide-desktop { display: none !important; } }
    @media (max-width: 1024px) {
      .vb-hide-tablet { display: none !important; }
      ${tabletRules.join('\n')}
    }
    @media (max-width: 767px) {
      .vb-hide-mobile { display: none !important; }
      ${mobileRules.join('\n')}
    }
    ${hoverRules.join('\n')}
    .vb-motion-fade-up { animation: vbFadeUp 0.55s ease both; }
    .vb-motion-zoom-in { animation: vbZoomIn 0.45s ease both; }
    .vb-motion-fade-in { animation: vbFadeIn 0.5s ease both; }
    @keyframes vbFadeUp { from { opacity: 0; transform: translateY(16px); } to { opacity: 1; transform: translateY(0); } }
    @keyframes vbZoomIn { from { opacity: 0; transform: scale(0.96); } to { opacity: 1; transform: scale(1); } }
    @keyframes vbFadeIn { from { opacity: 0; } to { opacity: 1; } }
  `;
}

export default function VisualPageRenderer({
  sections,
  customCss,
  customJs,
}: VisualPageRendererProps) {
  const responsiveCss = generateResponsiveStylesheet(sections);

  return (
    <div className="neptune-page-builder-root" style={{ width: '100%', overflowX: 'hidden' }}>
      <style dangerouslySetInnerHTML={{ __html: responsiveCss }} />
      {customCss && <style dangerouslySetInnerHTML={{ __html: customCss }} />}

      {sections.map((section) => {
        const sectionStyle = compileInlineStyles(section.style);
        const isBoxed = section.containerWidth !== 'full';
        const isGrid = section.layout === 'grid';

        return (
          <section
            key={section.id}
            id={section.cssId || section.id}
            data-vb-id={section.id}
            className={[
              'builder-section',
              section.cssClass || '',
              section.style?.hideOnDesktop ? 'vb-hide-desktop' : '',
              section.style?.hideOnTablet ? 'vb-hide-tablet' : '',
              section.style?.hideOnMobile ? 'vb-hide-mobile' : '',
            ].filter(Boolean).join(' ')}
            style={{
              position: 'relative',
              width: '100%',
              backgroundColor: section.style?.backgroundColor,
              ...sectionStyle,
            }}
          >
            {section.customCss && (
              <style dangerouslySetInnerHTML={{ __html: section.customCss }} />
            )}

            {section.style?.backgroundVideoUrl && (
              <video
                autoPlay
                loop
                muted
                playsInline
                style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', zIndex: 0 }}
                src={section.style.backgroundVideoUrl}
              />
            )}

            <div
              className="builder-section-container"
              style={{
                position: 'relative',
                zIndex: 1,
                maxWidth: isBoxed ? section.style?.maxWidth || '1280px' : '100%',
                margin: '0 auto',
                width: '100%',
              }}
            >
              <div
                className="builder-columns-row"
                style={{
                  display: isGrid ? 'grid' : 'flex',
                  flexWrap: isGrid ? undefined : section.style?.flexWrap || 'wrap',
                  flexDirection: isGrid ? undefined : (section.style?.flexDirection as any) || 'row',
                  justifyContent: section.style?.justifyContent || 'flex-start',
                  alignItems: section.style?.alignItems || 'stretch',
                  gridTemplateColumns: isGrid ? section.style?.gridTemplateColumns || 'repeat(auto-fit, minmax(260px, 1fr))' : undefined,
                  gap: section.style?.gap || '24px',
                  columnGap: section.style?.columnGap,
                  rowGap: section.style?.rowGap,
                }}
              >
                {section.columns.map((column: PageColumn) => {
                  const colStyle = compileInlineStyles(column.style);
                  const flexBasis = column.widthPercent ? `calc(${column.widthPercent}% - 1.25rem)` : '100%';

                  return (
                    <div
                      key={column.id}
                      data-vb-id={column.id}
                      className="builder-column"
                      style={{
                        flex: isGrid ? undefined : `1 1 ${flexBasis}`,
                        minWidth: '240px',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: column.style?.gap || '12px',
                        ...colStyle,
                      }}
                    >
                      {column.elements.map((element) => (
                        <ElementRenderer key={element.id} element={element} isEditing={false} />
                      ))}
                    </div>
                  );
                })}
              </div>
            </div>
          </section>
        );
      })}

      {customJs && (
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){ try { ${customJs} } catch(e){ console.error("Page custom JS error:", e); } })();`,
          }}
        />
      )}
    </div>
  );
}
