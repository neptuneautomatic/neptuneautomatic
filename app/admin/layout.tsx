import type { Metadata } from 'next';
import React from 'react';
import './admin.css';
import AdminLayoutClient from './components/AdminLayoutClient';

export const metadata: Metadata = {
  title: 'Restricted Portal | Neptune Automatic',
  description: 'Private administrative backend. Search engines and automated AI indexing prohibited.',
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
  other: {
    robots: 'noindex, nofollow, noarchive, nosnippet, noimageindex, noai, noimageai',
    CCBot: 'noindex, nofollow',
    GPTBot: 'noindex, nofollow, noai',
  },
};

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return <AdminLayoutClient>{children}</AdminLayoutClient>;
}
