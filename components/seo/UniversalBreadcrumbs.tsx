'use client';

import React from 'react';
import { usePathname } from 'next/navigation';

const BASE_URL = 'https://www.neptuneautomatic.com';

// Human-friendly title mapper for common paths
const ROUTE_LABELS: Record<string, string> = {
  products: 'Products Catalog',
  blogs: 'Engineering Blogs',
  events: 'Summits & Events',
  contact: 'Contact & Regional Offices',
  'why-neptune': 'Why Neptune Automatic',
  careers: 'Careers & Opportunities',
  clientele: 'Client References & Deployments',
  videos: 'Video Showcase & Demonstrations',
  leadership: 'Corporate Leadership Team',
  'privacy-policy': 'Privacy Policy',
  cart: 'Request for Quotation Cart',
  'parking-management-systems': 'Parking Management Systems (CloudPMS)',
  'parking-management-solutions': 'Parking Management Solutions',
  'parking-management-system': 'Parking Management Solutions',
  'automatic-boom-barrier': 'Automatic Boom Barriers',
  'crash-rated-bollards': 'Crash Rated Bollards',
  'turnstiles-speed-gates': 'Turnstiles & Speed Gates',
  'access-control-rfid': 'RFID & Biometric Access Control',
  'anpr-license-plate-recognition': 'ANPR & Vehicle Identification',
  'tyre-killers-road-blockers': 'Tyre Killers & Road Blockers',
  'hostile-vehicle-mitigation': 'Hostile Vehicle Mitigation',
  'automatic-tyre-killer': 'Automatic Tyre Killer',
  'automatic-bollard': 'High Security Automatic Bollard',
  'gate-motors': 'Gate Motors',
  'sliding-motor': 'Sliding Motor',
  'gate-motor': 'Sliding Motor',
  'swing-motor': 'Swing Motor',
  'electromechanical-operators': 'Electromechanical Operators',
  'hydraulic-operators': 'Hydraulic Operators',
  'swing-barriers': 'Swing Barriers',
  'parking-counting-solutions': 'Parking Information System',
  'parking-guidance-solutions': 'Parking Guidance System',
  'signal-and-flashing-lights': 'Traffic Signal Lights',
  'traffic-signal-lights-flashing-lights': 'Traffic Signal Lights',
};

function formatSlugToTitle(slug: string): string {
  if (ROUTE_LABELS[slug]) return ROUTE_LABELS[slug];
  return slug
    .split('-')
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}

export default function UniversalBreadcrumbs() {
  const pathname = usePathname();

  // Do not render breadcrumb schema on admin management routes
  if (!pathname || pathname.startsWith('/admin')) {
    return null;
  }

  // Normalize path segments (ignoring empty strings and trailing slashes)
  const segments = pathname.split('/').filter(Boolean);

  const breadcrumbItems = [
    {
      '@type': 'ListItem',
      position: 1,
      name: 'Home',
      item: `${BASE_URL}/`,
    },
  ];

  let accumulatedPath = '';
  segments.forEach((seg, idx) => {
    accumulatedPath += `/${seg}`;
    const isLast = idx === segments.length - 1;
    const name = formatSlugToTitle(seg);
    const itemObj: Record<string, any> = {
      '@type': 'ListItem',
      position: idx + 2,
      name,
    };
    if (!isLast || segments.length > 0) {
      itemObj.item = `${BASE_URL}${accumulatedPath}/`;
    }
    breadcrumbItems.push(itemObj as any);
  });

  const breadcrumbListSchema = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: breadcrumbItems,
  };

  return (
    <script
      id="universal-breadcrumb-schema"
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbListSchema) }}
    />
  );
}
