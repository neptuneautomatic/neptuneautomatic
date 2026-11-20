'use client';

import React, { Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import VisualPageBuilder from '@/components/admin/visual-builder/VisualPageBuilder';

function VisualBuilderWrapper() {
  const searchParams = useSearchParams();
  const pageId = searchParams.get('id');

  return <VisualPageBuilder initialPageId={pageId} />;
}

export default function AdminBuilderPage() {
  return (
    <Suspense
      fallback={
        <div
          style={{
            height: '100vh',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: '#0F172A',
            color: '#F8FAFC',
            fontFamily: 'sans-serif',
          }}
        >
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: '2rem', marginBottom: '12px' }}>🎨</div>
            <div style={{ fontSize: '1.1rem', fontWeight: 700 }}>Initializing Neptune Visual Studio...</div>
          </div>
        </div>
      }
    >
      <VisualBuilderWrapper />
    </Suspense>
  );
}
