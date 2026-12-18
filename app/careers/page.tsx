import React from 'react';
import { Metadata } from 'next';
import CareersView from '@/components/careers/CareersView';
import JsonLdHead from '@/components/seo/JsonLdHead';
import {
  generateBreadcrumbSchema,
  generateOrganizationSchema,
  generateWebPageSchema,
} from '@/lib/seo/schemaGenerator';
import { getCmsPageOverride } from '@/lib/cms/pageOverride';
import CmsOverrideRenderer from '@/components/cms/CmsOverrideRenderer';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Careers at Neptune Automatic | Talent Network & Opportunities',
  description:
    'Join Neptune Automatic’s talent network. Submit your resume for future opportunities across access automation, physical perimeter security, and engineering across India.',
  keywords: [
    'Neptune Automatic Careers',
    'Automation Engineering Careers India',
    'Security Systems Engineering Jobs',
    'Boom Barrier Engineering Jobs',
    'Hardware Engineering Talent Network',
  ],
};

export default async function CareersPage({ searchParams }: { searchParams?: { preview?: string } }) {
  const cmsOverride = await getCmsPageOverride('careers', searchParams?.preview === 'true');
  const organizationSchema = generateOrganizationSchema();
  const webPageSchema = generateWebPageSchema({
    pageType: 'WebPage',
    title: 'Careers at Neptune Automatic | Talent Network & Opportunities',
    description:
      'Join Neptune Automatic’s talent network across access automation, physical perimeter security, and engineering across India.',
    url: '/careers/',
    mainEntity: organizationSchema,
  });
  const breadcrumbSchema = generateBreadcrumbSchema({
    breadcrumbs: [
      { name: 'Home', url: '/' },
      { name: 'Careers & Opportunities' },
    ],
  });

  return (
    <>
      <JsonLdHead schema={webPageSchema} />
      <JsonLdHead schema={organizationSchema} />
      <JsonLdHead schema={breadcrumbSchema} />
      {cmsOverride ? <CmsOverrideRenderer page={cmsOverride} /> : <CareersView />}
    </>
  );
}
