import React from 'react';
import { Metadata } from 'next';
import WhyNeptuneView from '@/components/about/WhyNeptuneView';
import JsonLdHead from '@/components/seo/JsonLdHead';
import { generateOrganizationSchema, generateBreadcrumbSchema } from '@/lib/seo/schemaGenerator';

export const metadata: Metadata = {
  title: 'Why Neptune Automatic | 30+ Years Engineering Heritage',
  description:
    'Discover why India’s premier infrastructure developers, EPC consultants, and government institutions trust Neptune Automatic for access automation, crash bollards, and parking solutions.',
  keywords: [
    'Why Neptune Automatic',
    'Neptune Group Legacy',
    'FAAC India Partnership',
    'Make in India Boom Barriers',
    'ASTM M50 Crash Rated Bollards India',
    'Automatic Access Systems Manufacturer',
  ],
};

export default function WhyNeptunePage() {
  const organizationSchema = generateOrganizationSchema({
    description: 'Neptune Automatic’s 30+ year engineering legacy in high-security perimeter protection and parking technology in India.',
  });

  const breadcrumbSchema = generateBreadcrumbSchema({
    breadcrumbs: [
      { name: 'Home', url: '/' },
      { name: 'Why Neptune' },
    ],
  });

  return (
    <>
      <JsonLdHead schema={organizationSchema} />
      <JsonLdHead schema={breadcrumbSchema} />
      <WhyNeptuneView />
    </>
  );
}
