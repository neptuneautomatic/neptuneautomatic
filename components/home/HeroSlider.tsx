'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useModal } from '@/context/ModalContext';

interface SlideData {
  id: number;
  label: string;
  dotLabel: string;
  title: string | React.ReactNode;
  bgImage?: string;
  rightImage?: string;
  alt: string;
  exploreHref?: string;
  exploreText?: string;
  quoteProduct?: string;
  isPowernPark?: boolean;
  objectPosition?: string;
  productImage?: string;
  productAlt?: string;
}

const slides: SlideData[] = [
  {
    id: 1,
    label: '1 of 6: Automatic Boom Barriers for Smarter Vehicle Access',
    dotLabel: '01 Boom Barriers',
    title: 'Automatic Boom Barriers for Smarter Vehicle Access',
    bgImage: '/assets/images/hero-boom-barriers-v2.png',
    alt: 'Neptune Automatic Boom Barrier at Sunny Gated Courtyard Entrance',
    objectPosition: 'center center',
    exploreHref: '#solutions',
    exploreText: 'Explore Boom Barriers',
    quoteProduct: 'Automatic Boom Barriers',
  },
  {
    id: 2,
    label: '2 of 6: Pedestrian Entrance Control: Tripods, Flap Barriers & Swing Gates',
    dotLabel: '02 Pedestrian Gates',
    title: 'Pedestrian Entrance Control',
    bgImage: '/assets/images/hero-pedestrian-v2.png',
    alt: 'Neptune Pedestrian Entrance Control Tripod Turnstiles, Flap Barriers and Swing Gates',
    exploreHref: '/products/pedestrian-entrance-control',
    exploreText: 'Explore Pedestrian Entrance Control',
    quoteProduct: 'Pedestrian Entrance Control Systems',
    objectPosition: '88% center',
  },
  {
    id: 3,
    label: '3 of 6: High-Security Automatic Bollards for Vehicle Protection',
    dotLabel: '03 Bollards',
    title: 'High-Security Automatic Bollards for Vehicle Protection',
    bgImage: '/assets/images/slide3-bollards-installed.png',
    alt: 'Neptune High Security Crash Rated Automatic Bollards Testing Installation',
    exploreHref: '#solutions',
    exploreText: 'Explore Bollards',
    quoteProduct: 'Automatic Bollards',
  },
  {
    id: 4,
    label: '4 of 6: High-Security Vehicular Access Control & Perimeter Defense',
    dotLabel: '04 Vehicle Access',
    title: 'High-Security Vehicular Access Control & Road Blockers',
    bgImage: '/assets/images/slide-vehicular-access-control.png',
    alt: 'Neptune Heavy Duty Vehicular Access Control Tyre Killer and Road Blocker System',
    exploreHref: '/products/hostile-vehicle-mitigation',
    exploreText: 'Explore Vehicular Access',
    quoteProduct: 'Vehicular Access Control Systems',
  },
  {
    id: 5,
    label: '5 of 6: Intelligent Parking Management, From Entry to Exit',
    dotLabel: '05 Parking Mgmt',
    title: 'Intelligent Parking Management, From Entry to Exit',
    bgImage: '/assets/images/hero-parking-v2.png',
    alt: 'Modern multi-level parking facility with digital occupancy guidance and space counters',
    exploreHref: '#solutions',
    exploreText: 'Explore Parking Solutions',
    quoteProduct: 'Intelligent Parking Management (PMS)',
    objectPosition: 'right top',
  },
  {
    id: 6,
    label: '6 of 6: POWERnPARK Smart Parking & Digital Mobility Application',
    dotLabel: '06 POWERnPARK App',
    title: (
      <>
        POWERnPARK Application:<br />Frictionless Parking in Your Pocket
      </>
    ),
    bgImage: '/assets/images/slide5-powernpark-parking.png?v=5',
    alt: 'POWERnPARK Digital Mobility and Smart Parking Ecosystem Background',
    isPowernPark: true,
  },
];

const SLIDE_DURATION = 5000;

