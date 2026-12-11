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

interface PageProps {
  params: { slug: string };
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const page = await prisma.page.findUnique({
    where: { slug: params.slug },
  });

  if (!page) {
    return {
      title: 'Page Not Found — Neptune Automatic',
    };
  }

  return {
    title: `${page.title} — Neptune Automatic`,
    description: `Learn more about ${page.title} from Neptune Automatic Pvt. Ltd., India's premier manufacturer of access automation and smart parking systems.`,
  };
}

export default async function DynamicVisualPage({ params }: PageProps) {
  const page = await prisma.page.findUnique({
    where: { slug: params.slug },
  });

  if (!page) {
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

  // If page has custom HTML from editor
  if (page.contentHtml && page.contentHtml.trim().length > 0) {
    return (
      <>
        <JsonLdHead schema={pageSchema} />
        <JsonLdHead schema={breadcrumbSchema} />
        <main className="dynamic-page-main" style={{ minHeight: '60vh', backgroundColor: '#F8FAFC', padding: '40px 0 80px 0' }}>
        {page.customCss && <style dangerouslySetInnerHTML={{ __html: page.customCss }} />}
        <div style={{ maxWidth: '1100px', margin: '0 auto', padding: '0 20px' }}>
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
            dangerouslySetInnerHTML={{ __html: page.contentHtml }}
          />
        </div>
        {page.customJs && <script dangerouslySetInnerHTML={{ __html: page.customJs }} />}
      </main>
      </>
    );
  }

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

  // Fallback to starter sections if contentJson was empty but page exists
  if (parsedSections.length === 0) {
    parsedSections = getDefaultStarterSections();
  }

  return (
    <>
      <JsonLdHead schema={pageSchema} />
      <JsonLdHead schema={breadcrumbSchema} />
      <div className="dynamic-page-wrapper" style={{ minHeight: '60vh', paddingBottom: '3rem' }}>
        <VisualPageRenderer
          sections={parsedSections}
          customCss={page.customCss}
          customJs={page.customJs}
        />
      </div>
    </>
  );
}
