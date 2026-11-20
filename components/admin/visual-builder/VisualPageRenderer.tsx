'use client';

import React from 'react';
import { PageSection, PageColumn } from './builderTypes';
import ElementRenderer, { compileInlineStyles } from './ElementRenderer';

interface VisualPageRendererProps {
  sections: PageSection[];
  customCss?: string | null;
  customJs?: string | null;
}

export default function VisualPageRenderer({
  sections,
  customCss,
  customJs,
}: VisualPageRendererProps) {
  return (
    <div className="neptune-page-builder-root" style={{ width: '100%', overflowX: 'hidden' }}>
      {/* Page-wide Custom CSS Injection */}
      {customCss && (
        <style dangerouslySetInnerHTML={{ __html: customCss }} />
      )}

      {/* Render Sections */}
      {sections.map((section) => {
        const sectionStyle = compileInlineStyles(section.style);
        const isBoxed = section.containerWidth !== 'full';

        return (
          <section
            key={section.id}
            id={section.id}
            className={`builder-section ${section.cssClass || ''}`}
            style={{
              position: 'relative',
              width: '100%',
              backgroundColor: section.style.backgroundColor,
              ...sectionStyle,
            }}
          >
            {/* Section Direct Custom CSS */}
            {section.customCss && (
              <style dangerouslySetInnerHTML={{ __html: section.customCss }} />
            )}

            <div
              className="builder-section-container"
              style={{
                maxWidth: isBoxed ? '1280px' : '100%',
                margin: '0 auto',
                width: '100%',
              }}
            >
              {/* Columns Grid / Flex */}
              <div
                className="builder-columns-row"
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  gap: '2rem',
                  alignItems: 'stretch',
                }}
              >
                {section.columns.map((column: PageColumn) => {
                  const colStyle = compileInlineStyles(column.style);

                  // Calculate flex basis based on column width
                  const flexBasis = column.widthPercent
                    ? `calc(${column.widthPercent}% - 1.5rem)`
                    : '100%';

                  return (
                    <div
                      key={column.id}
                      className="builder-column"
                      style={{
                        flex: `1 1 ${flexBasis}`,
                        minWidth: '280px',
                        display: 'flex',
                        flexDirection: 'column',
                        ...colStyle,
                      }}
                    >
                      {column.elements.map((element) => (
                        <ElementRenderer
                          key={element.id}
                          element={element}
                          isEditing={false}
                        />
                      ))}
                    </div>
                  );
                })}
              </div>
            </div>
          </section>
        );
      })}

      {/* Page-wide Custom JavaScript Injection */}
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
