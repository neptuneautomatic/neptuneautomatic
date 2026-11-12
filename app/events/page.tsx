import React from 'react';
import { Metadata } from 'next';
import EventsTimelineView from '@/components/events/EventsTimelineView';
import JsonLdHead from '@/components/seo/JsonLdHead';
import { generateEventSchema, generateBreadcrumbSchema } from '@/lib/seo/schemaGenerator';

export const metadata: Metadata = {
  title: 'Industry Events, Exhibitions & Trade Summits | Neptune Automatic',
  description:
    'Explore Neptune Automatic’s timeline of upcoming and past exhibitions, including the G20 Leaders’ Summit perimeter security, Elecrama, TrafficInfraTech, and IFSEC India.',
  keywords: [
    'Neptune Automatic Events',
    'Upcoming TrafficInfraTech Expo 2026',
    'IFSEC India 2026 Security',
    'Elecrama 2025 Automation',
    'G20 Leaders Summit Security Hardening',
    'Homeland Security Trade Summits',
  ],
};

export default function EventsPage() {
  // Google Official Event Schema (TrafficInfraTech 2026)
  const trafficInfraTechEvent = generateEventSchema({
    title: 'TrafficInfraTech Expo 2026 — Smart Mobility & FASTag Parking',
    description: 'South Asia’s Largest Traffic Tech Summit showcasing turnkey FASTag multi-lane tolling, optical ANPR, and ultrasonic parking guidance systems.',
    image: '/assets/images/slide4-parking-management.webp',
    eventDetails: {
      startDate: '2026-11-18T10:00:00+05:30',
      endDate: '2026-11-20T18:00:00+05:30',
      locationName: 'Bombay Exhibition Centre (NESCO)',
      streetAddress: 'Western Express Highway, Goregaon East',
      addressLocality: 'Mumbai',
      addressRegion: 'Maharashtra',
      postalCode: '400063',
      addressCountry: 'IN',
      ticketUrl: '/events/',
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
      <JsonLdHead schema={trafficInfraTechEvent} />
      <JsonLdHead schema={breadcrumbSchema} />
      <EventsTimelineView />
    </>
  );
}
