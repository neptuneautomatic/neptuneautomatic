import React from 'react';
import { Metadata } from 'next';
import WhyNeptuneView from '@/components/about/WhyNeptuneView';
import JsonLdHead from '@/components/seo/JsonLdHead';
import {
  generateOrganizationSchema,
  generateBreadcrumbSchema,
  generateWebPageSchema,
} from '@/lib/seo/schemaGenerator';
import { getCmsPageOverride } from '@/lib/cms/pageOverride';
import CmsOverrideRenderer from '@/components/cms/CmsOverrideRenderer';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Why Neptune Automatic | 20+ Years of Excellence | Parking, Security & Access Management',
  description:
    'Established in 2005, Neptune Automatic is a leading company in India for Parking Management, Security and Access automation, offering Pedestrian Access, Vehicle Movement Control, Hostile Vehicle Mitigation and Parking Management Solutions.',
  keywords: [
    'Why Neptune Automatic',
    'Automatic Boom Barrier India',
    'Parking Management Solutions',
    'Make in India Boom Barriers',
    'Hostile Vehicle Mitigation',
    'Security and Access Automation',
  ],
};

export default async function WhyNeptunePage({ searchParams }: { searchParams?: { preview?: string } }) {
  const cmsOverride = await getCmsPageOverride('why-neptune', searchParams?.preview === 'true');
  const organizationSchema = generateOrganizationSchema({
    description: 'Neptune Automatic’s 20+ year engineering legacy in high-security perimeter protection and parking technology in India.',
  });

  const breadcrumbSchema = generateBreadcrumbSchema({
    breadcrumbs: [
      { name: 'Home', url: '/' },
      { name: 'Why Neptune' },
    ],
  });

  const aboutPageSchema = generateWebPageSchema({
    pageType: 'AboutPage',
    title: 'Why Neptune Automatic | 20+ Years of Engineering Excellence',
    description:
      'Established in 2005, Neptune Automatic is a leading Indian company for Parking Management, Security and Access Automation.',
    url: '/why-neptune/',
    mainEntity: organizationSchema,
  });

  return (
    <>
      <JsonLdHead schema={aboutPageSchema} />
      <JsonLdHead schema={organizationSchema} />
      <JsonLdHead schema={breadcrumbSchema} />
      {cmsOverride ? <CmsOverrideRenderer page={cmsOverride} /> : <WhyNeptuneView />}
    </>
  );
}
