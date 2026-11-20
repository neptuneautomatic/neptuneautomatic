import React from 'react';
import { notFound } from 'next/navigation';
import { Metadata } from 'next';
import { prisma } from '@/lib/prisma';
import VisualPageRenderer from '@/components/admin/visual-builder/VisualPageRenderer';
import { getDefaultStarterSections, PageSection } from '@/components/admin/visual-builder/builderTypes';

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
    <div className="dynamic-page-wrapper" style={{ minHeight: '60vh', paddingBottom: '3rem' }}>
      <VisualPageRenderer
        sections={parsedSections}
        customCss={page.customCss}
        customJs={page.customJs}
      />
    </div>
  );
}
