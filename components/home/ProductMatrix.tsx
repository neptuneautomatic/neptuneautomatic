'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import Image from 'next/image';
import Link from 'next/link';

type TabKey = 'automation' | 'pedestrian' | 'hvm' | 'parking';

interface ProductItem {
  id: string;
  title: string;
  desc: string;
  imgSrc: string;
  tabKey: TabKey;
  categorySlug: string;
  subcategories?: { label: string; href: string }[];
}

const matrixData: Record<TabKey, { label: string; icon: React.ReactNode; items: ProductItem[] }> = {
  automation: {
    label: 'Access Automation',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" className="matrix-tab-icon">
        <rect x="3" y="3" width="18" height="18" rx="2" />
        <line x1="9" y1="3" x2="9" y2="21" />
      </svg>
    ),
    items: [
      {
        id: 'boom-barrier',
        title: 'Boom Barrier',
        desc: 'High-speed, 100% continuous duty electromechanical barriers designed for toll plazas, tech parks, and commercial entrances.',
        imgSrc: '/assets/images/products/2-1.jpg',
        tabKey: 'automation',
        categorySlug: 'automatic-boom-barrier',
      },
      {
        id: 'strong-arm-barrier',
        title: 'Strong Arm Barrier',
        desc: 'Rugged, reinforced arm barrier systems built for multi-lane industrial corridors and logistics freight gates.',
        imgSrc: '/assets/images/product-strong-arm-barrier.png',
        tabKey: 'automation',
        categorySlug: 'strong-arm-barrier',
      },
      {
        id: 'motors',
        title: 'Motor',
        desc: 'High-torque Sliding Motors for industrial sliding gates and electromechanical or hydraulic Swing Motors for leaf gates.',
        imgSrc: '/assets/images/product-sliding-gate-operator.jpg',
        tabKey: 'automation',
        categorySlug: 'gate-motors',
        subcategories: [
          { label: 'Sliding Motor', href: '/products/motors/sliding-motor' },
          { label: 'Swing Motor', href: '/products/motors/swing-motor' },
        ],
      },
      {
        id: 'rfid-anpr',
        title: 'RFID + ANPR',
        desc: 'Integrated long-range UHF RFID vehicle readers and smart AI number plate recognition cameras for frictionless hands-free access.',
        imgSrc: '/assets/images/product-uhf-reader.jpg',
        tabKey: 'automation',
        categorySlug: 'uhf-reader-rfid-long-range',
      },
    ],
  },
  pedestrian: {
    label: 'Pedestrian Entrance Control',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" className="matrix-tab-icon">
        <circle cx="12" cy="5" r="2.5" />
        <path d="M7 21v-4l2-3 2 1.5V21" />
        <path d="M17 21v-5l-2-2.5 1-4.5-3-2H10" />
        <path d="M6 10l3 1" />
      </svg>
    ),
    items: [
      {
        id: 'tripod',
        title: 'Tripod Turnstiles',
        desc: 'Bi-directional electromechanical tripod turnstiles engineered for high-throughput passenger and employee access control.',
        imgSrc: '/assets/images/products/untitled-design-47.png',
        tabKey: 'pedestrian',
        categorySlug: 'pedestrian-gates/tripod-turnstiles',
      },
      {
        id: 'flap-barriers',
        title: 'Flap Barriers',
        desc: 'Retractable optical flap barriers with illuminated LED wings and precision anti-tailgating multi-sensor matrices.',
        imgSrc: '/assets/images/products/sb-202-compact.png',
        tabKey: 'pedestrian',
        categorySlug: 'pedestrian-gates/flap-barrier',
      },
      {
        id: 'swing-barrier',
        title: 'Swing Barrier',
        desc: 'Architectural motorized glass swing barriers offering wide-lane ADA compliance and whisper-quiet brushless drives.',
        imgSrc: '/assets/images/products/speed-gate-st-303.png',
        tabKey: 'pedestrian',
        categorySlug: 'pedestrian-gates/swing-barriers',
      },
      {
        id: 'full-height-turnstile',
        title: 'Full Height Turnstile',
        desc: 'Heavy-duty 304/316 stainless steel full-height security turnstiles built to eliminate tailgating at critical perimeter gates.',
        imgSrc: '/assets/images/products/full-height-turnstile-nep-536-1.png',
        tabKey: 'pedestrian',
        categorySlug: 'pedestrian-gates/full-height-turnstile',
      },
      {
        id: 'p-gate',
        title: 'P Gate',
        desc: 'Motorized stainless steel cylindrical and column P-Gates engineered for ADA wheelchair, trolley, and VIP corridor access.',
        imgSrc: '/assets/images/products/neptune-p-gate.png',
        tabKey: 'pedestrian',
        categorySlug: 'pedestrian-gates/p-gate',
      },
    ],
  },
  hvm: {
    label: 'Hostile Vehicle Mitigation',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" className="matrix-tab-icon">
        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
      </svg>
    ),
    items: [
      {
        id: 'bollards',
        title: 'Bollards',
        desc: 'Retractable crash-resistant hydraulic bollards tested and certified to stop hostile truck attacks at high-risk zones.',
        imgSrc: '/assets/images/products/bollard-234.png.webp',
        tabKey: 'hvm',
        categorySlug: 'vehicular-access-control/automatic-bollard',
      },
      {
        id: 'tyre-killer',
        title: 'Tyre Killer',
        desc: 'Heavy-duty electro-hydraulic spiked tyre deflators designed to disable unauthorized vehicles attempting forced entry.',
        imgSrc: '/assets/images/products/tyer-killer.png',
        tabKey: 'hvm',
        categorySlug: 'vehicular-access-control/automatic-tyre-killer',
      },
      {
        id: 'axle-breaker',
        title: 'Axle Breaker',
        desc: 'Reinforced defense obstacles engineered to shatter heavy vehicular axles at military bases and government perimeters.',
        imgSrc: '/assets/images/products/untitled-design-59.png',
        tabKey: 'hvm',
        categorySlug: 'vehicular-access-control/axle-breaker',
      },
      {
        id: 'road-block',
        title: 'Road Blocker',
        desc: 'Heavy-duty wedge road blockers with emergency fast operation (EFO) for anti-ram perimeter protection.',
        imgSrc: '/assets/images/products/road-blocker.png',
        tabKey: 'hvm',
        categorySlug: 'vehicular-access-control/road-blocker',
      },
      {
        id: 'crash-barrier',
        title: 'Crash Rated Drop Arm Barrier',
        desc: 'Certified high-impact crash-rated drop arm barrier systems designed to neutralize hostile trucks at access checkpoints.',
        imgSrc: '/assets/images/products/crash-barrier.png.webp',
        tabKey: 'hvm',
        categorySlug: 'crash-rated-barrier',
      },
    ],
  },
  parking: {
    label: 'Parking Management Solution',
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" className="matrix-tab-icon">
        <rect x="3" y="3" width="18" height="18" rx="4" />
        <path d="M9 17V7h4a3 3 0 0 1 0 6H9" />
      </svg>
    ),
    items: [
      {
        id: 'pms-solution',
        title: 'Parking Management Solutions',
        desc: 'Complete contactless parking automation with ticket dispensing, automated pay stations, FASTag, and cloud revenue analytics.',
        imgSrc: '/assets/images/products/fully-automatic-parking-management-system.png',
        tabKey: 'parking',
        categorySlug: 'parking-management-solutions',
      },
      {
        id: 'pgs-solution',
        title: 'Parking Guidance System',
        desc: 'Real-time ultrasonic and camera-based bay detection with dynamic RGB occupancy indicators and digital wayfinding signs.',
        imgSrc: '/assets/images/products/parking-guidance-system.jpg',
        tabKey: 'parking',
        categorySlug: 'parking-guidance-solutions',
      },
      {
        id: 'pcs-solution',
        title: 'Parking Information System',
        desc: 'Lane-by-lane bidirectional vehicle counting displays, automated barrier interlocks, and master capacity controls.',
        imgSrc: '/assets/images/products/vehicle-counting-controller-in-parking-counting-systems.png',
        tabKey: 'parking',
        categorySlug: 'parking-counting-solutions',
      },
    ],
  },
};

