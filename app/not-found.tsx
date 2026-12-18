import React from 'react';
import type { Metadata } from 'next';
import Gamified404View from '@/components/common/Gamified404View';

export const metadata: Metadata = {
  title: 'Page Not Found (404) | Neptune Automatic',
  description:
    "Oops! The page you're looking for doesn't exist or may have been moved. Please check the URL or return to our homepage to continue exploring.",
  robots: {
    index: false,
    follow: false,
    nocache: true,
    noarchive: true,
    nosnippet: true,
    noimageindex: true,
    googleBot: {
      index: false,
      follow: false,
      noarchive: true,
      nosnippet: true,
      noimageindex: true,
    },
  },
};

export default function NotFoundPage() {
  return <Gamified404View />;
}
