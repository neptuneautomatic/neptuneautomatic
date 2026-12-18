import React from 'react';
import { Metadata } from 'next';
import ClienteleView from '@/components/clientele/ClienteleView';
import JsonLdHead from '@/components/seo/JsonLdHead';
import {
  generateBreadcrumbSchema,
  generateOrganizationSchema,
  generateWebPageSchema,
} from '@/lib/seo/schemaGenerator';
import { getDbClients } from '@/lib/clients/getDbClients';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Clientele & Landmark Deployments | Neptune Automatic',
  description:
    'Trusted by over 100+ premier establishments across India including Airports Authority of India (AAI), DRDO, Reserve Bank of India (RBI), DLF CyberCity, Reliance Industries, TCS, and luxury hotel chains.',
  keywords: [
    'Neptune Automatic Clientele',
    'Perimeter Security Clients India',
    'Boom Barrier Clients',
    'Automatic Bollard Installations',
    'AAI Airport Security',
    'RBI Vault Security',
    'DLF Cybercity Parking',
    'G20 Bharat Mandapam Security',
  ],
  openGraph: {
    title: 'Clientele & Landmark Deployments | Neptune Automatic',
    description:
      'Over 1,500+ mission-critical access automation and parking management installations across India’s leading corporate and public institutions.',
    images: ['/assets/images/neptune-logo.png'],
  },
};

export default async function ClientelePage() {
  const clients = await getDbClients();
  const organizationSchema = generateOrganizationSchema();
  const collectionSchema = generateWebPageSchema({
    pageType: 'CollectionPage',
    title: 'Clientele & Landmark Deployments | Neptune Automatic',
    description:
      'Trusted by 100+ premier establishments across India including AAI, DRDO, RBI, DLF CyberCity, Reliance Industries, and TCS.',
    url: '/clientele/',
    mainEntity: organizationSchema,
  });
  const breadcrumbSchema = generateBreadcrumbSchema({
    breadcrumbs: [
      { name: 'Home', url: '/' },
      { name: 'Clientele' },
    ],
  });

  return (
    <>
      <JsonLdHead schema={collectionSchema} />
      <JsonLdHead schema={organizationSchema} />
      <JsonLdHead schema={breadcrumbSchema} />
      <ClienteleView initialClients={clients} />
    </>
  );
}
