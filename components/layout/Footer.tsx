'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { useModal } from '@/context/ModalContext';
import { useSiteConfig } from '@/context/SiteConfigContext';

const CORE_FOOTER_PATHS = new Set([
  '/why-neptune',
  '/leadership',
  '/careers',
  '/events',
  '/blogs',
  '/clientele',
  '/contact',
  '/privacy-policy',
  '/terms-and-conditions',
]);

export default function Footer() {
  const router = useRouter();
  const { openQuote } = useModal();
  const siteConfig = useSiteConfig();
  const [subscribed, setSubscribed] = useState(false);
  const [email, setEmail] = useState('');

  const customFooterLinks = siteConfig.footerQuickLinksMenu.filter((item) => {
    const clean = item.url.replace(/\/+$/, '') || '/';
    return !CORE_FOOTER_PATHS.has(clean);
  });
  const addressLines = siteConfig.contactAddress
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    if (email.trim()) {
      setSubscribed(true);
      let refId = '';
      try {
        const res = await fetch('/api/forms/submit/', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            formCode: 'newsletter',
            formSlug: 'newsletter',
            sourcePage: typeof window !== 'undefined' ? window.location.pathname : '/',
            data: {
              email: email.trim(),
              subject: 'Newsletter Subscription',
              message: 'User opted in to newsletter and newly published engineering blog alerts.',
            },
          }),
        });
        const json = await res.json().catch(() => ({}));
        refId = json.submissionId || '';
        if (typeof window !== 'undefined' && typeof (window as any).naplTrack === 'function') {
          (window as any).naplTrack('form_submit', {
            formSlug: 'newsletter',
            submissionId: refId || undefined,
          });
        }
      } catch (err) {
        console.error('Failed to subscribe', err);
      }
      setEmail('');
      const params = new URLSearchParams();
      if (refId) params.set('ref', refId);
      router.push(`/thank-you/newsletter${params.toString() ? `?${params.toString()}` : ''}`);
    }
  };

  return (
    <footer className="site-footer" id="contact">
      <div className="layout-container">
        {/* Main Columns */}
        <div className="footer-top-grid">
          {/* Col 1: About */}
          <div className="footer-col-about">
            <Link href="/" aria-label="Neptune Automatic Home" style={{ display: 'inline-block', marginBottom: '0.5rem' }}>
              <Image
                src="/assets/images/neptune-logo-white.png"
                alt={siteConfig.siteTitle}
                width={200}
                height={50}
                style={{ height: 'auto', width: '200px' }}
              />
            </Link>
            <p>
              Neptune Automatic Pvt. Ltd. is India&apos;s premier manufacturer and turnkey integrator of high-performance access automation, parking management systems, and high-security hostile vehicle mitigation solutions since 2005.
            </p>
            <div className="footer-social-links">
              <a
                href={siteConfig.socialLinkedin}
                target="_blank"
                rel="noopener noreferrer"
                className="social-link"
                aria-label="LinkedIn"
              >
                <svg viewBox="0 0 24 24" fill="currentColor">
                  <path d="M19 0h-14c-2.761 0-5 2.239-5 5v14c0 2.761 2.239 5 5 5h14c2.762 0 5-2.239 5-5v-14c0-2.761-2.238-5-5-5zm-11 19h-3v-11h3v11zm-1.5-12.268c-.966 0-1.75-.79-1.75-1.764s.784-1.764 1.75-1.764 1.75.79 1.75 1.764-.783 1.764-1.75 1.764zm13.5 12.268h-3v-5.604c0-3.368-4-3.113-4 0v5.604h-3v-11h3v1.765c1.396-2.586 7-2.777 7 2.476v6.759z" />
                </svg>
              </a>
              <a
                href={siteConfig.socialYoutube}
                target="_blank"
                rel="noopener noreferrer"
                className="social-link"
                aria-label="YouTube"
              >
                <svg viewBox="0 0 24 24" fill="currentColor">
                  <path d="M19.615 3.184c-3.604-.246-11.631-.245-15.23 0-3.897.266-4.356 2.62-4.385 8.816.029 6.185.484 8.549 4.385 8.816 3.6.245 11.626.246 15.23 0 3.897-.266 4.356-2.62 4.385-8.816-.029-6.185-.484-8.549-4.385-8.816zm-10.615 12.816v-8l8 3.993-8 4.007z" />
                </svg>
              </a>
              <a
                href={siteConfig.socialFacebook}
                target="_blank"
                rel="noopener noreferrer"
                className="social-link"
                aria-label="Facebook"
              >
                <svg viewBox="0 0 24 24" fill="currentColor">
                  <path d="M9 8h-3v4h3v12h5v-12h3.642l.358-4h-4v-1.667c0-.955.192-1.333 1.115-1.333h2.885v-5h-3.808c-3.596 0-5.192 1.583-5.192 4.615v3.385z" />
                </svg>
              </a>
            </div>
          </div>

          {/* Col 2: Divisions & Products */}
          <div className="footer-col">
            <h5 className="footer-col-title">Divisions &amp; Products</h5>
            <ul className="footer-menu">
              <li><Link href="/products/access-automation">Access Automation</Link></li>
              <li><Link href="/products/parking-management-systems">Parking Management</Link></li>
              <li><Link href="/products/accessories">System Accessories</Link></li>
              <li><Link href="/products/automatic-boom-barrier">Boom Barriers</Link></li>
              <li><Link href="/products/premium-high-security-bollards">Security Bollards</Link></li>
              <li><Link href="/products">All Products Catalog &rarr;</Link></li>
            </ul>
          </div>

          {/* Col 3: Company */}
          <div className="footer-col">
            <h5 className="footer-col-title">Company</h5>
            <ul className="footer-menu">
              <li><Link href="/why-neptune">Why Neptune</Link></li>
              <li><Link href="/leadership">Leadership Team</Link></li>
              <li><Link href="/careers">Careers &amp; Openings</Link></li>
              <li><Link href="/events">Summits &amp; Events</Link></li>
              <li><Link href="/blogs">Engineering Blogs</Link></li>
              <li><Link href="/clientele">Client References</Link></li>
              <li><Link href="/contact">Contact Support</Link></li>
              {customFooterLinks.map((item) => (
                <li key={item.id}>
                  <Link href={item.url} target={item.target === '_blank' ? '_blank' : undefined}>
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Col 4: Newsletter & Contact */}
          <div className="footer-col footer-newsletter">
            <h5 className="footer-col-title">Subscribe to Newsletter</h5>
            <p>Subscribe for our latest news, product updates, and smart automation bulletins straight to your inbox.</p>
            <form className="newsletter-form" data-form="newsletter" onSubmit={handleSubscribe}>
              <input
                type="email"
                name="email"
                placeholder="Your work email..."
                required
                className="newsletter-input"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
              <button type="submit" className="btn btn-primary btn-sm">Join</button>
            </form>
            <div style={{ fontSize: '0.85rem', color: '#94a3b8', marginTop: '1rem', lineHeight: '1.6' }}>
              {addressLines.length > 0 ? (
                addressLines.map((line, idx) => {
                  const colonIdx = line.indexOf(':');
                  if (colonIdx > 0 && colonIdx < 24) {
                    const label = line.slice(0, colonIdx + 1);
                    const rest = line.slice(colonIdx + 1).trim();
                    return (
                      <div key={idx} style={{ marginTop: idx > 0 ? '0.5rem' : 0 }}>
                        <strong>{label}</strong>
                        <br />
                        {rest}
                      </div>
                    );
                  }
                  return <div key={idx}>{line}</div>;
                })
              ) : (
                <>
                  <strong>Head Quarter :</strong><br />
                  Sector 156, Noida, Uttar Pradesh 201304<br />
                  <strong style={{ display: 'inline-block', marginTop: '0.5rem' }}>Office :</strong><br />
                  A-11, A Block, Sector 59, Noida, Uttar Pradesh 201309
                </>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Copyright & Bottom Bar */}
      <div className="footer-bottom-bar">
        <div className="layout-container">
          <div>
            {siteConfig.footerCopyright}
          </div>
          <div className="footer-legal-links">
            <Link href="/privacy-policy">Privacy Policy</Link>
            <Link href="/terms-and-conditions">Terms &amp; Conditions</Link>
            <Link href="/contact">Support &amp; Locations</Link>
            <Link href="/products">Sitemap &amp; Directory</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
