'use client';

import React, { Suspense, useState } from 'react';
import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import { useAdmin } from './AdminContext';

interface NavItem {
  label: string;
  href: string;
  icon: React.ReactNode;
  badge?: number | null;
  badgeColor?: string;
}

interface NavGroup {
  group: string;
  items: NavItem[];
}

function AdminSidebarInner() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const currentType = searchParams ? searchParams.get('type') : null;
  const {
    user,
    pendingCount,
    productEnquiryPendingCount,
    generalContactPendingCount,
    logout,
    sidebarMinimized,
    toggleSidebar,
  } = useAdmin();
  const [isHovered, setIsHovered] = useState(false);
  const [navFilter, setNavFilter] = useState('');

  const isExpanded = !sidebarMinimized || isHovered;

  const navGroups: NavGroup[] = [
    {
      group: 'OVERVIEW',
      items: [
        {
          label: 'Dashboard',
          href: '/admin',
          icon: (
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="3" y="3" width="7" height="7"></rect>
              <rect x="14" y="3" width="7" height="7"></rect>
              <rect x="14" y="14" width="7" height="7"></rect>
              <rect x="3" y="14" width="7" height="7"></rect>
            </svg>
          ),
        },
      ],
    },
    {
      group: 'CONTENT MANAGEMENT',
      items: [
        {
          label: 'Website Content',
          href: '/admin/content',
          icon: (
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M4 6h16"></path>
              <path d="M4 12h16"></path>
              <path d="M4 18h10"></path>
            </svg>
          ),
        },
        {
          label: 'Pages',
          href: '/admin/pages',
          icon: (
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
              <polyline points="14 2 14 8 20 8"></polyline>
              <line x1="16" y1="13" x2="8" y2="13"></line>
              <line x1="16" y1="17" x2="8" y2="17"></line>
              <polyline points="10 9 9 9 8 9"></polyline>
            </svg>
          ),
        },
        {
          label: 'Blog Posts',
          href: '/admin/posts',
          icon: (
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 20h9"></path>
              <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"></path>
            </svg>
          ),
        },
        {
          label: 'Blog Comments',
          href: '/admin/comments',
          icon: (
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path>
            </svg>
          ),
        },
        {
          label: 'Authors',
          href: '/admin/authors',
          icon: (
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
              <circle cx="12" cy="7" r="4"></circle>
            </svg>
          ),
        },
        {
          label: 'Product Catalog',
          href: '/admin/products',
          icon: (
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"></path>
              <line x1="3" y1="6" x2="21" y2="6"></line>
              <path d="M16 10a4 4 0 0 1-8 0"></path>
            </svg>
          ),
        },
        {
          label: 'Categories',
          href: '/admin/categories',
          icon: (
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="8" y1="6" x2="21" y2="6"></line>
              <line x1="8" y1="12" x2="21" y2="12"></line>
              <line x1="8" y1="18" x2="21" y2="18"></line>
              <line x1="3" y1="6" x2="3.01" y2="6"></line>
              <line x1="3" y1="12" x2="3.01" y2="12"></line>
              <line x1="3" y1="18" x2="3.01" y2="18"></line>
            </svg>
          ),
        },
        {
          label: 'Events & Expos',
          href: '/admin/events',
          icon: (
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect>
              <line x1="16" y1="2" x2="16" y2="6"></line>
              <line x1="8" y1="2" x2="8" y2="6"></line>
              <line x1="3" y1="10" x2="21" y2="10"></line>
            </svg>
          ),
        },
        {
          label: 'Custom Fields',
          href: '/admin/custom-fields',
          icon: (
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <polygon points="12 2 2 7 12 12 22 7 12 2"></polygon>
              <polyline points="2 17 12 22 22 17"></polyline>
              <polyline points="2 12 12 17 22 12"></polyline>
            </svg>
          ),
        },
        {
          label: 'Clientele',
          href: '/admin/clients',
          icon: (
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M3 21h18"></path>
              <path d="M5 21V7l8-4v18"></path>
              <path d="M19 21V11l-6-4"></path>
            </svg>
          ),
        },
        {
          label: 'Media Library',
          href: '/admin/media',
          icon: (
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect>
              <circle cx="8.5" cy="8.5" r="1.5"></circle>
              <polyline points="21 15 16 10 5 21"></polyline>
            </svg>
          ),
        },
        {
          label: 'Menus',
          href: '/admin/menus',
          icon: (
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="3" y1="12" x2="21" y2="12"></line>
              <line x1="3" y1="6" x2="21" y2="6"></line>
              <line x1="3" y1="18" x2="21" y2="18"></line>
            </svg>
          ),
        },
        {
          label: 'Visual Templates & Header',
          href: '/admin/templates',
          icon: (
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="3" y="3" width="18" height="18" rx="2"></rect>
              <line x1="3" y1="9" x2="21" y2="9"></line>
              <line x1="9" y1="21" x2="9" y2="9"></line>
            </svg>
          ),
        },
      ],
    },
    {
      group: 'LEADS & CRM',
      items: [
        {
          label: 'Product Enquiry',
          href: '/admin/submissions?type=product-enquiry',
          badge: productEnquiryPendingCount > 0 ? productEnquiryPendingCount : null,
          badgeColor: '#D32628',
          icon: (
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"></path>
              <line x1="3" y1="6" x2="21" y2="6"></line>
              <path d="M16 10a4 4 0 0 1-8 0"></path>
            </svg>
          ),
        },
        {
          label: 'Contact Us',
          href: '/admin/submissions?type=contact-us',
          badge: generalContactPendingCount > 0 ? generalContactPendingCount : null,
          badgeColor: '#0284C7',
          icon: (
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"></path>
              <polyline points="22,6 12,13 2,6"></polyline>
            </svg>
          ),
        },
        {
          label: 'All Enquiry',
          href: '/admin/submissions',
          badge: pendingCount > 0 ? pendingCount : null,
          badgeColor: '#01358b',
          icon: (
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"></path>
              <rect x="8" y="2" width="8" height="4" rx="1" ry="1"></rect>
              <path d="M9 12h6"></path>
              <path d="M9 16h6"></path>
            </svg>
          ),
        },
        {
          label: 'Form Builder',
          href: '/admin/forms',
          icon: (
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="3" y="3" width="18" height="18" rx="2"></rect>
              <path d="M7 8h10"></path>
              <path d="M7 12h6"></path>
              <path d="M7 16h8"></path>
            </svg>
          ),
        },
      ],
    },
    {
      group: 'WEBSITE INTELLIGENCE',
      items: [
        {
          label: 'Analytics & Journeys',
          href: '/admin/analytics',
          icon: (
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M18 20V10"></path>
              <path d="M12 20V4"></path>
              <path d="M6 20v-6"></path>
            </svg>
          ),
        },
        {
          label: 'Live Activity Monitor',
          href: '/admin/analytics?tab=live',
          icon: (
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="10"></circle>
              <polyline points="12 6 12 12 16 14"></polyline>
            </svg>
          ),
        },
        {
          label: 'Google Analytics',
          href: '/admin/integrations',
          icon: (
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="22 12 18 12 15 21 9 3 6 12 2 12"></polyline>
            </svg>
          ),
        },
      ],
    },
    {
      group: 'GROWTH & SEO',
      items: [
        {
          label: 'SEO Studio & Audit',
          href: '/admin/seo',
          icon: (
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="11" cy="11" r="8"></circle>
              <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
            </svg>
          ),
        },
      ],
    },
    {
      group: 'SYSTEM & SETTINGS',
      items: [
        {
          label: 'Users & Roles',
          href: '/admin/users',
          icon: (
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path>
              <circle cx="9" cy="7" r="4"></circle>
              <path d="M23 21v-2a4 4 0 0 0-3-3.87"></path>
              <path d="M16 3.13a4 4 0 0 1 0 7.75"></path>
            </svg>
          ),
        },
        {
          label: 'Website Settings',
          href: '/admin/settings',
          icon: (
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="3"></circle>
              <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"></path>
            </svg>
          ),
        },
        {
          label: 'Revision History',
          href: '/admin/revisions',
          icon: (
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="10"></circle>
              <polyline points="12 6 12 12 16 14"></polyline>
            </svg>
          ),
        },
        {
          label: 'Backups',
          href: '/admin/backups',
          icon: (
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="21 8 21 21 3 21 3 8"></polyline>
              <rect x="1" y="3" width="22" height="5"></rect>
              <line x1="10" y1="12" x2="14" y2="12"></line>
            </svg>
          ),
        },
        {
          label: 'Audit Logs',
          href: '/admin/logs',
          icon: (
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
              <polyline points="14 2 14 8 20 8"></polyline>
              <line x1="16" y1="13" x2="8" y2="13"></line>
              <line x1="16" y1="17" x2="8" y2="17"></line>
            </svg>
          ),
        },
      ],
    },
  ];

  const filteredGroups = navFilter.trim()
    ? navGroups
        .map((g) => ({
          ...g,
          items: g.items.filter((it) =>
            it.label.toLowerCase().includes(navFilter.trim().toLowerCase())
          ),
        }))
        .filter((g) => g.items.length > 0)
    : navGroups;

  return (
    <div
      className="admin-sidebar-placeholder"
      style={{
        width: sidebarMinimized ? '72px' : '268px',
        flexShrink: 0,
        position: 'relative',
        transition: 'width 0.24s cubic-bezier(0.4, 0, 0.2, 1)',
        zIndex: 50,
      }}
    >
      <aside
        aria-label="Backend Sidebar Navigation"
        className={`admin-sidebar ${sidebarMinimized ? 'is-minimized' : ''}`}
        onMouseEnter={() => {
          if (sidebarMinimized) setIsHovered(true);
        }}
        onMouseLeave={() => {
          if (sidebarMinimized) setIsHovered(false);
        }}
        style={{
          width: isExpanded ? '268px' : '72px',
          position: 'fixed',
          top: 0,
          left: 0,
          bottom: 0,
          height: '100vh',
          zIndex: 100,
          transition: 'width 0.24s cubic-bezier(0.4, 0, 0.2, 1), box-shadow 0.24s ease',
          boxShadow: sidebarMinimized && isHovered ? '8px 0 28px rgba(2, 6, 23, 0.45)' : 'none',
          overflowX: 'hidden',
          display: 'flex',
          flexDirection: 'column',
          background: 'linear-gradient(180deg, #0B1221 0%, #0F172A 65%, #0B1325 100%)',
          borderRight: '1px solid rgba(148, 163, 184, 0.14)',
        }}
      >
        <div
          className="admin-sidebar-header"
          style={{
            padding: isExpanded ? '1rem 1rem 0.9rem 1rem' : '1rem 0.5rem 0.9rem 0.5rem',
            borderBottom: '1px solid rgba(148, 163, 184, 0.14)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: isExpanded ? 'space-between' : 'center',
            gap: '0.5rem',
            position: 'relative',
          }}
        >
          <Link
            href="/admin"
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: isExpanded ? 'flex-start' : 'center',
              textDecoration: 'none',
              flex: isExpanded ? 1 : 'none',
              overflow: 'hidden',
            }}
            title="Neptune Management Portal"
          >
            <div
              style={{
                backgroundColor: '#FFFFFF',
                borderRadius: '10px',
                padding: isExpanded ? '6px 12px' : '6px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: '0 4px 14px rgba(0, 0, 0, 0.25)',
                border: '1px solid rgba(255, 255, 255, 0.18)',
                width: isExpanded ? '100%' : '46px',
                height: '40px',
                boxSizing: 'border-box',
                transition: 'all 0.2s ease',
              }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/assets/images/neptune-logo.png"
                alt="Neptune Automatic Official Logo"
                style={{
                  maxHeight: '28px',
                  width: isExpanded ? 'auto' : '32px',
                  maxWidth: '100%',
                  objectFit: 'contain',
                  display: 'block',
                }}
              />
            </div>
            {isExpanded && (
              <div style={{ marginTop: '0.45rem', paddingLeft: '2px', display: 'flex', alignItems: 'center', gap: 6 }}>
                <span style={{ width: 6, height: 6, borderRadius: '50%', backgroundColor: '#10B981', display: 'inline-block' }} />
                <span style={{ fontSize: '0.67rem', color: '#94A3B8', textTransform: 'uppercase', letterSpacing: '0.09em', fontWeight: 700 }}>
                  CMS &amp; Analytics Studio
                </span>
              </div>
            )}
          </Link>

          {/* Pin / Auto-minimize Toggle Button */}
          {isExpanded && (
            <button
              type="button"
              onClick={toggleSidebar}
              aria-label={sidebarMinimized ? 'Pin Sidebar Open' : 'Collapse Sidebar'}
              title={sidebarMinimized ? 'Pin Sidebar Open' : 'Collapse Sidebar'}
              style={{
                backgroundColor: sidebarMinimized ? 'rgba(37, 99, 235, 0.35)' : 'rgba(255, 255, 255, 0.08)',
                color: sidebarMinimized ? '#93C5FD' : '#CBD5E1',
                border: '1px solid rgba(148, 163, 184, 0.2)',
                borderRadius: '7px',
                width: '30px',
                height: '30px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                flexShrink: 0,
                fontSize: '0.85rem',
                transition: 'all 0.15s ease',
              }}
            >
              {sidebarMinimized ? '📌' : '«'}
            </button>
          )}
        </div>

        {/* Quick Menu Filter when expanded */}
        {isExpanded && (
          <div style={{ padding: '0.65rem 0.75rem 0.25rem 0.75rem' }}>
            <input
              type="search"
              aria-label="Filter backend navigation menu"
              placeholder="Jump to module..."
              value={navFilter}
              onChange={(e) => setNavFilter(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Escape') setNavFilter('');
              }}
              style={{
                width: '100%',
                boxSizing: 'border-box',
                padding: '0.42rem 0.7rem',
                borderRadius: '8px',
                backgroundColor: 'rgba(255, 255, 255, 0.06)',
                border: '1px solid rgba(148, 163, 184, 0.2)',
                color: '#F1F5F9',
                fontSize: '0.77rem',
                outline: 'none',
              }}
            />
          </div>
        )}

        <nav className="admin-sidebar-nav" style={{ padding: isExpanded ? '0.6rem 0.6rem' : '0.75rem 0.4rem' }}>
          {filteredGroups.map((group) => (
            <div key={group.group} style={{ marginBottom: isExpanded ? '0.9rem' : '0.6rem' }}>
              {isExpanded ? (
                <div
                  style={{
                    fontSize: '0.64rem',
                    fontWeight: 800,
                    color: '#64748B',
                    letterSpacing: '0.09em',
                    textTransform: 'uppercase',
                    padding: '0.25rem 0.7rem 0.38rem',
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                  }}
                >
                  {group.group}
                </div>
              ) : (
                <div style={{ height: '1px', backgroundColor: 'rgba(148, 163, 184, 0.15)', margin: '0.45rem 0.5rem' }} />
              )}
              {group.items.map((item) => {
                let isActive = false;
                if (item.href === '/admin') {
                  isActive = pathname === '/admin' || pathname === '/admin/';
                } else if (item.href.includes('type=product-enquiry')) {
                  isActive = (pathname === '/admin/submissions' || pathname === '/admin/enquiries') && currentType === 'product-enquiry';
                } else if (item.href.includes('type=contact-us') || item.href.includes('type=general')) {
                  isActive = (pathname === '/admin/submissions' || pathname === '/admin/contacts') && (currentType === 'contact-us' || currentType === 'contact' || currentType === 'general');
                } else if (item.href === '/admin/submissions') {
                  isActive = (pathname === '/admin/submissions' || pathname === '/admin/enquiries' || pathname === '/admin/contacts') && (!currentType || currentType === 'all');
                } else if (item.href.includes('tab=live')) {
                  isActive = pathname === '/admin/analytics' && searchParams?.get('tab') === 'live';
                } else {
                  isActive = pathname === item.href || pathname.startsWith(`${item.href}/`);
                }
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    aria-current={isActive ? 'page' : undefined}
                    className={`admin-nav-item ${isActive ? 'is-active' : ''}`}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: isExpanded ? 'space-between' : 'center',
                      padding: isExpanded ? '0.58rem 0.8rem' : '0.62rem 0',
                      position: 'relative',
                    }}
                    title={!isExpanded ? item.label : undefined}
                  >
                    <span
                      className="admin-nav-item-left"
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.75rem',
                        justifyContent: isExpanded ? 'flex-start' : 'center',
                        width: isExpanded ? 'auto' : '100%',
                      }}
                    >
                      <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: 22, height: 22, flexShrink: 0 }}>
                        {item.icon}
                      </span>
                      {isExpanded && (
                        <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                          {item.label}
                        </span>
                      )}
                    </span>
                    {item.badge ? (
                      isExpanded ? (
                        <span
                          className="admin-nav-badge"
                          style={{
                            backgroundColor: (item as any).badgeColor || '#D32628',
                            color: '#FFFFFF',
                            fontWeight: 700,
                            padding: '0.15rem 0.5rem',
                            borderRadius: '9999px',
                            fontSize: '0.72rem',
                            boxShadow: '0 2px 6px rgba(211, 38, 40, 0.4)',
                            flexShrink: 0,
                          }}
                        >
                          {item.badge}
                        </span>
                      ) : (
                        <span
                          style={{
                            position: 'absolute',
                            top: '6px',
                            right: '12px',
                            width: '8px',
                            height: '8px',
                            borderRadius: '50%',
                            backgroundColor: (item as any).badgeColor || '#D32628',
                            boxShadow: '0 0 6px rgba(211, 38, 40, 0.8)',
                          }}
                        />
                      )
                    ) : null}
                  </Link>
                );
              })}
            </div>
          ))}
        </nav>

        <div
          style={{
            padding: isExpanded ? '1rem' : '0.75rem 0.5rem',
            borderTop: '1px solid #1F2937',
            backgroundColor: '#0B0F19',
            overflow: 'hidden',
          }}
        >
          {isExpanded ? (
            <>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.75rem' }}>
                <div style={{ overflow: 'hidden' }}>
                  <div style={{ fontSize: '0.85rem', fontWeight: 600, color: '#F3F4F6', whiteSpace: 'nowrap', textOverflow: 'ellipsis', overflow: 'hidden' }}>
                    {user?.name || 'Administrator'}
                  </div>
                  <div style={{ display: 'inline-block', fontSize: '0.68rem', color: '#10B981', backgroundColor: 'rgba(16, 185, 129, 0.12)', padding: '0.1rem 0.45rem', borderRadius: 4, fontWeight: 700, marginTop: 2 }}>
                    {user?.role?.name || 'Super Admin'}
                  </div>
                </div>
                <button
                  onClick={logout}
                  title="Sign Out"
                  style={{
                    background: 'none',
                    border: 'none',
                    color: '#9CA3AF',
                    cursor: 'pointer',
                    padding: '0.35rem',
                    borderRadius: 4,
                    display: 'flex',
                    alignItems: 'center',
                  }}
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path>
                    <polyline points="16 17 21 12 16 7"></polyline>
                    <line x1="21" y1="12" x2="9" y2="12"></line>
                  </svg>
                </button>
              </div>

              <Link
                href="/"
                target="_blank"
                className="admin-btn admin-btn-secondary admin-btn-sm"
                style={{
                  width: '100%',
                  boxSizing: 'border-box',
                  backgroundColor: '#1F2937',
                  color: '#E5E7EB',
                  borderColor: '#374151',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '0.4rem',
                  fontSize: '0.78rem',
                }}
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"></path>
                  <polyline points="15 3 21 3 21 9"></polyline>
                  <line x1="10" y1="14" x2="21" y2="3"></line>
                </svg>
                Open Website
              </Link>
            </>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px' }}>
              <div
                title={`${user?.name || 'Administrator'} (${user?.role?.name || 'Admin'})`}
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: '50%',
                  backgroundColor: '#01358B',
                  color: '#FFFFFF',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontWeight: 700,
                  fontSize: '0.8rem',
                }}
              >
                {(user?.name || 'A').charAt(0).toUpperCase()}
              </div>
              <button
                onClick={logout}
                title="Sign Out"
                style={{
                  background: 'none',
                  border: 'none',
                  color: '#9CA3AF',
                  cursor: 'pointer',
                  padding: '4px',
                  borderRadius: 4,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path>
                  <polyline points="16 17 21 12 16 7"></polyline>
                  <line x1="21" y1="12" x2="9" y2="12"></line>
                </svg>
              </button>
            </div>
          )}
        </div>
      </aside>
    </div>
  );
}

export default function AdminSidebar() {
  return (
    <Suspense fallback={<aside className="admin-sidebar" />}>
      <AdminSidebarInner />
    </Suspense>
  );
}
