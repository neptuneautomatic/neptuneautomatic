'use client';

import React, { createContext, useContext } from 'react';
import { DEFAULT_SITE_CONFIG, PublicSiteConfig } from '@/lib/siteConfig';

const SiteConfigContext = createContext<PublicSiteConfig>(DEFAULT_SITE_CONFIG);

export function SiteConfigProvider({
  config,
  children,
}: {
  config: PublicSiteConfig;
  children: React.ReactNode;
}) {
  return (
    <SiteConfigContext.Provider value={config || DEFAULT_SITE_CONFIG}>
      {children}
    </SiteConfigContext.Provider>
  );
}

export function useSiteConfig(): PublicSiteConfig {
  return useContext(SiteConfigContext);
}