export default function HeroSlider() {
  const { openQuote } = useModal();
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [progress, setProgress] = useState(0);

  const startTimeRef = useRef<number>(performance.now());
  const reqIdRef = useRef<number | null>(null);
  const touchStartXRef = useRef<number | null>(null);
  const touchStartYRef = useRef<number | null>(null);

  const totalSlides = slides.length;

  const goToSlide = useCallback((index: number) => {
    let nextIdx = index;
    if (nextIdx >= totalSlides) nextIdx = 0;
    if (nextIdx < 0) nextIdx = totalSlides - 1;
    setCurrentIndex(nextIdx);
    startTimeRef.current = performance.now();
    setProgress(0);
  }, [totalSlides]);

  const nextSlide = useCallback(() => {
    goToSlide(currentIndex + 1);
  }, [goToSlide, currentIndex]);

  const prevSlide = useCallback(() => {
    goToSlide(currentIndex - 1);
  }, [goToSlide, currentIndex]);

  const togglePlay = () => {
    setIsPlaying((prev) => {
      const next = !prev;
      if (next) {
        startTimeRef.current = performance.now();
      }
      return next;
    });
  };

  useEffect(() => {
    const loop = (timestamp: number) => {
      if (isPlaying) {
        const elapsed = timestamp - startTimeRef.current;
        const pct = Math.min((elapsed / SLIDE_DURATION) * 100, 100);
        setProgress(pct);

        if (elapsed >= SLIDE_DURATION) {
          nextSlide();
        }
      }
      reqIdRef.current = requestAnimationFrame(loop);
    };

    reqIdRef.current = requestAnimationFrame(loop);
    return () => {
      if (reqIdRef.current) cancelAnimationFrame(reqIdRef.current);
    };
  }, [isPlaying, nextSlide]);

  const basePath = process.env.NEXT_PUBLIC_BASE_PATH || '';

  const handleTouchStart = (e: React.TouchEvent<HTMLElement>) => {
    const touch = e.touches[0];
    if (!touch) return;
    touchStartXRef.current = touch.clientX;
    touchStartYRef.current = touch.clientY;
  };

  const handleTouchEnd = (e: React.TouchEvent<HTMLElement>) => {
    if (touchStartXRef.current === null || touchStartYRef.current === null) return;
    const touch = e.changedTouches[0];
    if (!touch) return;
    const dx = touch.clientX - touchStartXRef.current;
    const dy = touch.clientY - touchStartYRef.current;
    touchStartXRef.current = null;
    touchStartYRef.current = null;
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) {
      if (dx < 0) nextSlide();
      else prevSlide();
    }
  };

  return (
    <section
      className="hero-slider-section"
      id="hero-slider"
      aria-label="Neptune Automatic Solutions Showcase"
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      {/* Top Progress Bar */}
      <div className="slider-progress-bar-container">
        <div className="slider-progress-line" style={{ width: `${progress}%` }} />
      </div>

      {/* Slider Viewport */}
      <div className="slider-container">
        <div
          className="slider-track"
          style={{ transform: `translateX(-${currentIndex * 100}%)`, transition: 'transform 0.65s cubic-bezier(0.25, 1, 0.5, 1)' }}
        >
          {slides.map((s, idx) => {
            const isActive = idx === currentIndex;
            return (
              <div
                key={s.id}
                className={`slide ${isActive ? 'active' : ''} ${s.isPowernPark ? 'slide-powernpark' : ''}`}
                data-slide={s.id}
                role="group"
                aria-roledescription="slide"
                aria-label={s.label}
                aria-hidden={!isActive}
              >
                {s.bgImage && (
                  <>
                    <div className="slide-bg">
                      <Image
                        src={s.bgImage}
                        alt={s.alt}
                        fill
                        unoptimized
                        priority={idx === 0}
                        style={{ objectFit: 'cover', objectPosition: s.objectPosition || 'center center' }}
                        sizes="100vw"
                      />
                    </div>
                    <div className="slide-overlay" />
                  </>
                )}

                {s.rightImage && (
                  <div
                    style={{
                      position: 'absolute',
                      top: 0,
                      right: 0,
                      width: '50%',
                      height: '100%',
                      zIndex: 1,
                      overflow: 'hidden',
                    }}
                  >
                    <Image
                      src={s.rightImage}
                      alt={s.alt}
                      fill
                      unoptimized
                      priority={idx === 0}
                      style={{ objectFit: 'cover', objectPosition: 'center center' }}
                      sizes="50vw"
                    />
                  </div>
                )}

                <div className="slide-content-wrapper">
                  <div className={`hero-split-grid ${s.isPowernPark ? 'slide-split-container' : ''}`}>
                    <div className="slide-text-box">
                      <div className="hero-eyebrow">
                        <span className="hero-eyebrow-line" aria-hidden="true" />
                        <span>{s.dotLabel}</span>
                      </div>
                      <h1 className="slide-title">{s.title}</h1>

                      {!s.isPowernPark && (
                        <div className="slide-cta-group">
                          {s.exploreHref && (
                            <Link href={s.exploreHref} className="btn btn-primary hero-cta-pill">
                              <span>{s.exploreText}</span>
                              <svg className="btn-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                <line x1="5" y1="12" x2="19" y2="12" />
                                <polyline points="12 5 19 12 12 19" />
                              </svg>
                            </Link>
                          )}
                        </div>
                      )}

                      {s.isPowernPark && (
                        <div className="hero-slide-qr-card">
                          <a
                            href="https://play.google.com/store/apps/details?id=com.neptuneindia.powernpark"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="slide-qr-thumb-wrap"
                            aria-label="Download POWERnPARK on Google Play"
                          >
                            <Image
                              src="/assets/images/powernpark-qr.png"
                              alt="Scan QR code to download POWERnPARK Android App"
                              width={84}
                              height={84}
                              className="slide-qr-img"
                            />
                          </a>
                          <div className="slide-qr-details">
                            <span className="slide-qr-tag">SCAN QR TO DOWNLOAD</span>
                            <strong className="slide-qr-title">Get POWERnPARK App</strong>
                            <a
                              href="https://play.google.com/store/apps/details?id=com.neptuneindia.powernpark"
                              target="_blank"
                              rel="noopener noreferrer"
                              className="slide-qr-store-btn"
                            >
                              <svg viewBox="0 0 24 24" fill="currentColor" width="13" height="13">
                                <path d="M3.609 1.814L13.792 12 3.61 22.186c-.33-.2-.533-.568-.533-.976V2.79c0-.408.203-.776.532-.976zm11.246 11.248l2.083-2.083-11.83-6.685 9.747 8.768zm0 1.876l-9.747 8.768 11.83-6.685-2.083-2.083zm1.06-1.061l3.057 1.728c.84.475.84 1.25 0 1.725l-3.057 1.728-2.062-2.062 2.062-2.119z" />
                              </svg>
                              <span>Google Play Store</span>
                              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" width="11" height="11">
                                <line x1="7" y1="17" x2="17" y2="7" />
                                <polyline points="7 7 17 7 17 17" />
                              </svg>
                            </a>
                          </div>
                        </div>
                      )}
                    </div>
                    <div className="hero-split-spacer" aria-hidden="true" />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Inline progress pill indicators at bottom of slider */}
      <div className="hero-indicators" role="tablist" aria-label="Hero slider pagination">
        {slides.map((slideItem, slideIdx) => {
          const isSlideActive = slideIdx === currentIndex;
          return (
            <button
              key={slideItem.id}
              type="button"
              className={`hero-indicator-btn ${isSlideActive ? 'active' : ''}`}
              role="tab"
              aria-selected={isSlideActive}
              aria-current={isSlideActive ? 'true' : undefined}
              aria-label={`Slide ${slideIdx + 1}: ${slideItem.dotLabel}`}
              onClick={() => goToSlide(slideIdx)}
            >
              <span className="hero-indicator-track">
                <span
                  className="hero-indicator-fill"
                  style={{ width: isSlideActive ? `${progress}%` : '0%' }}
                />
              </span>
            </button>
          );
        })}
        <button
          type="button"
          className={`hero-play-btn ${!isPlaying ? 'paused' : ''}`}
          title="Toggle Background Animation & Autoplay"
          aria-label={isPlaying ? 'Pause animation' : 'Play animation'}
          onClick={togglePlay}
        >
          {isPlaying ? (
            <svg viewBox="0 0 24 24" fill="currentColor" width="12" height="12">
              <rect x="6" y="4" width="4" height="16" rx="1" />
              <rect x="14" y="4" width="4" height="16" rx="1" />
            </svg>
          ) : (
            <svg viewBox="0 0 24 24" fill="currentColor" width="12" height="12">
              <polygon points="6 4 20 12 6 20 6 4" />
            </svg>
          )}
        </button>
      </div>

    </section>
  );
}
