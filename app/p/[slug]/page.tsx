import React from 'react';
import { notFound } from 'next/navigation';
import { Metadata } from 'next';
import { prisma } from '@/lib/prisma';
import VisualPageRenderer from '@/components/admin/visual-builder/VisualPageRenderer';
import { getDefaultStarterSections, PageSection } from '@/components/admin/visual-builder/builderTypes';
import JsonLdHead from '@/components/seo/JsonLdHead';
import {
  generateBreadcrumbSchema,
  generateWebPageSchema,
} from '@/lib/seo/schemaGenerator';
import { runScheduledPublishingIfDue } from '@/lib/cms/scheduler';
import { sanitizeCmsHtml } from '@/lib/security/sanitizeHtml';

export const dynamic = 'force-dynamic';

interface PageProps {
  params: { slug: string };
  searchParams?: { preview?: string };
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const [page, seo] = await Promise.all([
    prisma.page.findUnique({ where: { slug: params.slug } }),
    prisma.seoMetadata.findUnique({
      where: { entityType_entitySlug: { entityType: 'page', entitySlug: params.slug } },
    }),
  ]);

  if (!page || page.deletedAt) {
    return {
      title: 'Page Not Found — Neptune Automatic',
    };
  }

  return {
    title: seo?.title || `${page.title} — Neptune Automatic`,
    description:
      seo?.description ||
      page.description ||
      `Learn more about ${page.title} from Neptune Automatic Pvt. Ltd., India's premier manufacturer of access automation and smart parking systems.`,
    alternates: seo?.canonicalUrl ? { canonical: seo.canonicalUrl } : undefined,
    robots: seo ? { index: seo.robotsIndex, follow: seo.robotsFollow } : undefined,
    openGraph: {
      title: seo?.ogTitle || seo?.title || page.title,
      description: seo?.ogDescription || seo?.description || page.description || '',
      images: seo?.ogImage ? [seo.ogImage] : page.featuredImage ? [page.featuredImage] : [],
    },
  };
}

export default async function DynamicVisualPage({ params, searchParams }: PageProps) {
  await runScheduledPublishingIfDue();
  const page = await prisma.page.findUnique({
    where: { slug: params.slug },
  });

  if (!page || page.deletedAt || (page.status !== 'published' && searchParams?.preview !== 'true')) {
    notFound();
  }

  let customSchema: string | Record<string, any> | null = null;
  try {
    const seo = await prisma.seoMetadata.findUnique({
      where: {
        entityType_entitySlug: {
          entityType: 'page',
          entitySlug: params.slug,
        },
      },
    });
    if (seo?.schemaJson) {
      customSchema = seo.schemaJson;
    }
  } catch {}

  const pageSchema =
    customSchema ||
    generateWebPageSchema({
      pageType: 'WebPage',
      title: `${page.title} — Neptune Automatic`,
      description: `Learn more about ${page.title} from Neptune Automatic Pvt. Ltd.`,
      url: `/p/${page.slug}/`,
    });

  const breadcrumbSchema = generateBreadcrumbSchema({
    breadcrumbs: [
      { name: 'Home', url: '/' },
      { name: page.title },
    ],
  });

  let parsedSections: PageSection[] = [];
  if (page.contentJson) {
    try {
      const raw = JSON.parse(page.contentJson);
      if (Array.isArray(raw)) {
        parsedSections = raw;
      } else if (raw.sections && Array.isArray(raw.sections)) {
        parsedSections = raw.sections;
      }
    } catch (e) {
      console.error('Failed to parse page contentJson:', e);
    }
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

  // Prefer visual sections when built, otherwise render sanitized HTML
  if (parsedSections.length === 0 && page.contentHtml && page.contentHtml.trim().length > 0) {
    return (
      <>
        <JsonLdHead schema={pageSchema} />
        <JsonLdHead schema={breadcrumbSchema} />
        {!page.headerVisible && <style>{`.site-header { display: none !important; }`}</style>}
        {!page.footerVisible && <style>{`.site-footer { display: none !important; }`}</style>}
        <main
          className={`dynamic-page-main ${page.cssClass || ''}`}
          style={{ minHeight: '60vh', backgroundColor: '#F8FAFC', padding: page.headerVisible ? '120px 0 80px 0' : '40px 0 80px 0', ...bgStyle }}
        >
          {page.customCss && <style dangerouslySetInnerHTML={{ __html: page.customCss }} />}
          <div style={{ maxWidth: maxWidthStyle, margin: '0 auto', padding: page.fullWidth ? '0' : '0 20px' }}>
            <header style={{ marginBottom: '32px', borderBottom: '1px solid #E2E8F0', paddingBottom: '20px' }}>
              <div style={{ fontSize: '0.85rem', color: '#64748B', marginBottom: '8px' }}>
                <a href="/" style={{ color: '#01358B', textDecoration: 'none' }}>Home</a> &nbsp;/&nbsp; <span>{page.title}</span>
              </div>
              <h1 style={{ fontSize: '2.5rem', fontWeight: 800, color: '#0A1128', margin: '0 0 12px 0', lineHeight: 1.2 }}>
                {page.title}
              </h1>
            </header>

            <article
              className="prose prose-slate max-w-none"
              style={{
                fontSize: '1.05rem',
                lineHeight: 1.75,
                color: '#334155',
              }}
              dangerouslySetInnerHTML={{ __html: sanitizeCmsHtml(page.contentHtml) }}
            />
          </div>
          {page.customJs && <script dangerouslySetInnerHTML={{ __html: page.customJs }} />}
        </main>
      </>
    );
  }

  // Fallback to starter sections if both empty
  if (parsedSections.length === 0) {
    parsedSections = getDefaultStarterSections();
  }

  return (
    <>
      <JsonLdHead schema={pageSchema} />
      <JsonLdHead schema={breadcrumbSchema} />
      {!page.headerVisible && <style>{`.site-header { display: none !important; }`}</style>}
      {!page.footerVisible && <style>{`.site-footer { display: none !important; }`}</style>}
      <div
        className={`dynamic-page-wrapper ${page.cssClass || ''}`}
        style={{ minHeight: '60vh', paddingTop: page.headerVisible ? '96px' : '0px', paddingBottom: '3rem', ...bgStyle }}
      >
        <div style={{ maxWidth: maxWidthStyle, margin: '0 auto' }}>
          <VisualPageRenderer
            sections={parsedSections}
            customCss={page.customCss}
            customJs={page.customJs}
          />
        </div>
      </div>
    </>
  );
}
