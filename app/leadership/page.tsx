import React from 'react';
import { Metadata } from 'next';
import LeadershipView from '@/components/about/LeadershipView';
import JsonLdHead from '@/components/seo/JsonLdHead';
import {
  generateBreadcrumbSchema,
  generateLeadershipProfileSchema,
  generateOrganizationSchema,
} from '@/lib/seo/schemaGenerator';
import { getCmsPageOverride } from '@/lib/cms/pageOverride';
import CmsOverrideRenderer from '@/components/cms/CmsOverrideRenderer';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Executive Leadership Team | Neptune Automatic',
  description:
    'Meet the leadership team behind Neptune Automatic: Founder & MD Mr. Deepak Kapoor and our engineering management guiding India’s access automation sector.',
  keywords: [
    'Deepak Kapoor Neptune',
    'Neptune Automatic Leadership',
    'FAAC India Founder',
    'Access Automation Directors India',
  ],
};

export default async function LeadershipPage({ searchParams }: { searchParams?: { preview?: string } }) {
  const cmsOverride = await getCmsPageOverride('leadership', searchParams?.preview === 'true');
  const leadershipSchema = generateLeadershipProfileSchema();
  const organizationSchema = generateOrganizationSchema();
  const breadcrumbSchema = generateBreadcrumbSchema({
    breadcrumbs: [
      { name: 'Home', url: '/' },
      { name: 'Executive Leadership' },
    ],
  });

  return (
    <>
      <JsonLdHead schema={leadershipSchema} />
      <JsonLdHead schema={organizationSchema} />
      <JsonLdHead schema={breadcrumbSchema} />
      {cmsOverride ? <CmsOverrideRenderer page={cmsOverride} /> : <LeadershipView />}
    </>
  );
}
