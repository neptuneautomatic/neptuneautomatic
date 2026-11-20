import React from 'react';
import { Metadata } from 'next';
import EventsTimelineView from '@/components/events/EventsTimelineView';
import JsonLdHead from '@/components/seo/JsonLdHead';
import { generateEventSchema, generateBreadcrumbSchema } from '@/lib/seo/schemaGenerator';

export const metadata: Metadata = {
  title: 'Industry Events, Exhibitions & Trade Summits | Neptune Automatic',
  description:
    'Explore Neptune Automatic’s timeline of upcoming and past exhibitions, including IFSEC 2026, ELECRAMA 2027, Fire & Security India Expo (FSIE) 2026, and Elecrama 2025.',
  keywords: [
    'Neptune Automatic Events',
    'IFSEC India 2026 Security',
    'ELECRAMA 2027 Automation',
    'Fire & Security India Expo FSIE 2026',
    'Elecrama 2025 Automation',
    'Perimeter Security Trade Summits',
  ],
};

export default function EventsPage() {
  // Google Official Event Schema (IFSEC 2026)
  const ifsecEvent = generateEventSchema({
    title: 'IFSEC India 2026 — Homeland Security & Perimeter Protection Expo',
    description: 'South Asia’s Premier Security Summit showcasing crash-tested hostile vehicle mitigation, deep-mount hydraulic road blockers, and optical speed gates.',
    image: '/assets/images/slide3-bollards.webp',
    eventDetails: {
      startDate: '2026-12-10T10:00:00+05:30',
      endDate: '2026-12-12T18:00:00+05:30',
      locationName: 'Bharat Mandapam (ITPO Convention Complex)',
      streetAddress: 'Pragati Maidan',
      addressLocality: 'New Delhi',
      addressRegion: 'Delhi NCR',
      postalCode: '110001',
      addressCountry: 'IN',
      ticketUrl: '/events/ifsec-2026',
      price: 0,
      currency: 'INR',
      performerName: 'Neptune Automatic Engineering Delegation',
    },
  });

  // Google Official Breadcrumb Schema
  const breadcrumbSchema = generateBreadcrumbSchema({
    breadcrumbs: [
      { name: 'Home', url: '/' },
      { name: 'Events & Trade Summits' },
    ],
  });

  return (
    <>
      <JsonLdHead schema={ifsecEvent} />
      <JsonLdHead schema={breadcrumbSchema} />
      <EventsTimelineView />
    </>
  );
}
