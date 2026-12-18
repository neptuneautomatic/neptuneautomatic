import React from 'react';
import { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getAllEventSlugs } from '@/data/eventsData';
import { fetchAllMergedEventsFromDb, fetchMergedEventBySlug } from '@/lib/events/dbEventMapper';
import EventDetailView from '@/components/events/EventDetailView';
import JsonLdHead from '@/components/seo/JsonLdHead';
import { generateEventSchema, generateBreadcrumbSchema } from '@/lib/seo/schemaGenerator';

export const dynamic = 'force-dynamic';

interface PageProps {
  params: {
    slug: string;
  };
  searchParams?: {
    preview?: string;
  };
}

export function generateStaticParams() {
  return getAllEventSlugs().map((slug) => ({
    slug,
  }));
}

export async function generateMetadata({ params, searchParams }: PageProps): Promise<Metadata> {
  const event = await fetchMergedEventBySlug(params.slug, searchParams?.preview === 'true');
  if (!event) {
    return {
      title: 'Event Not Found | Neptune Automatic',
    };
  }

  return {
    title: `${event.shortName} — ${event.title} | Neptune Automatic`,
    description: event.description,
    alternates: {
      canonical: `/events/${event.slug}`,
    },
    robots: {
      index: true,
      follow: true,
    },
    keywords: [
      event.shortName,
      event.title,
      event.category,
      event.venueName,
      event.city,
      'Neptune Automatic Events',
      'Perimeter Security Exhibition India',
      'Make in India Automation',
    ],
    openGraph: {
      title: `${event.shortName} | Neptune Automatic`,
      description: event.description,
      url: `/events/${event.slug}`,
      images: [event.image],
    },
    twitter: {
      card: 'summary_large_image',
      title: `${event.shortName} | Neptune Automatic`,
      description: event.description,
      images: [event.image],
    },
  };
}

export default async function EventPage({ params, searchParams }: PageProps) {
  const preview = searchParams?.preview === 'true';
  const [event, allEvents] = await Promise.all([
    fetchMergedEventBySlug(params.slug, preview),
    fetchAllMergedEventsFromDb(preview),
  ]);
  if (!event) {
    notFound();
  }

  // Generate Google Official Event Schema
  const eventSchema = generateEventSchema({
    title: event.title,
    description: event.description,
    image: event.image,
    eventDetails: {
      startDate:
        event.slug === 'fsie-2026'
          ? '2026-09-03T10:00:00+05:30'
          : event.slug === 'fsie-2025'
          ? '2025-09-18T10:00:00+05:30'
          : event.slug === 'ifsec-2026'
          ? '2026-12-03T10:00:00+05:30'
          : event.year === '2025'
          ? '2025-02-22T10:00:00+05:30'
          : '2027-02-13T10:00:00+05:30',
      endDate:
        event.slug === 'fsie-2026'
          ? '2026-09-05T18:00:00+05:30'
          : event.slug === 'fsie-2025'
          ? '2025-09-20T18:00:00+05:30'
          : event.slug === 'ifsec-2026'
          ? '2026-12-05T18:00:00+05:30'
          : event.year === '2025'
          ? '2025-02-26T18:00:00+05:30'
          : '2027-02-17T18:00:00+05:30',
      locationName: event.venueName,
      streetAddress: event.location,
      addressLocality: event.city,
      addressRegion: event.state,
      postalCode: '110001',
      addressCountry: 'IN',
      ticketUrl: `/events/${event.slug}`,
      price: 0,
      currency: 'INR',
      performerName: 'Neptune Automatic Engineering Delegation',
    },
  });

  const breadcrumbSchema = generateBreadcrumbSchema({
    breadcrumbs: [
      { name: 'Home', url: '/' },
      { name: 'Events', url: '/events' },
      { name: event.shortName },
    ],
  });

  return (
    <>
      <JsonLdHead schema={eventSchema} />
      <JsonLdHead schema={breadcrumbSchema} />
      <EventDetailView event={event} relatedEvents={allEvents} />
    </>
  );
}
