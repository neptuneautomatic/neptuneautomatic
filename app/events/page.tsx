import React from 'react';
import { Metadata } from 'next';
import EventsTimelineView from '@/components/events/EventsTimelineView';
import { fetchAllMergedEventsFromDb } from '@/lib/events/dbEventMapper';
import JsonLdHead from '@/components/seo/JsonLdHead';
import { generateEventSchema, generateBreadcrumbSchema } from '@/lib/seo/schemaGenerator';

export const dynamic = 'force-dynamic';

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

export default async function EventsPage() {
  const mergedEvents = await fetchAllMergedEventsFromDb();
  const eventItems = mergedEvents.map((ev, idx) => {
    const startDate =
      ev.slug === 'fsie-2026'
        ? '2026-09-03T10:00:00+05:30'
        : ev.slug === 'fsie-2025'
        ? '2025-09-18T10:00:00+05:30'
        : ev.slug === 'ifsec-2026'
        ? '2026-12-03T10:00:00+05:30'
        : ev.year === '2025'
        ? '2025-02-22T10:00:00+05:30'
        : '2027-02-13T10:00:00+05:30';
    const endDate =
      ev.slug === 'fsie-2026'
        ? '2026-09-05T18:00:00+05:30'
        : ev.slug === 'fsie-2025'
        ? '2025-09-20T18:00:00+05:30'
        : ev.slug === 'ifsec-2026'
        ? '2026-12-05T18:00:00+05:30'
        : ev.year === '2025'
        ? '2025-02-26T18:00:00+05:30'
        : '2027-02-17T18:00:00+05:30';
    const { '@context': _, ...eventObj } = generateEventSchema({
      title: ev.title,
      description: ev.description,
      image: ev.image,
      eventDetails: {
        startDate,
        endDate,
        locationName: ev.venueName,
        streetAddress: ev.location,
        addressLocality: ev.city,
        addressRegion: ev.state,
        postalCode: '110001',
        addressCountry: 'IN',
        ticketUrl: `/events/${ev.slug}`,
        price: 0,
        currency: 'INR',
        performerName: 'Neptune Automatic Engineering Delegation',
      },
    });
    return {
      '@type': 'ListItem',
      position: idx + 1,
      item: eventObj,
    };
  });

  const eventsCollectionSchema = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    '@id': 'https://www.neptuneautomatic.com/events/#events',
    name: 'Industry Events, Exhibitions & Trade Summits | Neptune Automatic',
    description:
      'Timeline of Neptune Automatic exhibitions including IFSEC India, ELECRAMA, and Fire & Security India Expo.',
    url: 'https://www.neptuneautomatic.com/events/',
    mainEntity: {
      '@type': 'ItemList',
      numberOfItems: eventItems.length,
      itemListElement: eventItems,
    },
  };

  // Google Official Breadcrumb Schema
  const breadcrumbSchema = generateBreadcrumbSchema({
    breadcrumbs: [
      { name: 'Home', url: '/' },
      { name: 'Events & Trade Summits' },
    ],
  });

  return (
    <>
      <JsonLdHead schema={eventsCollectionSchema} />
      <JsonLdHead schema={breadcrumbSchema} />
      <EventsTimelineView events={mergedEvents} />
    </>
  );
}
