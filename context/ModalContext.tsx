'use client';

import React, { createContext, useContext, useState, ReactNode } from 'react';

export interface VideoModalData {
  videoId: string;
  title: string;
}

export interface DatasheetModalData {
  productName: string;
  modelCode?: string;
  categoryName?: string;
  datasheetUrl?: string;
  slug?: string;
  categorySlug?: string;
}

export interface TenderCadModalData {
  productName: string;
  modelCode?: string;
  categoryName?: string;
  slug?: string;
  categorySlug?: string;
}

interface ModalContextType {
  isQuoteOpen: boolean;
  quoteProduct: string;
  openQuote: (productName?: string) => void;
  closeQuote: () => void;

  isDatasheetOpen: boolean;
  datasheetData: DatasheetModalData | null;
  openDatasheet: (data?: DatasheetModalData | string) => void;
  closeDatasheet: () => void;

  isTenderCadOpen: boolean;
  tenderCadData: TenderCadModalData | null;
  openTenderCad: (data?: TenderCadModalData | string) => void;
  closeTenderCad: () => void;

  isVideoOpen: boolean;
  videoData: VideoModalData | null;
  openVideo: (videoId: string, title?: string) => void;
  closeVideo: () => void;

  isSearchOpen: boolean;
  openSearch: () => void;
  closeSearch: () => void;
}

const ModalContext = createContext<ModalContextType | undefined>(undefined);

export function ModalProvider({ children }: { children: ReactNode }) {
  const [isQuoteOpen, setIsQuoteOpen] = useState(false);
  const [quoteProduct, setQuoteProduct] = useState('');

  const [isDatasheetOpen, setIsDatasheetOpen] = useState(false);
  const [datasheetData, setDatasheetData] = useState<DatasheetModalData | null>(null);

  const [isTenderCadOpen, setIsTenderCadOpen] = useState(false);
  const [tenderCadData, setTenderCadData] = useState<TenderCadModalData | null>(null);

  const [isVideoOpen, setIsVideoOpen] = useState(false);
  const [videoData, setVideoData] = useState<VideoModalData | null>(null);

  const [isSearchOpen, setIsSearchOpen] = useState(false);

  const openQuote = (productName = '') => {
    setQuoteProduct(productName);
    setIsQuoteOpen(true);
  };

  const closeQuote = () => {
    setIsQuoteOpen(false);
    setQuoteProduct('');
  };

  const openDatasheet = (data?: DatasheetModalData | string) => {
    if (typeof data === 'string') {
      setDatasheetData({ productName: data });
    } else if (data) {
      setDatasheetData(data);
    } else {
      setDatasheetData({ productName: 'Neptune Product Specification' });
    }
    setIsDatasheetOpen(true);
  };

  const closeDatasheet = () => {
    setIsDatasheetOpen(false);
    setDatasheetData(null);
  };

  const openTenderCad = (data?: TenderCadModalData | string) => {
    if (typeof data === 'string') {
      setTenderCadData({ productName: data });
    } else if (data) {
      setTenderCadData(data);
    } else {
      setTenderCadData({ productName: 'Neptune Product Solution' });
    }
    setIsTenderCadOpen(true);
  };

  const closeTenderCad = () => {
    setIsTenderCadOpen(false);
    setTenderCadData(null);
  };

  const openVideo = (videoId: string, title = '') => {
    setVideoData({ videoId, title });
    setIsVideoOpen(true);
  };

  const closeVideo = () => {
    setIsVideoOpen(false);
    setVideoData(null);
  };

  const openSearch = () => setIsSearchOpen(true);
  const closeSearch = () => setIsSearchOpen(false);

  return (
    <ModalContext.Provider
      value={{
        isQuoteOpen,
        quoteProduct,
        openQuote,
        closeQuote,
        isDatasheetOpen,
        datasheetData,
        openDatasheet,
        closeDatasheet,
        isTenderCadOpen,
        tenderCadData,
        openTenderCad,
        closeTenderCad,
        isVideoOpen,
        videoData,
        openVideo,
        closeVideo,
        isSearchOpen,
        openSearch,
        closeSearch,
      }}
    >
      {children}
    </ModalContext.Provider>
  );
}

export function useModal() {
  const context = useContext(ModalContext);
  if (!context) {
    throw new Error('useModal must be used within a ModalProvider');
  }
  return context;
}
