'use client';

import React from 'react';
import { usePathname } from 'next/navigation';
import Header from './Header';
import Footer from './Footer';
import QuoteModal from '@/components/modals/QuoteModal';
import DatasheetModal from '@/components/modals/DatasheetModal';
import TenderCadModal from '@/components/modals/TenderCadModal';
import SearchModal from '@/components/modals/SearchModal';
import VideoModal from '@/components/modals/VideoModal';
import FloatingActions from './FloatingActions';
import AnimationOrchestrator from './AnimationOrchestrator';
import { useModal } from '@/context/ModalContext';
import { useSiteConfig } from '@/context/SiteConfigContext';
import VisualPageRenderer from '@/components/admin/visual-builder/VisualPageRenderer';

export default function SiteShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isAdmin = pathname?.startsWith('/admin');
  const { openDatasheet } = useModal();
  const siteConfig = useSiteConfig();

  // Global listener for any datasheet/sheet/PDF download trigger in the DOM
  React.useEffect(() => {
    const handleGlobalClick = (e: MouseEvent) => {
      if (!e.isTrusted) return;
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
        return;
      }

      const anchor = target.closest('a[href]') as HTMLAnchorElement | null;
      if (anchor && !anchor.hasAttribute('data-bypass-otp')) {
        const href = anchor.getAttribute('href') || '';
        const isSheetDownload =
          anchor.hasAttribute('download') ||
          /\.(pdf)($|\?)/i.test(href) ||
          href.includes('/api/datasheet');
        if (isSheetDownload) {
          e.preventDefault();
          const label =
            anchor.getAttribute('title') ||
            anchor.textContent?.trim() ||
            'Neptune Technical Datasheet';
          openDatasheet({ productName: label, datasheetUrl: href });
        }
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
      <AnimationOrchestrator pathname={pathname} />
      {siteConfig.headerTemplateSections && siteConfig.headerTemplateSections.length > 0 ? (
        <header className="site-header-custom">
          <VisualPageRenderer sections={siteConfig.headerTemplateSections} />
        </header>
      ) : (
        <Header />
      )}
      <main id="main-content">
        <div key={pathname || 'root'} className="page-transition-enter">
          {children}
        </div>
      </main>
      {siteConfig.footerTemplateSections && siteConfig.footerTemplateSections.length > 0 ? (
        <footer className="site-footer-custom">
          <VisualPageRenderer sections={siteConfig.footerTemplateSections} />
        </footer>
      ) : (
        <Footer />
      )}
      <QuoteModal />
      <DatasheetModal />
      <TenderCadModal />
      <SearchModal />
      <VideoModal />
      <FloatingActions />
    </>
  );
}
