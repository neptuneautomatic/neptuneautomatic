import type { Metadata } from 'next';
import { Lexend } from 'next/font/google';
import './globals.css';
import { ModalProvider } from '@/context/ModalContext';
import SiteShell from '@/components/layout/SiteShell';
import UniversalBreadcrumbs from '@/components/seo/UniversalBreadcrumbs';
import WebsiteTracker from '@/components/tracking/WebsiteTracker';
import { Suspense } from 'react';

const lexend = Lexend({
  subsets: ['latin'],
  weight: ['300', '400', '500', '600', '700', '800'],
  variable: '--font-lexend',
  display: 'swap',
});

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://www.neptuneautomatic.com';

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: "Neptune Automatic — India's Premier Access Automation & Smart Parking Solutions",
  description:
    "Neptune Automatic Pvt. Ltd. (NAPL) is India's leading turnkey manufacturer of automatic boom barriers, crash-rated bollards, intelligent parking management systems (PMS), and perimeter security automation since 2005.",
  keywords: [
    'Boom Barriers',
    'Automatic Bollards',
    'Parking Management System',
    'Parking Management Solutions',
    'PMS India',
    'Crash Rated Bollards',
    'FASTag Parking',
    'Neptune Automatic',
    'Hostile Vehicle Mitigation',
    'Pedestrian Speed Gates',
  ],
  alternates: {
    canonical: './',
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
  openGraph: {
    type: 'website',
    locale: 'en_IN',
    url: SITE_URL,
    siteName: 'Neptune Automatic Pvt. Ltd.',
    title: "Neptune Automatic — India's Premier Access Automation & Smart Parking Solutions",
    description:
      "Turnkey manufacturer of automatic boom barriers, crash-rated bollards, FASTag smart parking management solutions, and pedestrian turnstiles.",
    images: [
      {
        url: '/assets/images/neptune-logo.png',
        width: 1200,
        height: 630,
        alt: 'Neptune Automatic Pvt. Ltd.',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: "Neptune Automatic — Access Automation & Smart Parking Solutions",
    description:
      "Turnkey manufacturer of automatic boom barriers, crash-rated bollards, and FASTag smart parking systems in India.",
    images: ['/assets/images/neptune-logo.png'],
  },
  icons: {
    icon: '/favicon.ico',
    apple: '/favicon.png',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" data-theme="light" className={lexend.variable}>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Lexend:wght@300;400;500;600;700;800&display=swap"
          rel="stylesheet"
        />
        <meta name="theme-color" content="#D32628" />
      </head>
      <body>
        <Suspense fallback={null}>
          <WebsiteTracker />
        </Suspense>
        <UniversalBreadcrumbs />
        <ModalProvider>
          <SiteShell>{children}</SiteShell>
        </ModalProvider>
      </body>
    </html>
  );
}