export default function ProductMatrix() {
  const [activeTab, setActiveTab] = useState<TabKey>('automation');
  const [slideOffsets, setSlideOffsets] = useState<Record<TabKey, number>>({
    automation: 0,
    pedestrian: 0,
    hvm: 0,
    parking: 0,
  });

  const tabKeys: TabKey[] = ['automation', 'pedestrian', 'hvm', 'parking'];

  useEffect(() => {
    const handler = (e: Event) => {
      const customEvent = e as CustomEvent<{ tab?: string }>;
      const tab = customEvent.detail?.tab as TabKey | undefined;
      if (tab && tabKeys.includes(tab)) {
        setActiveTab(tab);
      }
    };
    window.addEventListener('switch-product-tab', handler);
    return () => window.removeEventListener('switch-product-tab', handler);
  }, []);
  const currentItems = matrixData[activeTab].items;
  const currentOffset = slideOffsets[activeTab] || 0;

  const getVisibleCount = useCallback(() => {
    if (typeof window === 'undefined') return 3;
    if (window.innerWidth <= 680) return 1;
    if (window.innerWidth <= 1024) return 2;
    return 3;
  }, []);

  const slidePrev = () => {
    setSlideOffsets((prev) => {
      const cur = prev[activeTab] || 0;
      if (cur > 0) {
        return { ...prev, [activeTab]: cur - 1 };
      } else {
        // Wrap to previous tab
        const currentIdx = tabKeys.indexOf(activeTab);
        const prevTabIdx = currentIdx === 0 ? tabKeys.length - 1 : currentIdx - 1;
        setActiveTab(tabKeys[prevTabIdx]);
        return prev;
      }
    });
  };

  const slideNext = () => {
    setSlideOffsets((prev) => {
      const cur = prev[activeTab] || 0;
      const visible = getVisibleCount();
      const maxIdx = Math.max(0, currentItems.length - visible);
      if (cur < maxIdx) {
        return { ...prev, [activeTab]: cur + 1 };
      } else {
        // Wrap to next tab
        const currentIdx = tabKeys.indexOf(activeTab);
        const nextTabIdx = (currentIdx + 1) % tabKeys.length;
        setActiveTab(tabKeys[nextTabIdx]);
        return prev;
      }
    });
  };

  return (
    <section className="section-padding layout-full product-matrix-showcase" id="solutions">
      <div className="layout-container">
        <div className="section-header scroll-reveal">
          <div className="section-header-left">
            <span className="section-eyebrow">Comprehensive Product Matrix</span>
            <h2 className="section-title">
              Engineered for Demanding Traffic &amp;<br />Security Environments
            </h2>
          </div>
          <p className="section-subtitle">
            Discover precision-engineered vehicular barriers, pedestrian access gates, crash-rated perimeter security, and intelligent parking systems built for continuous, high-throughput operation.
          </p>
        </div>

        {/* 4 Category Navigation Tabs */}
        <div className="matrix-tabs-wrapper scroll-reveal">
          <div className="matrix-tabs" role="tablist" aria-label="Product Divisions">
            {tabKeys.map((key) => {
              const tab = matrixData[key];
              const isActive = activeTab === key;
              return (
                <button
                  key={key}
                  type="button"
                  className={`matrix-tab-btn ${isActive ? 'active' : ''}`}
                  role="tab"
                  aria-selected={isActive}
                  aria-controls={`panel-${key}`}
                  onClick={() => setActiveTab(key)}
                >
                  {tab.icon}
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Panels */}
        {tabKeys.map((key) => {
          const tab = matrixData[key];
          const isActive = activeTab === key;
          const offsetIdx = slideOffsets[key] || 0;

          return (
            <div
              key={key}
              className={`matrix-category-panel ${isActive ? 'active' : ''}`}
              id={`panel-${key}`}
              role="tabpanel"
              aria-labelledby={`tab-${key}`}
              style={{ display: isActive ? 'block' : 'none' }}
            >
              <div className="matrix-carousel-container" style={{ padding: '3rem 3rem 3rem' }}>
                <button
                  type="button"
                  className="matrix-carousel-arrow prev"
                  aria-label="Previous products or category"
                  onClick={slidePrev}
                >
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                    <polyline points="15 18 9 12 15 6" />
                  </svg>
                </button>

                <div
                  className="matrix-carousel-track"
                  style={{
                    transform: `translateX(calc(-${offsetIdx} * (min(360px, 85vw) + 2rem)))`,
                    transition: 'transform 0.45s cubic-bezier(0.25, 1, 0.5, 1)',
                  }}
                >
                  {tab.items.map((item) => (
                    <div key={item.id} className="matrix-slide-item">
                      <article className="matrix-card-3d card-3d">
                        <div className="matrix-card-glare card-3d-glare" />
                        <Link
                          href={`/products/${item.categorySlug}`}
                          className="matrix-card-img-wrap"
                          style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', textDecoration: 'none' }}
                          aria-label={`Explore ${item.title}`}
                        >
                          <Image
                            src={item.imgSrc}
                            alt={item.title}
                            width={320}
                            height={220}
                            style={{ objectFit: 'contain', width: '100%', height: '100%' }}
                            loading="lazy"
                          />
                        </Link>
                        <div className="matrix-card-body">
                          <h4 className="matrix-card-title">
                            <Link href={`/products/${item.categorySlug}`} style={{ color: 'inherit', textDecoration: 'none' }}>
                              {item.title}
                            </Link>
                          </h4>
                          <p className="matrix-card-desc">{item.desc}</p>
                          {item.subcategories && item.subcategories.length > 0 && (
                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.45rem', marginBottom: '0.75rem' }}>
                              {item.subcategories.map((sub) => (
                                <Link
                                  key={sub.href}
                                  href={sub.href}
                                  style={{
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: '0.25rem',
                                    padding: '0.25rem 0.65rem',
                                    borderRadius: '9999px',
                                    background: '#F1F5F9',
                                    border: '1px solid #CBD5E1',
                                    color: 'var(--color-logo-blue)',
                                    fontSize: '0.75rem',
                                    fontWeight: 700,
                                    textDecoration: 'none',
                                  }}
                                >
                                  <span>{sub.label}</span>
                                </Link>
                              ))}
                            </div>
                          )}
                          <div className="matrix-card-footer" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <Link
                              href={`/products/${item.categorySlug}`}
                              className="matrix-card-link"
                              style={{ textDecoration: 'none' }}
                            >
                              <span>Explore Category</span>
                              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                                <polyline points="9 18 15 12 9 6" />
                              </svg>
                            </Link>
                          </div>
                        </div>
                      </article>
                    </div>
                  ))}
                </div>

                <button
                  type="button"
                  className="matrix-carousel-arrow next"
                  aria-label="Next products or category"
                  onClick={slideNext}
                >
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                    <polyline points="9 18 15 12 9 6" />
                  </svg>
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
