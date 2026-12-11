'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useModal } from '@/context/ModalContext';

export default function Header() {
  const { openQuote, openSearch } = useModal();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeSubmenu, setActiveSubmenu] = useState<string | null>(null);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 40);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const closeMenu = () => {
    setMobileMenuOpen(false);
    setActiveSubmenu(null);
  };

  const toggleSubmenu = (menuKey: string, e: React.MouseEvent) => {
    if (typeof window !== 'undefined' && window.innerWidth <= 992) {
      if (activeSubmenu !== menuKey) {
        e.preventDefault();
        setActiveSubmenu(menuKey);
      } else {
        closeMenu();
      }
    } else {
      closeMenu();
    }
  };

  return (
    <header className={`site-header ${scrolled ? 'is-scrolled' : ''}`}>
      {/* Top Utility Bar */}
      <div className="header-topbar">
        <div className="layout-container">
          <div className="topbar-left">
            <span className="topbar-item">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path>
              </svg>
              <span>ISO 9001:2015 Certified Access Automation</span>
            </span>
            <span className="topbar-item">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="12" cy="12" r="10"></circle>
                <polyline points="12 6 12 12 16 14"></polyline>
              </svg>
              <span>Pan-India 24/7 Support Hotline</span>
            </span>
          </div>
          <div className="topbar-right">
            <a href="tel:+918010807000" className="topbar-link topbar-item">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"></path>
              </svg>
              <strong>+91 8010 807 000</strong>
            </a>
            <Link href="/#faqs" className="topbar-link">FAQs &amp; Support</Link>
            <a href="https://www.neptuneindia.com" target="_blank" rel="noopener noreferrer" className="topbar-link">Neptune Group</a>
          </div>
        </div>
      </div>

      {/* Main Navigation Bar */}
      <div className="header-main">
        <div className="layout-container">
          {/* Brand Logo */}
          <Link href="/" className="brand-logo" aria-label="Neptune Automatic Home" onClick={closeMenu}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/assets/images/neptune-logo.png" alt="Neptune Automatic Logo" width="220" height="55" />
            <div className="brand-text-fallback">NEPTUNE<span>AUTOMATIC</span></div>
          </Link>

          {/* Navigation Menu */}
          <nav className={`nav-menu ${mobileMenuOpen ? 'mobile-open is-active' : ''}`} aria-label="Main Navigation">
            {/* 1. Home */}
            <div className="nav-item">
              <Link href="/" className="nav-link" onClick={closeMenu}>Home</Link>
            </div>

            {/* 2. Products (Mega Menu containing Access Automation, Pedestrian Entrance Control, Hostile Vehicle Mitigation) */}
            <div className={`nav-item has-dropdown has-mega ${activeSubmenu === 'products' ? 'open-mobile-sub' : ''}`}>
              <Link
                href="/products"
                className="nav-link"
                onClick={(e) => toggleSubmenu('products', e)}
              >
                <span>Products</span>
                <svg className="dropdown-arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <polyline points="6 9 12 15 18 9"></polyline>
                </svg>
              </Link>
              <div className="mega-menu mega-menu-products">
                <div className="products-three-grid">
                  {/* Column 1: Access Automation */}
                  <div className="mega-col">
                    <div className="mega-col-heading-group">
                      <Link href="/products/access-automation" className="mega-col-heading" onClick={closeMenu}>
                        Access Automation
                      </Link>
                      <span className="cyan-accent-line"></span>
                    </div>
                    <ul className="mega-menu-list">
                      <li>
                        <Link href="/products/automatic-boom-barrier" onClick={closeMenu}>
                          <span>Boom Barrier</span>
                          <svg className="nav-item-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="9 18 15 12 9 6"></polyline></svg>
                        </Link>
                      </li>
                      <li>
                        <Link href="/products/strong-arm-barrier" onClick={closeMenu}>
                          <span>Strong Arm Barrier</span>
                          <svg className="nav-item-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="9 18 15 12 9 6"></polyline></svg>
                        </Link>
                      </li>
                      <li className="mega-menu-has-sub">
                        <Link href="/products/gate-motors" onClick={closeMenu}>
                          <span>Motor</span>
                          <svg className="nav-item-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="9 18 15 12 9 6"></polyline></svg>
                        </Link>
                        <ul className="mega-submenu-list">
                          <li>
                            <Link href="/products/motors/sliding-motor" onClick={closeMenu}>
                              <span>Sliding Motor</span>
                              <svg className="nav-item-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="9 18 15 12 9 6"></polyline></svg>
                            </Link>
                          </li>
                          <li>
                            <Link href="/products/motors/swing-motor" onClick={closeMenu}>
                              <span>Swing Motor</span>
                              <svg className="nav-item-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="9 18 15 12 9 6"></polyline></svg>
                            </Link>
                          </li>
                        </ul>
                      </li>
                      <li>
                        <Link href="/products/uhf-reader-rfid-long-range" onClick={closeMenu}>
                          <span>RFID + ANPR</span>
                          <svg className="nav-item-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="9 18 15 12 9 6"></polyline></svg>
                        </Link>
                      </li>
                    </ul>
                  </div>

                  {/* Column 2: Pedestrian Entrance Control */}
                  <div className="mega-col">
                    <div className="mega-col-heading-group">
                      <Link href="/products/pedestrian-gates" className="mega-col-heading" onClick={closeMenu}>
                        Pedestrian Entrance Control
                      </Link>
                      <span className="cyan-accent-line"></span>
                    </div>
                    <ul className="mega-menu-list">
                      <li>
                        <Link href="/products/pedestrian-gates/tripod-turnstiles" onClick={closeMenu}>
                          <span>Tripod</span>
                          <svg className="nav-item-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="9 18 15 12 9 6"></polyline></svg>
                        </Link>
                      </li>
                      <li>
                        <Link href="/products/pedestrian-gates/flap-barrier" onClick={closeMenu}>
                          <span>Flap Barriers</span>
                          <svg className="nav-item-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="9 18 15 12 9 6"></polyline></svg>
                        </Link>
                      </li>
                      <li>
                        <Link href="/products/pedestrian-gates/swing-barriers" onClick={closeMenu}>
                          <span>Swing Barrier</span>
                          <svg className="nav-item-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="9 18 15 12 9 6"></polyline></svg>
                        </Link>
                      </li>
                      <li>
                        <Link href="/products/pedestrian-gates/full-height-turnstile" onClick={closeMenu}>
                          <span>Full Height Turnstile</span>
                          <svg className="nav-item-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="9 18 15 12 9 6"></polyline></svg>
                        </Link>
                      </li>
                      <li>
                        <Link href="/products/pedestrian-gates/p-gate" onClick={closeMenu}>
                          <span>P Gate</span>
                          <svg className="nav-item-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="9 18 15 12 9 6"></polyline></svg>
                        </Link>
                      </li>
                    </ul>
                  </div>

                  {/* Column 3: Hostile Vehicle Mitigation */}
                  <div className="mega-col">
                    <div className="mega-col-heading-group">
                      <Link href="/products/hostile-vehicle-mitigation" className="mega-col-heading" onClick={closeMenu}>
                        Hostile Vehicle Mitigation
                      </Link>
                      <span className="cyan-accent-line"></span>
                    </div>
                    <ul className="mega-menu-list">
                      <li>
                        <Link href="/products/vehicular-access-control/automatic-bollard" onClick={closeMenu}>
                          <span>Bollards</span>
                          <svg className="nav-item-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="9 18 15 12 9 6"></polyline></svg>
                        </Link>
                      </li>
                      <li>
                        <Link href="/products/vehicular-access-control/automatic-tyre-killer" onClick={closeMenu}>
                          <span>Tyre Killer</span>
                          <svg className="nav-item-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="9 18 15 12 9 6"></polyline></svg>
                        </Link>
                      </li>
                      <li>
                        <Link href="/products/vehicular-access-control/axle-breaker" onClick={closeMenu}>
                          <span>Axle Breaker</span>
                          <svg className="nav-item-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="9 18 15 12 9 6"></polyline></svg>
                        </Link>
                      </li>
                      <li>
                        <Link href="/products/vehicular-access-control/road-blocker" onClick={closeMenu}>
                          <span>Road Blocker</span>
                          <svg className="nav-item-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="9 18 15 12 9 6"></polyline></svg>
                        </Link>
                      </li>
                      <li>
                        <Link href="/products/crash-rated-barrier" onClick={closeMenu}>
                          <span>Crash Rated Drop Arm Barrier</span>
                          <svg className="nav-item-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="9 18 15 12 9 6"></polyline></svg>
                        </Link>
                      </li>
                    </ul>
                  </div>

                  {/* Column 4: Accessories */}
                  <div className="mega-col">
                    <div className="mega-col-heading-group">
                      <Link href="/products/accessories" className="mega-col-heading" onClick={closeMenu}>
                        Accessories
                      </Link>
                      <span className="cyan-accent-line"></span>
                    </div>
                    <ul className="mega-menu-list">
                      <li>
                        <Link href="/products/safety-devices" onClick={closeMenu}>
                          <span>Safety Devices</span>
                          <svg className="nav-item-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="9 18 15 12 9 6"></polyline></svg>
                        </Link>
                      </li>
                      <li>
                        <Link href="/products/signal-and-flashing-lights" onClick={closeMenu}>
                          <span>Traffic Lights</span>
                          <svg className="nav-item-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="9 18 15 12 9 6"></polyline></svg>
                        </Link>
                      </li>
                      <li>
                        <Link href="/products/loop-detectors" onClick={closeMenu}>
                          <span>Loop Detectors</span>
                          <svg className="nav-item-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="9 18 15 12 9 6"></polyline></svg>
                        </Link>
                      </li>
                      <li>
                        <Link href="/products/electric-gate-locks" onClick={closeMenu}>
                          <span>Gate Locks</span>
                          <svg className="nav-item-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="9 18 15 12 9 6"></polyline></svg>
                        </Link>
                      </li>
                      <li>
                        <Link href="/products/electronic-pulse-generators" onClick={closeMenu}>
                          <span>Pulse Generators</span>
                          <svg className="nav-item-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="9 18 15 12 9 6"></polyline></svg>
                        </Link>
                      </li>
                    </ul>
                  </div>
                </div>
              </div>
            </div>

            {/* 3. Parking Management Solution */}
            <div className={`nav-item has-dropdown ${activeSubmenu === 'parking' ? 'open-mobile-sub' : ''}`}>
              <Link
                href="/products/parking-management-systems"
                className="nav-link"
                onClick={(e) => toggleSubmenu('parking', e)}
              >
                <span>Parking Management</span>
                <svg className="dropdown-arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <polyline points="6 9 12 15 18 9"></polyline>
                </svg>
              </Link>
              <div className="simple-dropdown-menu">
                <ul className="simple-dropdown-list">
                  <li>
                    <Link href="/products/parking-management-solutions" className="simple-dropdown-link" onClick={closeMenu}>
                      <span>Parking Management Solutions</span>
                      <svg className="nav-item-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="9 18 15 12 9 6"></polyline></svg>
                    </Link>
                  </li>
                  <li>
                    <Link href="/products/parking-guidance-solutions" className="simple-dropdown-link" onClick={closeMenu}>
                      <span>Parking Guidance System</span>
                      <svg className="nav-item-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="9 18 15 12 9 6"></polyline></svg>
                    </Link>
                  </li>
                  <li>
                    <Link href="/products/parking-counting-solutions" className="simple-dropdown-link" onClick={closeMenu}>
                      <span>Parking Information System</span>
                      <svg className="nav-item-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="9 18 15 12 9 6"></polyline></svg>
                    </Link>
                  </li>
                </ul>
              </div>
            </div>

            {/* 4. Clientele */}
            <div className="nav-item">
              <Link href="/clientele" className="nav-link" onClick={closeMenu}>Clientele</Link>
            </div>

            {/* 5. Resource */}
            <div className={`nav-item has-dropdown ${activeSubmenu === 'resource' ? 'open-mobile-sub' : ''}`}>
              <Link
                href="/blogs"
                className="nav-link"
                onClick={(e) => toggleSubmenu('resource', e)}
              >
                <span>Resource</span>
                <svg className="dropdown-arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <polyline points="6 9 12 15 18 9"></polyline>
                </svg>
              </Link>
              <div className="simple-dropdown-menu">
                <ul className="simple-dropdown-list">
                  <li>
                    <Link href="/blogs" className="simple-dropdown-link" onClick={closeMenu}>
                      <span>Blog and insight</span>
                      <svg className="nav-item-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="9 18 15 12 9 6"></polyline></svg>
                    </Link>
                  </li>
                  <li>
                    <Link href="/events" className="simple-dropdown-link" onClick={closeMenu}>
                      <span>Events</span>
                      <svg className="nav-item-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="9 18 15 12 9 6"></polyline></svg>
                    </Link>
                  </li>
                </ul>
              </div>
            </div>

            {/* 7. About Us */}
            <div className={`nav-item has-dropdown dropdown-align-right ${activeSubmenu === 'about' ? 'open-mobile-sub' : ''}`}>
              <Link
                href="/why-neptune"
                className="nav-link"
                onClick={(e) => toggleSubmenu('about', e)}
              >
                <span>About Us</span>
                <svg className="dropdown-arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="6 9 12 15 18 9"></polyline></svg>
              </Link>
              <div className="simple-dropdown-menu">
                <ul className="simple-dropdown-list">
                  <li>
                    <Link href="/why-neptune" className="simple-dropdown-link" onClick={closeMenu}>
                      <span>Why Neptune</span>
                      <svg className="nav-item-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="9 18 15 12 9 6"></polyline></svg>
                    </Link>
                  </li>
                  <li>
                    <Link href="/leadership" className="simple-dropdown-link" onClick={closeMenu}>
                      <span>Leadership</span>
                      <svg className="nav-item-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="9 18 15 12 9 6"></polyline></svg>
                    </Link>
                  </li>
                  <li>
                    <Link href="/careers" className="simple-dropdown-link" onClick={closeMenu}>
                      <span>Careers</span>
                      <svg className="nav-item-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="9 18 15 12 9 6"></polyline></svg>
                    </Link>
                  </li>
                  <li>
                    <Link href="/contact" className="simple-dropdown-link" onClick={closeMenu}>
                      <span>Contact Us</span>
                      <svg className="nav-item-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="9 18 15 12 9 6"></polyline></svg>
                    </Link>
                  </li>
                </ul>
              </div>
            </div>

            {/* 8. Call Button (Call Us) */}
            <div className="nav-item nav-item-call">
              <a href="tel:+918010807000" className="nav-call-btn" title="Call Neptune Engineering: +91 8010 807 000" aria-label="Call Us: +91 8010 807 000" onClick={closeMenu}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" className="nav-call-icon"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"></path></svg>
                <span>Call Us</span>
              </a>
            </div>
          </nav>

          {/* Right Header Action */}
          <div className="header-actions">
            {/* Search Icon Button */}
            <button
              type="button"
              className="header-action-icon-btn header-search-icon-btn"
              id="headerSearchBtn"
              aria-label="Search Neptune site and catalog"
              title="Search products, solutions &amp; specs (Press / or Ctrl+K)"
              onClick={openSearch}
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                <circle cx="11" cy="11" r="8"></circle>
                <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
              </svg>
            </button>

            <button
              className={`mobile-menu-toggle ${mobileMenuOpen ? 'active' : ''}`}
              aria-label="Toggle navigation menu"
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            >
              <span></span>
              <span></span>
              <span></span>
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
