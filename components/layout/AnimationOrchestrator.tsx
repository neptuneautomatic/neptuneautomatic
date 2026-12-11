'use client';

import React, { useEffect, useRef, useState } from 'react';

interface AnimationOrchestratorProps {
  pathname: string | null;
}

const EXCLUDED_SELECTOR =
  '.hero-slider-section, .category-hero-banner, .page-banner-section, .prod-detail-hero-card';

export default function AnimationOrchestrator({ pathname }: AnimationOrchestratorProps) {
  const [routeSweepKey, setRouteSweepKey] = useState(0);
  const initialMountRef = useRef(true);

  useEffect(() => {
    if (initialMountRef.current) {
      initialMountRef.current = false;
      return;
    }
    setRouteSweepKey((k) => k + 1);
  }, [pathname]);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    const root = document.documentElement;
    const main = document.getElementById('main-content');
    if (!main) return;

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) {
      root.classList.remove('has-scroll-reveal');
      return;
    }

    const tracked = new Set<Element>();

    const autoTagInnerPageElements = () => {
      const staggerTargets = main.querySelectorAll(
        '.hardware-models-grid, .subsystems-grid, .downloads-grid'
      );
      staggerTargets.forEach((el) => {
        if (!el.classList.contains('reveal-stagger') && !el.closest(EXCLUDED_SELECTOR)) {
          el.classList.add('reveal-stagger');
        }
      });

      const revealTargets = main.querySelectorAll(
        '.prod-overview-card, .comparison-matrix-card, .related-products-section, main > div > section, .layout-container > section'
      );
      revealTargets.forEach((el) => {
        if (
          el.matches(EXCLUDED_SELECTOR) ||
          el.closest(EXCLUDED_SELECTOR) ||
          el.querySelector('.hero-slider-section, .category-hero-banner')
        ) {
          return;
        }
        if (!el.classList.contains('scroll-reveal') && !el.classList.contains('reveal-stagger')) {
          el.classList.add('scroll-reveal');
        }
      });
    };

    const revealIfVisible = (el: Element) => {
      const rect = el.getBoundingClientRect();
      const viewportHeight = window.innerHeight || document.documentElement.clientHeight;
      const atPageBottom =
        window.scrollY + viewportHeight >= document.documentElement.scrollHeight - 40;
      if (rect.height === 0 && rect.width === 0) return false;
      if (rect.top <= viewportHeight * 0.85 || atPageBottom) {
        el.classList.add('is-revealed');
        return true;
      }
      return false;
    };

    let observer: IntersectionObserver | null = null;

    if ('IntersectionObserver' in window) {
      observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add('is-revealed');
              observer?.unobserve(entry.target);
            }
          });
        },
        {
          threshold: 0.02,
          rootMargin: '0px 0px -85px 0px',
        }
      );
    }

    const syncRevealElements = () => {
      autoTagInnerPageElements();
      const candidates = main.querySelectorAll('.scroll-reveal, .reveal-stagger');
      candidates.forEach((el) => {
        if (el.classList.contains('is-revealed')) return;
        if (revealIfVisible(el)) {
          observer?.unobserve(el);
          return;
        }
        if (!tracked.has(el)) {
          tracked.add(el);
          if (observer) {
            observer.observe(el);
          } else {
            el.classList.add('is-revealed');
          }
        }
      });
    };

    // Reveal above-the-fold / already-visible elements BEFORE enabling hidden pre-reveal styles
    syncRevealElements();
    root.classList.add('has-scroll-reveal');

    // Re-sync after initial layout/font settle & dynamic tab/DOM updates
    const rafId = window.requestAnimationFrame(() => syncRevealElements());

    let scrollRaf = 0;
    const handleScroll = () => {
      if (scrollRaf) return;
      scrollRaf = window.requestAnimationFrame(() => {
        scrollRaf = 0;
        const unrevealed = main.querySelectorAll('.scroll-reveal:not(.is-revealed), .reveal-stagger:not(.is-revealed)');
        unrevealed.forEach((el) => {
          if (revealIfVisible(el)) {
            observer?.unobserve(el);
          }
        });
      });
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('resize', handleScroll, { passive: true });

    const mutationObserver = new MutationObserver(() => {
      syncRevealElements();
    });
    mutationObserver.observe(main, { childList: true, subtree: true });

    return () => {
      window.cancelAnimationFrame(rafId);
      if (scrollRaf) window.cancelAnimationFrame(scrollRaf);
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', handleScroll);
      mutationObserver.disconnect();
      observer?.disconnect();
    };
  }, [pathname]);

  return routeSweepKey > 0 ? (
    <div key={routeSweepKey} className="route-transition-bar" aria-hidden="true" />
  ) : null;
}
