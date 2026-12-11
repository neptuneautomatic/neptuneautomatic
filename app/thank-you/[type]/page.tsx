import React, { Suspense } from 'react';
import { Metadata } from 'next';
import ThankYouView from '@/components/thank-you/ThankYouView';
import { THANK_YOU_CONFIGS } from '@/data/thankYouConfigs';

interface PageProps {
  params: {
    type: string;
  };
}

export function generateStaticParams() {
  return Object.keys(THANK_YOU_CONFIGS).map((type) => ({ type }));
}

export function generateMetadata({ params }: PageProps): Metadata {
  const cfg = THANK_YOU_CONFIGS[params.type] || THANK_YOU_CONFIGS.enquiry;
  return {
    title: `${cfg.title} | Neptune Automatic`,
    description: cfg.subtitle,
    robots: {
      index: false,
      follow: false,
      nocache: true,
      googleBot: {
        index: false,
        follow: false,
        noimageindex: true,
      },
    },
  };
}

export default function ThankYouTypePage({ params }: PageProps) {
  return (
    <Suspense fallback={null}>
      <ThankYouView type={params.type} />
    </Suspense>
  );
}
