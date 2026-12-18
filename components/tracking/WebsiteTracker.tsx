'use client';

import React, { useEffect, useRef } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';

// Declare global tracking function on window
declare global {
  interface Window {
    naplTrack: (eventName: string, metadata?: Record<string, any>, elementInfo?: { id?: string; type?: string; text?: string }) => void;
    naplVisitorId?: string;
    naplSessionId?: string;
  }
}

const VISITOR_COOKIE_KEY = 'napl_vid';
const SESSION_STORAGE_KEY = 'napl_sid';
const SESSION_TIMESTAMP_KEY = 'napl_sid_time';
const SESSION_TIMEOUT_MS = 30 * 60 * 1000; // 30 minutes inactivity timeout

function getOrCreateVisitorId(): string {
  if (typeof window === 'undefined') return '';
  let vid = localStorage.getItem(VISITOR_COOKIE_KEY);
  if (!vid) {
    vid = `vid_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
    try {
      localStorage.setItem(VISITOR_COOKIE_KEY, vid);
      document.cookie = `${VISITOR_COOKIE_KEY}=${vid}; path=/; max-age=${365 * 24 * 60 * 60}; SameSite=Lax`;
    } catch {}
  }
  return vid;
}

function getOrCreateSessionId(): string {
  if (typeof window === 'undefined') return '';
  const now = Date.now();
  let sid = sessionStorage.getItem(SESSION_STORAGE_KEY);
  const lastActiveStr = sessionStorage.getItem(SESSION_TIMESTAMP_KEY);
  const lastActive = lastActiveStr ? parseInt(lastActiveStr, 10) : 0;

  // If expired (>30 mins inactivity), generate a fresh session ID
  if (!sid || (lastActive && now - lastActive > SESSION_TIMEOUT_MS)) {
    sid = `sid_${now}_${Math.random().toString(36).substring(2, 9)}`;
    try {
      sessionStorage.setItem(SESSION_STORAGE_KEY, sid);
    } catch {}
  }

  // Update last active timestamp
  try {
    sessionStorage.setItem(SESSION_TIMESTAMP_KEY, now.toString());
  } catch {}

  return sid;
}

export default function WebsiteTracker() {
  const pathname = usePathname();
  const searchParams = useSearchParams();

  // In-memory batch queue
  const queueRef = useRef<any[]>([]);
  const batchTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const activePageRef = useRef<string>('');
  const pageEnterTimeRef = useRef<number>(Date.now());
  const maxScrollRef = useRef<number>(0);
  const scrollMilestonesReported = useRef<Set<number>>(new Set());
  const formStateRef = useRef<{ formSlug: string; started: boolean; lastField: string; submitted: boolean } | null>(null);

  // Send queued events to /api/tracking/collect/
  const flushQueue = () => {
    if (queueRef.current.length === 0) return;
    const eventsToSend = [...queueRef.current];
    queueRef.current = [];

    const payload = JSON.stringify({ events: eventsToSend });

    // Use sendBeacon if supported and navigating away, else fallback to fetch with keepalive
    if (typeof navigator !== 'undefined' && navigator.sendBeacon) {
      const blob = new Blob([payload], { type: 'application/json' });
      const sent = navigator.sendBeacon('/api/tracking/collect/', blob);
      if (sent) return;
    }

    fetch('/api/tracking/collect/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: payload,
      keepalive: true,
    }).catch(() => {
      // Re-queue on network failure
      queueRef.current = [...eventsToSend, ...queueRef.current];
    });
  };

  // Schedule debounced flush
  const scheduleFlush = () => {
    if (batchTimeoutRef.current) return;
    batchTimeoutRef.current = setTimeout(() => {
      batchTimeoutRef.current = null;
      flushQueue();
    }, 2500);
  };

  // Dispatch an event
  const trackEvent = (
    eventName: string,
    metadata: Record<string, any> = {},
    elementInfo: { id?: string; type?: string; text?: string } = {},
    immediate = false,
    coords?: { xPercent?: number; yPercent?: number }
  ) => {
    if (typeof window === 'undefined') return;

    // Do not track inside the admin dashboard to avoid skewing public analytics
    if (window.location.pathname.startsWith('/admin')) return;

    const vid = getOrCreateVisitorId();
    const sid = getOrCreateSessionId();

    const evt = {
      eventId: `evt_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      eventName,
      sessionId: sid,
      visitorId: vid,
      pageUrl: window.location.pathname,
      pageTitle: document.title,
      referrer: document.referrer || '',
      elementId: elementInfo.id || null,
      elementType: elementInfo.type || null,
      elementText: elementInfo.text ? elementInfo.text.substring(0, 150) : null,
      timestamp: new Date().toISOString(),
      metadata: {
        ...metadata,
        searchQuery: window.location.search || undefined,
      },
      deviceType: window.innerWidth < 768 ? 'mobile' : window.innerWidth < 1024 ? 'tablet' : 'desktop',
      screenWidth: window.innerWidth,
      screenHeight: window.innerHeight,
      xPercent: coords?.xPercent,
      yPercent: coords?.yPercent,
    };

    queueRef.current.push(evt);

    if (immediate) {
      flushQueue();
    } else {
      scheduleFlush();
    }
  };

  // Expose window.naplTrack globally for components (e.g. AI chatbot, QuoteModal, CartDrawer)
  useEffect(() => {
    window.naplVisitorId = getOrCreateVisitorId();
    window.naplSessionId = getOrCreateSessionId();
    window.naplTrack = (eventName, metadata, elementInfo) => {
      trackEvent(eventName, metadata, elementInfo, false);
    };

    return () => {
      flushQueue();
    };
  }, []);

  // Handle Route Changes (Page View + Page Leave of previous route)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (pathname.startsWith('/admin')) return;

    const currentUrl = pathname + (searchParams?.toString() ? `?${searchParams.toString()}` : '');

    // Record page leave for previous page
    if (activePageRef.current && activePageRef.current !== currentUrl) {
      const dwellSeconds = Math.max(1, Math.floor((Date.now() - pageEnterTimeRef.current) / 1000));
      trackEvent(
        'page_leave',
        {
          dwellTimeSeconds: dwellSeconds,
          maxScrollDepth: maxScrollRef.current,
        },
        {},
        true
      );
    }

    // Reset scroll & timing states for new page
    activePageRef.current = currentUrl;
    pageEnterTimeRef.current = Date.now();
    maxScrollRef.current = 0;
    scrollMilestonesReported.current = new Set();

    // Check UTM parameters on landing
    const utms: Record<string, string> = {};
    searchParams?.forEach((val, key) => {
      if (key.startsWith('utm_')) utms[key] = val;
    });

    // Collect legitimate browser environment diagnostics exposed by W3C APIs (zero fingerprinting)
    const navAny = navigator as any;
    const perfNav = typeof performance !== 'undefined' && performance.getEntriesByType
      ? (performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined)
      : undefined;
    const loadTimeMs = perfNav && perfNav.loadEventEnd > 0
      ? Math.round(perfNav.loadEventEnd - perfNav.startTime)
      : undefined;

    // Record page_view
    trackEvent(
      'page_view',
      {
        ...utms,
        url: currentUrl,
        screenRes: `${window.screen?.width || window.innerWidth}x${window.screen?.height || window.innerHeight}`,
        viewport: `${window.innerWidth}x${window.innerHeight}`,
        dpr: Number((window.devicePixelRatio || 1).toFixed(2)),
        connectionType: navAny?.connection?.effectiveType || undefined,
        deviceMemoryGb: typeof navAny?.deviceMemory === 'number' ? navAny.deviceMemory : undefined,
        hardwareConcurrency: typeof navigator?.hardwareConcurrency === 'number' ? navigator.hardwareConcurrency : undefined,
        loadTimeMs,
      },
      {},
      true
    );

    // Flush any pending events on unload or tab hidden
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        const dwellSeconds = Math.max(1, Math.floor((Date.now() - pageEnterTimeRef.current) / 1000));
        trackEvent('page_leave', { dwellTimeSeconds: dwellSeconds, maxScrollDepth: maxScrollRef.current }, {}, true);
        flushQueue();
      }
    };

    const handleBeforeUnload = () => {
      const dwellSeconds = Math.max(1, Math.floor((Date.now() - pageEnterTimeRef.current) / 1000));
      trackEvent('page_leave', { dwellTimeSeconds: dwellSeconds, maxScrollDepth: maxScrollRef.current }, {}, true);
      flushQueue();
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('beforeunload', handleBeforeUnload);

    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('beforeunload', handleBeforeUnload);
    };
  }, [pathname, searchParams]);

  // Global Interaction Delegated Listeners (Clicks, Downloads, CTAs, Dead Clicks, Heatmap)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (pathname.startsWith('/admin')) return;

    let lastClickTime = 0;
    let clickCount = 0;

    const handleClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target) return;

      const docHeight = Math.max(document.body.scrollHeight, document.documentElement.scrollHeight, 1);
      const xPercent = (e.clientX / window.innerWidth) * 100;
      const yPercent = ((e.clientY + window.scrollY) / docHeight) * 100;

      // Find closest interactive element
      const interactiveEl = target.closest('a, button, [role="button"], input[type="submit"], input[type="button"], select');

      if (interactiveEl) {
        const tagName = interactiveEl.tagName.toLowerCase();
        const elText = (interactiveEl.textContent || (interactiveEl as HTMLInputElement).value || '').trim();
        const href = (interactiveEl as HTMLAnchorElement).href || '';
        const elId = interactiveEl.id || undefined;

        // Check if CTA
        const isCta =
          interactiveEl.hasAttribute('data-cta') ||
          interactiveEl.classList.contains('btn') ||
          interactiveEl.classList.contains('primary') ||
          /quote|enquiry|contact|brochure|demo|catalog|rfq/i.test(elText);

        // Check for File Downloads
        const isDownload = /\.(pdf|zip|dwg|doc|docx|xls|xlsx)($|\?)/i.test(href);
        if (isDownload) {
          trackEvent(
            'file_download',
            {
              fileName: href.split('/').pop()?.split('?')[0] || 'document.pdf',
              fileUrl: href,
              featureKey: 'brochure_download_engine',
            },
            { id: elId, type: 'download', text: elText },
            true,
            { xPercent, yPercent }
          );
          return;
        }

        // Check for WhatsApp
        if (href.includes('wa.me') || href.includes('whatsapp.com')) {
          trackEvent(
            'whatsapp_click',
            { targetUrl: href, featureKey: 'whatsapp_quick_chat' },
            { id: elId, type: 'whatsapp', text: elText },
            true,
            { xPercent, yPercent }
          );
          return;
        }

        // Check for Phone Dial
        if (href.startsWith('tel:')) {
          trackEvent(
            'phone_call_click',
            { phoneNumber: href.replace('tel:', ''), featureKey: 'phone_call_action' },
            { id: elId, type: 'tel', text: elText },
            true,
            { xPercent, yPercent }
          );
          return;
        }

        // Check for Email Mailto
        if (href.startsWith('mailto:')) {
          trackEvent(
            'email_click',
            { emailAddress: href.replace('mailto:', '') },
            { id: elId, type: 'mailto', text: elText },
            true,
            { xPercent, yPercent }
          );
          return;
        }

        // Primary CTA vs Normal Button Click
        if (isCta) {
          trackEvent(
            'cta_click',
            { targetUrl: href || undefined },
            { id: elId, type: tagName, text: elText },
            false,
            { xPercent, yPercent }
          );
        } else {
          trackEvent(
            'button_click',
            { targetUrl: href || undefined },
            { id: elId, type: tagName, text: elText },
            false,
            { xPercent, yPercent }
          );
        }
      } else {
        // Detect Dead Clicks (Non-interactive element click with rapid clicking)
        const now = Date.now();
        if (now - lastClickTime < 600) {
          clickCount++;
        } else {
          clickCount = 1;
        }
        lastClickTime = now;

        if (clickCount >= 2) {
          trackEvent(
            'dead_click',
            { elementTag: target.tagName.toLowerCase(), rapidClicks: clickCount },
            { type: target.tagName.toLowerCase(), text: target.textContent?.trim().substring(0, 50) },
            false,
            { xPercent, yPercent }
          );
          clickCount = 0;
        }
      }
    };

    document.addEventListener('click', handleClick, { passive: true });
    return () => document.removeEventListener('click', handleClick);
  }, [pathname]);

  // Passive Scroll Depth Listener (Milestones: 25%, 50%, 75%, 100%)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (pathname.startsWith('/admin')) return;

    let ticking = false;

    const handleScroll = () => {
      if (!ticking) {
        window.requestAnimationFrame(() => {
          const docHeight = Math.max(document.body.scrollHeight, document.documentElement.scrollHeight) - window.innerHeight;
          if (docHeight > 0) {
            const currentScrollPercent = Math.min(100, Math.max(0, Math.round((window.scrollY / docHeight) * 100)));
            if (currentScrollPercent > maxScrollRef.current) {
              maxScrollRef.current = currentScrollPercent;
            }

            const milestones = [25, 50, 75, 100];
            for (const m of milestones) {
              if (currentScrollPercent >= m && !scrollMilestonesReported.current.has(m)) {
                scrollMilestonesReported.current.add(m);
                trackEvent('scroll_milestone', { depthPercentage: m });
              }
            }
          }
          ticking = false;
        });
        ticking = true;
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [pathname]);

  // Form Interaction & Abandonment Listener
  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (pathname.startsWith('/admin')) return;

    const handleFocusIn = (e: FocusEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target || !['INPUT', 'SELECT', 'TEXTAREA'].includes(target.tagName)) return;

      const form = target.closest('form');
      if (!form) return;

      const formSlug = form.getAttribute('data-form') || form.id || form.name || 'general-contact';
      const fieldId = (target as HTMLInputElement).name || target.id || target.tagName.toLowerCase();

      if (!formStateRef.current || formStateRef.current.formSlug !== formSlug) {
        formStateRef.current = {
          formSlug,
          started: true,
          lastField: fieldId,
          submitted: false,
        };
        trackEvent('form_start', { formSlug, fieldId, featureKey: 'contact_form_landing' });
      } else {
        formStateRef.current.lastField = fieldId;
        trackEvent('form_field_focus', { formSlug, fieldId });
      }
    };

    const handleSubmit = (e: SubmitEvent) => {
      const form = e.target as HTMLFormElement | null;
      if (!form) return;
      const formSlug = form.getAttribute('data-form') || form.id || form.name || 'general-contact';

      if (formStateRef.current) {
        formStateRef.current.submitted = true;
      }
      trackEvent('form_submit', { formSlug, featureKey: 'contact_form_landing' }, {}, true);
    };

    document.addEventListener('focusin', handleFocusIn, { passive: true });
    document.addEventListener('submit', handleSubmit, { passive: true });

    return () => {
      document.removeEventListener('focusin', handleFocusIn);
      document.removeEventListener('submit', handleSubmit);

      // Check form abandonment on unmount/route change
      if (formStateRef.current && formStateRef.current.started && !formStateRef.current.submitted) {
        trackEvent('form_abandon', {
          formSlug: formStateRef.current.formSlug,
          lastInteractedField: formStateRef.current.lastField,
        });
        formStateRef.current = null;
      }
    };
  }, [pathname]);

  // Technical Runtime Error Listeners
  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (pathname.startsWith('/admin')) return;

    const handleJsError = (e: ErrorEvent) => {
      trackEvent('javascript_error', {
        message: e.message || 'Script error',
        stack: e.error?.stack || undefined,
        line: e.lineno,
        column: e.colno,
      });
    };

    const handleRejection = (e: PromiseRejectionEvent) => {
      trackEvent('javascript_error', {
        message: String(e.reason?.message || e.reason || 'Unhandled Promise Rejection'),
        stack: e.reason?.stack || undefined,
      });
    };

    window.addEventListener('error', handleJsError);
    window.addEventListener('unhandledrejection', handleRejection);

    return () => {
      window.removeEventListener('error', handleJsError);
      window.removeEventListener('unhandledrejection', handleRejection);
    };
  }, [pathname]);

  return null; // Headless component
}
