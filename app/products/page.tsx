import React from 'react';
import { Metadata } from 'next';
import Link from 'next/link';
import Image from 'next/image';
import { PRODUCT_CATEGORIES, PARENT_CATEGORIES } from '@/data/productsData';
import EnquireNowButton from '@/components/products/EnquireNowButton';
import JsonLdHead from '@/components/seo/JsonLdHead';
import { buildPortfolioJsonLd, buildProductBreadcrumbJsonLd } from '@/lib/seo/productSchemaHelper';
import { fetchAllMergedCategoriesFromDb } from '@/lib/products/dbCategoryMapper';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Products Portfolio — Complete Access Automation & Parking Solutions | Neptune Automatic',
  description:
    "Explore Neptune Automatic's complete range of automatic boom barriers, high-security bollards, crash barriers, pedestrian turnstiles, and smart parking management systems.",
};

export default async function ProductsIndexPage() {
  const allCategories = await fetchAllMergedCategoriesFromDb();
  const catBySlug = new Map(allCategories.map((c) => [c.categorySlug, c]));
  const parentBySlug = new Map(PARENT_CATEGORIES.map((p) => [p.slug, p]));

  interface MenuCardItem {
    title: string;
    href: string;
    imgSrc: string;
    desc: string;
    badge?: string;
  }

  interface MenuDivisionSection {
    name: string;
    slug: string;
    items: MenuCardItem[];
  }

  const getProductInfo = (catSlug: string, prodSlug: string) => {
    const cat = catBySlug.get(catSlug);
    return cat?.products.find((p) => p.slug === prodSlug);
  };

  const divisions: MenuDivisionSection[] = [
    {
      name: 'Access Automation',
      slug: 'access-automation',
      items: [
        {
          title: 'Boom Barrier',
          href: '/products/automatic-boom-barrier',
          imgSrc: catBySlug.get('automatic-boom-barrier')?.heroImage || '/assets/images/products/2-1.jpg',
          desc: catBySlug.get('automatic-boom-barrier')?.tagline || 'High-duty electromechanical and electro-hydraulic boom barriers for extreme vehicular throughput.',
          badge: `${catBySlug.get('automatic-boom-barrier')?.products.length || 4} Models`,
        },
        {
          title: 'Strong Arm Barrier',
          href: '/products/strong-arm-barrier',
          imgSrc: catBySlug.get('strong-arm-barrier')?.heroImage || '/assets/images/products/strong-arm-barrier.jpg',
          desc: catBySlug.get('strong-arm-barrier')?.tagline || 'Heavy-duty reinforced barrier engineered for industrial gates and continuous traffic.',
          badge: '1 Model',
        },
        {
          title: 'Gate Motors',
          href: '/products/gate-motors',
          imgSrc: parentBySlug.get('gate-motors')?.heroImage || '/assets/images/product-sliding-gate-operator.jpg',
          desc: parentBySlug.get('gate-motors')?.tagline || 'Heavy-duty Sliding Motors and precision electromechanical or hydraulic Swing Motors.',
          badge: '18 Models',
        },
        {
          title: 'RFID + ANPR',
          href: '/products/uhf-reader-rfid-long-range',
          imgSrc: catBySlug.get('uhf-reader-rfid-long-range')?.heroImage || '/assets/images/products/uhf-reader.jpg',
          desc: catBySlug.get('uhf-reader-rfid-long-range')?.tagline || 'Long-range UHF RFID vehicle identification readers and AI ANPR cameras.',
          badge: `${catBySlug.get('uhf-reader-rfid-long-range')?.products.length || 3} Models`,
        },
      ],
    },
    {
      name: 'Pedestrian Entrance Control',
      slug: 'pedestrian-entrance-control',
      items: [
        {
          title: 'Tripod',
          href: '/products/pedestrian-entrance-control/tripod-turnstiles',
          imgSrc: catBySlug.get('tripod-turnstiles')?.heroImage || '/assets/images/products/tripod.jpg',
          desc: catBySlug.get('tripod-turnstiles')?.tagline || 'Compact, robust tripod turnstiles with automatic drop-arm fail-safe operation.',
          badge: `${catBySlug.get('tripod-turnstiles')?.products.length || 2} Models`,
        },
        {
          title: 'Flap Barriers',
          href: '/products/pedestrian-entrance-control/flap-barrier',
          imgSrc: catBySlug.get('flap-barrier')?.heroImage || '/assets/images/products/flap-barrier.jpg',
          desc: catBySlug.get('flap-barrier')?.tagline || 'High-speed brushless servo flap barriers for metro concourses and corporate lobbies.',
          badge: `${catBySlug.get('flap-barrier')?.products.length || 2} Models`,
        },
        {
          title: 'Swing Barrier',
          href: '/products/pedestrian-entrance-control/swing-barriers',
          imgSrc: catBySlug.get('swing-barriers')?.heroImage || '/assets/images/products/swing-barrier.jpg',
          desc: catBySlug.get('swing-barriers')?.tagline || 'Architectural optical speed gates with tempered glass wings and wide-lane access.',
          badge: `${catBySlug.get('swing-barriers')?.products.length || 2} Models`,
        },
        {
          title: 'Full Height Turnstile',
          href: '/products/pedestrian-entrance-control/full-height-turnstile',
          imgSrc: catBySlug.get('full-height-turnstile')?.heroImage || '/assets/images/products/full-height.jpg',
          desc: catBySlug.get('full-height-turnstile')?.tagline || 'Anti-climb, anti-crawl perimeter security turnstiles for critical sites.',
          badge: `${catBySlug.get('full-height-turnstile')?.products.length || 4} Models`,
        },
        {
          title: 'P Gate',
          href: '/products/pedestrian-entrance-control/p-gate',
          imgSrc: catBySlug.get('p-gate')?.heroImage || '/assets/images/products/p-gate.jpg',
          desc: catBySlug.get('p-gate')?.tagline || 'Motorized wide-aisle pedestrian and ADA wheelchair-accessible swing gates.',
          badge: `${catBySlug.get('p-gate')?.products.length || 3} Models`,
        },
      ],
    },
    {
      name: 'Hostile Vehicle Mitigation',
      slug: 'hostile-vehicle-mitigation',
      items: [
        {
          title: 'Bollards',
          href: '/products/premium-high-security-bollards',
          imgSrc: '/assets/images/products/bollard-234.png',
          desc: catBySlug.get('premium-high-security-bollards')?.tagline || 'Crash-tested hydraulic rising and fixed security bollards certified to PAS 68, IWA 14-1, and ISO 22343-1:2023.',
          badge: `${catBySlug.get('premium-high-security-bollards')?.products.length || 2} Models`,
        },
        {
          title: 'Tyre Killer',
          href: '/products/vehicular-access-control/hydraulic-electro-mechanical-tyre-killer',
          imgSrc: getProductInfo('hostile-vehicle-mitigation', 'hydraulic-electro-mechanical-tyre-killer')?.images[0] || '/assets/images/products/tyer-killer.png',
          desc: getProductInfo('hostile-vehicle-mitigation', 'hydraulic-electro-mechanical-tyre-killer')?.shortDesc || 'Electro-hydraulic spiked tyre deflators deploying AISI-304 spikes in 2–3 seconds.',
          badge: 'HVM System',
        },
        {
          title: 'Axle Breaker',
          href: '/products/vehicular-access-control/axle-breaker',
          imgSrc: getProductInfo('hostile-vehicle-mitigation', 'axle-breaker')?.images[0] || '/assets/images/products/untitled-design-59.png',
          desc: getProductInfo('hostile-vehicle-mitigation', 'axle-breaker')?.shortDesc || 'Hydraulic hardened steel blades engineered for 100-ton axle loads.',
          badge: 'HVM System',
        },
        {
          title: 'Road Blocker',
          href: '/products/vehicular-access-control/road-blocker',
          imgSrc: getProductInfo('hostile-vehicle-mitigation', 'road-blocker')?.images[0] || '/assets/images/products/road-blocker.png',
          desc: getProductInfo('hostile-vehicle-mitigation', 'road-blocker')?.shortDesc || 'Heavy-duty wedge road blockers with Emergency Fast Operation (EFO).',
          badge: 'HVM System',
        },
        {
          title: 'Crash Rated Drop Arm Barrier',
          href: '/products/crash-rated-barrier',
          imgSrc: catBySlug.get('crash-rated-barrier')?.heroImage || '/assets/images/products/crash-barrier.jpg',
          desc: catBySlug.get('crash-rated-barrier')?.tagline || 'ARAI-certified ASTM F2656-18 M30-P1 crash-rated drop arm barriers (3m to 6m).',
          badge: '4 Variants',
        },
      ],
    },
    {
      name: 'Parking Management',
      slug: 'parking-management-systems',
      items: [
        {
          title: 'Parking Management Solutions',
          href: '/products/parking-management-solutions',
          imgSrc: catBySlug.get('parking-management-solutions')?.heroImage || '/assets/images/products/pms.jpg',
          desc: catBySlug.get('parking-management-solutions')?.tagline || 'Turnkey FASTag, ANPR, and automated ticketless parking management systems.',
          badge: `${catBySlug.get('parking-management-solutions')?.products.length || 4} Solutions`,
        },
        {
          title: 'Parking Guidance System',
          href: '/products/parking-guidance-solutions',
          imgSrc: catBySlug.get('parking-guidance-solutions')?.heroImage || '/assets/images/products/pgs.jpg',
          desc: catBySlug.get('parking-guidance-solutions')?.tagline || 'Ultrasonic and AI camera bay sensors with LED vacancy indicators.',
          badge: `${catBySlug.get('parking-guidance-solutions')?.products.length || 2} Solutions`,
        },
        {
          title: 'Parking Information System',
          href: '/products/parking-counting-solutions',
          imgSrc: catBySlug.get('parking-counting-solutions')?.heroImage || '/assets/images/products/counting.jpg',
          desc: catBySlug.get('parking-counting-solutions')?.tagline || 'Real-time multi-level vehicle occupancy counting and LED signage.',
          badge: `${catBySlug.get('parking-counting-solutions')?.products.length || 5} Solutions`,
        },
      ],
    },
    {
      name: 'Accessories',
      slug: 'accessories',
      items: [
        {
          title: 'Safety Devices',
          href: '/products/safety-devices',
          imgSrc: catBySlug.get('safety-devices')?.heroImage || '/assets/images/products/photocell.jpg',
          desc: catBySlug.get('safety-devices')?.tagline || 'Modulated infrared safety photocells and inductive ground loop detectors.',
          badge: `${catBySlug.get('safety-devices')?.products.length || 2} Devices`,
        },
        {
          title: 'Traffic Lights',
          href: '/products/signal-and-flashing-lights',
          imgSrc: catBySlug.get('signal-and-flashing-lights')?.heroImage || '/assets/images/products/traffic-light.jpg',
          desc: catBySlug.get('signal-and-flashing-lights')?.tagline || 'High-visibility IP65 LED lane traffic lights and flashing warning beacons.',
          badge: `${catBySlug.get('signal-and-flashing-lights')?.products.length || 3} Devices`,
        },
        {
          title: 'Gate Locks',
          href: '/products/electric-gate-locks',
          imgSrc: catBySlug.get('electric-gate-locks')?.heroImage || '/assets/images/products/gate-lock.jpg',
          desc: catBySlug.get('electric-gate-locks')?.tagline || 'High-holding-force electromagnetic and solenoid electric gate locks.',
          badge: `${catBySlug.get('electric-gate-locks')?.products.length || 1} Device`,
        },
        {
          title: 'Simple Pulse Generators',
          href: '/products/simple-pulse-generators',
          imgSrc: catBySlug.get('simple-pulse-generators')?.heroImage || '/assets/images/products/push-button.jpg',
          desc: catBySlug.get('simple-pulse-generators')?.tagline || 'Weatherproof key switches and industrial guard-booth push-button consoles.',
          badge: `${catBySlug.get('simple-pulse-generators')?.products.length || 2} Devices`,
        },
        {
          title: 'Pulse Generators',
          href: '/products/electronic-pulse-generators',
          imgSrc: catBySlug.get('electronic-pulse-generators')?.heroImage || '/assets/images/products/remote.jpg',
          desc: catBySlug.get('electronic-pulse-generators')?.tagline || 'Rolling-code RF transmitters, receivers, and encrypted access keypads.',
          badge: `${catBySlug.get('electronic-pulse-generators')?.products.length || 4} Devices`,
        },
      ],
    },
  ];

  const portfolioSchema = buildPortfolioJsonLd();
  const breadcrumbSchema = buildProductBreadcrumbJsonLd([
    { name: 'Home', url: '/' },
    { name: 'Products Portfolio' },
  ]);

  return (
    <>
      <JsonLdHead schema={portfolioSchema} />
      <JsonLdHead schema={breadcrumbSchema} />
      <div className="products-directory-page" style={{ paddingTop: '140px', paddingBottom: '80px' }}>
      <div className="layout-container">
        {/* Breadcrumb Navigation */}
        <nav className="breadcrumb-nav" aria-label="Breadcrumb" style={{ marginBottom: '1.5rem' }}>
          <Link href="/">Home</Link>
          <span className="breadcrumb-separator">/</span>
          <span className="breadcrumb-current">Products Portfolio</span>
        </nav>

        {/* Directory Header Banner */}
        <section
          className="category-hero-banner"
          style={{
            background: 'linear-gradient(135deg, #062179 0%, #2d50a1 60%, #385aa4 100%)',
            color: '#FFFFFF',
            borderRadius: 'var(--radius-lg)',
            padding: '3rem 2.5rem',
            marginBottom: '3rem',
            position: 'relative',
            overflow: 'hidden',
            boxShadow: '0 10px 25px rgba(10, 17, 40, 0.15)',
          }}
        >
          {/* Subtle ambient glow in background */}
          <div
            style={{
              position: 'absolute',
              top: '-30%',
              right: '-10%',
              width: '420px',
              height: '420px',
              background: 'radial-gradient(circle, rgba(86, 172, 221, 0.22) 0%, transparent 70%)',
              pointerEvents: 'none',
            }}
          />

          <div style={{ position: 'relative', zIndex: 1, maxWidth: '800px' }}>
            <span
              style={{
                display: 'inline-block',
                background: 'rgba(86, 172, 221, 0.18)',
                border: '1px solid rgba(86, 172, 221, 0.4)',
                borderRadius: '9999px',
                padding: '0.35rem 0.85rem',
                fontSize: '0.75rem',
                fontWeight: 700,
                color: '#56ACDD',
                textTransform: 'uppercase',
                letterSpacing: '0.05em',
                marginBottom: '1rem',
              }}
            >
              Certified Engineering Hardware
            </span>
            <h1
              className="force-white-heading"
              style={{
                fontFamily: "'IBM Plex Sans', sans-serif",
                fontSize: 'var(--site-h1-size)',
                fontWeight: 800,
                color: '#FFFFFF',
                WebkitTextFillColor: '#FFFFFF',
                lineHeight: 1.2,
                marginBottom: '1rem',
              }}
            >
              Product Portfolio
            </h1>
            <p style={{ fontSize: '1.0625rem', color: '#FFFFFF', lineHeight: 1.6, margin: '0 0 1.5rem 0' }}>
              Browse Neptune Automatic&apos;s {allCategories.length} specialized product categories spanning access automation, hostile vehicle mitigation, RFID access control, and smart parking infrastructure.
            </p>
            <div>
              <EnquireNowButton
                productName="Complete Enterprise Automation Portfolio"
                style={{ padding: '0.85rem 1.75rem', fontSize: '0.95rem', borderRadius: '8px' }}
              />
            </div>
          </div>
        </section>

        {/* Menu-Aligned Divisions Sections */}
        {divisions.map((div) => (
          <section key={div.slug} style={{ marginBottom: '3.5rem' }}>
            <div style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '1rem',
              marginBottom: '1.5rem',
              borderBottom: '2px solid var(--theme-border-subtle, #E2E8F0)',
              paddingBottom: '0.75rem'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                <h2 style={{
                  fontFamily: "'IBM Plex Sans', sans-serif",
                  fontSize: 'var(--site-h2-size)',
                  fontWeight: 800,
                  color: 'var(--color-logo-blue)',
                  margin: 0
                }}>
                  <Link href={`/products/${div.slug}`} style={{ color: 'inherit', textDecoration: 'none' }}>
                    {div.name}
                  </Link>
                </h2>
                <span style={{
                  background: 'var(--color-logo-blue-light, #EFF6FF)',
                  color: 'var(--color-logo-blue)',
                  fontSize: '0.75rem',
                  fontWeight: 700,
                  padding: '0.2rem 0.6rem',
                  borderRadius: '9999px'
                }}>
                  {div.items.length} Categories
                </span>
              </div>
              <Link
                href={`/products/${div.slug}`}
                style={{
                  fontSize: '0.8125rem',
                  fontWeight: 700,
                  color: 'var(--color-logo-blue)',
                  textDecoration: 'none',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.4rem'
                }}
              >
                <span>Explore Division Page</span>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <polyline points="9 18 15 12 9 6" />
                </svg>
              </Link>
            </div>

            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 280px), 1fr))',
              gap: '1.5rem'
            }}>
              {div.items.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  style={{
                    background: '#FFFFFF',
                    border: '1px solid var(--theme-border, #E2E8F0)',
                    borderRadius: 'var(--radius-lg)',
                    overflow: 'hidden',
                    textDecoration: 'none',
                    color: 'inherit',
                    display: 'flex',
                    flexDirection: 'column',
                    transition: 'transform 0.2s ease, box-shadow 0.2s ease, border-color 0.2s ease',
                    boxShadow: '0 2px 8px rgba(0,0,0,0.04)'
                  }}
                  className="hardware-model-card"
                >
                  <div style={{
                    position: 'relative',
                    height: '180px',
                    background: '#F8FAFC',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    padding: '1rem',
                    borderBottom: '1px solid #E2E8F0'
                  }}>
                    <Image
                      src={item.imgSrc}
                      alt={item.title}
                      width={260}
                      height={160}
                      style={{ objectFit: 'contain', maxHeight: '100%' }}
                      loading="lazy"
                    />
                  </div>

                  <div style={{ padding: '1.25rem', flexGrow: 1, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                    <div>
                      <h3 style={{
                        fontFamily: "'IBM Plex Sans', sans-serif",
                        fontSize: 'var(--site-h3-size)',
                        fontWeight: 700,
                        color: 'var(--color-logo-blue)',
                        lineHeight: 1.3,
                        margin: '0 0 0.5rem 0'
                      }}>
                        {item.title}
                      </h3>
                      <p style={{
                        fontSize: '0.8125rem',
                        color: '#000000',
                        lineHeight: 1.5,
                        margin: 0,
                        display: '-webkit-box',
                        WebkitLineClamp: 2,
                        WebkitBoxOrient: 'vertical',
                        overflow: 'hidden'
                      }}>
                        {item.desc}
                      </p>
                    </div>

                    <div style={{
                      marginTop: '1rem',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      paddingTop: '0.75rem',
                      borderTop: '1px solid #F1F5F9',
                      fontSize: '0.8125rem',
                      color: 'var(--color-logo-blue)',
                      fontWeight: 700
                    }}>
                      <span>Explore Subcategory</span>
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                        <polyline points="9 18 15 12 9 6" />
                      </svg>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
    </>
  );
}
