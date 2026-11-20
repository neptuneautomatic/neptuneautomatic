import React from 'react';
import { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getEventBySlug, getAllEventSlugs } from '@/data/eventsData';
import EventDetailView from '@/components/events/EventDetailView';
import JsonLdHead from '@/components/seo/JsonLdHead';
import { generateEventSchema, generateBreadcrumbSchema } from '@/lib/seo/schemaGenerator';

interface PageProps {
  params: {
    slug: string;
  };
}

export function generateStaticParams() {
  return getAllEventSlugs().map((slug) => ({
    slug,
  }));
}

export function generateMetadata({ params }: PageProps): Metadata {
  const event = getEventBySlug(params.slug);
  if (!event) {
    return {
      title: 'Event Not Found | Neptune Automatic',
    };
  }

  return {
    title: `${event.shortName} — ${event.title} | Neptune Automatic`,
    description: event.description,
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
      images: [event.image],
    },
  };
}

export default function EventPage({ params }: PageProps) {
  const event = getEventBySlug(params.slug);
  if (!event) {
    notFound();
  }

  // Generate Google Official Event Schema
  const eventSchema = generateEventSchema({
    title: event.title,
    description: event.description,
    image: event.image,
    eventDetails: {
      startDate: event.year === '2026' ? '2026-12-10T10:00:00+05:30' : '2027-02-13T10:00:00+05:30',
      endDate: event.year === '2026' ? '2026-12-12T18:00:00+05:30' : '2027-02-17T18:00:00+05:30',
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
      <EventDetailView event={event} />
    </>
  );
}
