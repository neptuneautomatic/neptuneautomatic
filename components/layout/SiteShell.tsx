'use client';

import React from 'react';
import { usePathname } from 'next/navigation';
import Header from './Header';
import Footer from './Footer';
import CartDrawer from '@/components/cart/CartDrawer';
import QuoteModal from '@/components/modals/QuoteModal';
import DatasheetModal from '@/components/modals/DatasheetModal';
import SearchModal from '@/components/modals/SearchModal';
import VideoModal from '@/components/modals/VideoModal';
import FloatingActions from './FloatingActions';
import { useModal } from '@/context/ModalContext';

export default function SiteShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isAdmin = pathname?.startsWith('/admin');
  const { openDatasheet } = useModal();

  // Global listener for any [data-download-datasheet] or [data-datasheet] attribute in the DOM
  React.useEffect(() => {
    const handleGlobalClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target) return;
      const datasheetBtn = target.closest('[data-download-datasheet], [data-datasheet]');
      if (datasheetBtn) {
        e.preventDefault();
        const productName =
          datasheetBtn.getAttribute('data-download-datasheet') ||
          datasheetBtn.getAttribute('data-datasheet') ||
          datasheetBtn.getAttribute('title') ||
          'Neptune Access Solution';
        const modelCode = datasheetBtn.getAttribute('data-model') || undefined;
        const datasheetUrl = datasheetBtn.getAttribute('data-url') || undefined;
        openDatasheet({ productName, modelCode, datasheetUrl });
      }
    };

    document.addEventListener('click', handleGlobalClick);
    return () => document.removeEventListener('click', handleGlobalClick);
  }, [openDatasheet]);

  if (isAdmin) {
    return <>{children}</>;
  }

  return (
    <>
      <Header />
      <main id="main-content">{children}</main>
      <Footer />
      <CartDrawer />
      <QuoteModal />
      <DatasheetModal />
      <SearchModal />
      <VideoModal />
      <FloatingActions />
    </>
  );
}
