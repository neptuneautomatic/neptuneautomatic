'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useAdmin } from './AdminContext';
import { adminFetch } from '@/lib/adminApi';

export default function AdminHeader() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, sidebarMinimized, toggleSidebar } = useAdmin();
  const [showNewMenu, setShowNewMenu] = useState(false);
  const [showNotifs, setShowNotifs] = useState(false);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [searching, setSearching] = useState(false);
  const [showSearchDropdown, setShowSearchDropdown] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setShowSearchDropdown(false);
        setShowNewMenu(false);
        setShowNotifs(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // Determine section title
  const getSectionTitle = () => {
    if (pathname === '/admin' || pathname === '/admin/') return 'Dashboard Overview';
    if (pathname.startsWith('/admin/content')) return 'Universal Website Content';
    if (pathname.startsWith('/admin/pages')) return 'Page Management';
    if (pathname.startsWith('/admin/posts')) return 'Blog Posts';
    if (pathname.startsWith('/admin/comments')) return 'Blog Comments';
    if (pathname.startsWith('/admin/authors')) return 'Authors Directory';
    if (pathname.startsWith('/admin/products')) return 'Product Catalog';
    if (pathname.startsWith('/admin/categories')) return 'Categories & Taxonomies';
    if (pathname.startsWith('/admin/events')) return 'Events & Expos';
    if (pathname.startsWith('/admin/custom-fields')) return 'Dynamic Custom Fields';
    if (pathname.startsWith('/admin/templates')) return 'Visual Templates & Header';
    if (pathname.startsWith('/admin/media')) return 'Media Library';
    if (pathname.startsWith('/admin/menus')) return 'Navigation Menus';
    if (pathname.startsWith('/admin/forms')) return 'Form Builder';
    if (pathname.startsWith('/admin/submissions')) return 'Inquiries & Submissions';
    if (pathname.startsWith('/admin/seo')) return 'Search Engine Optimization (SEO)';
    if (pathname.startsWith('/admin/analytics')) return 'Website Intelligence & Analytics';
    if (pathname.startsWith('/admin/integrations')) return 'Google Analytics';
    if (pathname.startsWith('/admin/revisions')) return 'Revision History & Restore';
    if (pathname.startsWith('/admin/users')) return 'Users & Role Management';
    if (pathname.startsWith('/admin/settings')) return 'Global Website Settings';
    if (pathname.startsWith('/admin/backups')) return 'Database Backups';
    if (pathname.startsWith('/admin/logs')) return 'System Audit Logs';
    return 'Administration';
  };

  const fetchNotifs = async () => {
    try {
      const res = await adminFetch('/api/notifications/');
      if (res.ok) {
        const data = await res.json();
        setNotifications(data.notifications || []);
        setUnreadCount(data.unreadCount ?? (data.notifications || []).filter((n: any) => !n.isRead).length);
      }
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    fetchNotifs();
  }, []);

  useEffect(() => {
    const q = searchQuery.trim();
    if (q.length < 2) {
      setSearchResults([]);
      setShowSearchDropdown(false);
      return;
    }
    const timer = setTimeout(async () => {
      setSearching(true);
      try {
        const res = await adminFetch(`/api/search/?q=${encodeURIComponent(q)}`);
        if (res.ok) {
          const d = await res.json();
          setSearchResults(d.results || []);
          setShowSearchDropdown(true);
        }
      } finally {
        setSearching(false);
      }
    }, 220);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const handleMarkAllRead = async () => {
    await adminFetch('/api/notifications/', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({}) });
    fetchNotifs();
  };

  const handleClearRead = async () => {
    await adminFetch('/api/notifications/', { method: 'DELETE' });
    fetchNotifs();
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchResults.length > 0) {
      setShowSearchDropdown(false);
      router.push(searchResults[0].href);
    } else if (searchQuery.trim()) {
      router.push(`/admin/content?q=${encodeURIComponent(searchQuery.trim())}`);
    }
  };

  return (
    <header className="admin-topbar" style={{
      backgroundColor: 'rgba(255, 255, 255, 0.95)',
      backdropFilter: 'blur(10px)',
      borderBottom: '1px solid #E2E8F0',
      padding: '0 1.75rem',
    }}>
      <div className="admin-topbar-left" style={{ display: 'flex', alignItems: 'center', gap: '0.85rem', minWidth: 0, flex: 1 }}>
        <button
          type="button"
          onClick={toggleSidebar}
          aria-label={sidebarMinimized ? 'Expand sidebar navigation' : 'Collapse sidebar navigation'}
          title={sidebarMinimized ? 'Expand Sidebar' : 'Collapse Sidebar'}
          style={{
            backgroundColor: sidebarMinimized ? '#EFF6FF' : '#F8FAFC',
            border: `1px solid ${sidebarMinimized ? '#BFDBFE' : '#CBD5E1'}`,
            borderRadius: '8px',
            padding: '6px 9px',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: sidebarMinimized ? '#01358b' : '#475569',
            transition: 'all 0.15s ease',
            flexShrink: 0,
          }}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <line x1="3" y1="12" x2="21" y2="12"></line>
            <line x1="3" y1="6" x2="21" y2="6"></line>
            <line x1="3" y1="18" x2="21" y2="18"></line>
          </svg>
        </button>

        <div style={{ minWidth: 0 }}>
          <div style={{ fontSize: '0.67rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.07em', color: '#64748B', lineHeight: 1.1 }}>
            Neptune Administration
          </div>
          <h1 style={{ fontSize: '1.08rem', fontWeight: 800, margin: 0, color: '#0F172A', letterSpacing: '-0.02em', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
            {getSectionTitle()}
          </h1>
        </div>

        {/* Global Backend Federated Search */}
        <div style={{ position: 'relative', marginLeft: 'auto', marginRight: '0.75rem', flex: '0 1 340px', minWidth: '180px' }}>
          <form onSubmit={handleSearchSubmit}>
            <input
              type="search"
              aria-label="Global backend search"
              placeholder="Search pages, posts, products, media, settings..."
              value={searchQuery}
              onFocus={() => {
                if (searchResults.length > 0) setShowSearchDropdown(true);
              }}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{
                padding: '0.48rem 0.9rem 0.48rem 2.2rem',
                borderRadius: '10px',
                border: '1px solid #E2E8F0',
                fontSize: '0.82rem',
                width: '100%',
                boxSizing: 'border-box',
                outline: 'none',
                backgroundColor: '#F8FAFC',
                transition: 'border-color 0.15s ease, background-color 0.15s ease',
              }}
            />
            <svg
              style={{ position: 'absolute', left: '0.75rem', top: '50%', transform: 'translateY(-50%)', color: '#94A3B8' }}
              width="14"
              height="14"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <circle cx="11" cy="11" r="8"></circle>
              <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
            </svg>
          </form>

          {showSearchDropdown && (
            <div
              onMouseLeave={() => setShowSearchDropdown(false)}
              style={{
                position: 'absolute',
                top: '110%',
                left: 0,
                width: 410,
                maxHeight: 400,
                overflowY: 'auto',
                backgroundColor: '#fff',
                border: '1px solid #CBD5E1',
                borderRadius: 10,
                boxShadow: '0 14px 32px rgba(15, 23, 42, 0.16)',
                zIndex: 90,
                padding: '0.5rem',
              }}
            >
              {searching ? (
                <div style={{ padding: '0.75rem', fontSize: '0.8rem', color: '#64748B' }}>Searching across modules...</div>
              ) : searchResults.length === 0 ? (
                <div style={{ padding: '0.75rem', fontSize: '0.8rem', color: '#94A3B8' }}>No matching records found.</div>
              ) : (
                searchResults.map((item) => (
                  <Link
                    key={`${item.category}-${item.id}`}
                    href={item.href}
                    onClick={() => setShowSearchDropdown(false)}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      padding: '0.5rem 0.65rem',
                      borderRadius: 6,
                      textDecoration: 'none',
                      borderBottom: '1px solid #F1F5F9',
                    }}
                  >
                    <div>
                      <div style={{ fontSize: '0.82rem', fontWeight: 700, color: '#0F172A' }}>{item.title}</div>
                      <div style={{ fontSize: '0.72rem', color: '#64748B' }}>{item.subtitle}</div>
                    </div>
                    <span className="admin-badge admin-badge-primary" style={{ fontSize: '0.68rem', flexShrink: 0 }}>
                      {item.category}
                    </span>
                  </Link>
                ))
              )}
            </div>
          )}
        </div>
      </div>

      <div className="admin-topbar-right">
        {/* + New Quick Dropdown */}
        <div style={{ position: 'relative' }}>
          <button
            onClick={() => setShowNewMenu(!showNewMenu)}
            className="admin-btn admin-btn-primary admin-btn-sm"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <line x1="12" y1="5" x2="12" y2="19"></line>
              <line x1="5" y1="12" x2="19" y2="12"></line>
            </svg>
            New
          </button>

          {showNewMenu && (
            <div
              style={{
                position: 'absolute',
                right: 0,
                marginTop: '0.5rem',
                backgroundColor: '#FFFFFF',
                border: '1px solid #E5E7EB',
                borderRadius: '8px',
                boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.1)',
                width: '180px',
                zIndex: 60,
                padding: '0.5rem 0'
              }}
              onMouseLeave={() => setShowNewMenu(false)}
            >
              <Link
                href="/admin/pages?action=new"
                onClick={() => setShowNewMenu(false)}
                style={{ display: 'block', padding: '0.5rem 1rem', fontSize: '0.85rem', color: '#374151', textDecoration: 'none' }}
              >
                + New Page
              </Link>
              <Link
                href="/admin/posts?action=new"
                onClick={() => setShowNewMenu(false)}
                style={{ display: 'block', padding: '0.5rem 1rem', fontSize: '0.85rem', color: '#374151', textDecoration: 'none' }}
              >
                + New Blog Post
              </Link>
              <Link
                href="/admin/products?action=new"
                onClick={() => setShowNewMenu(false)}
                style={{ display: 'block', padding: '0.5rem 1rem', fontSize: '0.85rem', color: '#374151', textDecoration: 'none' }}
              >
                + New Product
              </Link>
              <Link
                href="/admin/media"
                onClick={() => setShowNewMenu(false)}
                style={{ display: 'block', padding: '0.5rem 1rem', fontSize: '0.85rem', color: '#374151', textDecoration: 'none' }}
              >
                + Upload Media
              </Link>
            </div>
          )}
        </div>

        {/* Notifications Icon & Popover */}
        <div style={{ position: 'relative' }}>
          <button
            type="button"
            aria-label={`Notifications (${unreadCount} unread)`}
            onClick={() => setShowNotifs(!showNotifs)}
            style={{
              background: 'none',
              border: 'none',
              position: 'relative',
              cursor: 'pointer',
              padding: '0.4rem',
              color: '#4B5563',
              borderRadius: '50%',
              display: 'flex',
              alignItems: 'center'
            }}
          >
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"></path>
              <path d="M13.73 21a2 2 0 0 1-3.46 0"></path>
            </svg>
            {unreadCount > 0 && (
              <span
                style={{
                  position: 'absolute',
                  top: 0,
                  right: 0,
                  minWidth: 16,
                  height: 16,
                  padding: '0 4px',
                  backgroundColor: '#D32628',
                  color: '#fff',
                  fontSize: '0.65rem',
                  fontWeight: 800,
                  borderRadius: 9999,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                {unreadCount}
              </span>
            )}
          </button>

          {showNotifs && (
            <div
              style={{
                position: 'absolute',
                right: 0,
                marginTop: '0.5rem',
                backgroundColor: '#FFFFFF',
                border: '1px solid #E5E7EB',
                borderRadius: '8px',
                boxShadow: '0 10px 25px -3px rgba(0, 0, 0, 0.15)',
                width: '360px',
                zIndex: 80,
                padding: '0.75rem'
              }}
              onMouseLeave={() => setShowNotifs(false)}
            >
              <div style={{ fontWeight: 700, fontSize: '0.85rem', paddingBottom: '0.5rem', borderBottom: '1px solid #E5E7EB', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span>Notifications ({unreadCount} unread)</span>
                <div style={{ display: 'flex', gap: '0.4rem' }}>
                  <button type="button" onClick={handleMarkAllRead} style={{ background: 'none', border: 'none', color: '#01358b', fontSize: '0.72rem', fontWeight: 700, cursor: 'pointer' }}>
                    Mark all read
                  </button>
                  <button type="button" onClick={handleClearRead} style={{ background: 'none', border: 'none', color: '#DC2626', fontSize: '0.72rem', cursor: 'pointer' }}>
                    Clear read
                  </button>
                </div>
              </div>
              <div style={{ maxHeight: '290px', overflowY: 'auto' }}>
                {notifications.length === 0 ? (
                  <div style={{ padding: '1rem', textAlign: 'center', color: '#9CA3AF', fontSize: '0.82rem' }}>
                    No recent notifications
                  </div>
                ) : (
                  notifications.map((n) => (
                    <div
                      key={n.id}
                      onClick={() => {
                        if (n.link) {
                          setShowNotifs(false);
                          router.push(n.link);
                        }
                      }}
                      style={{
                        padding: '0.65rem 0.5rem',
                        borderBottom: '1px solid #F3F4F6',
                        backgroundColor: n.isRead ? 'transparent' : '#F8FAFC',
                        cursor: n.link ? 'pointer' : 'default',
                      }}
                    >
                      <div style={{ fontWeight: 700, fontSize: '0.82rem', color: '#111827' }}>{n.title}</div>
                      <div style={{ fontSize: '0.75rem', color: '#4B5563' }}>{n.message}</div>
                      <div style={{ fontSize: '0.7rem', color: '#9CA3AF', marginTop: 2 }}>
                        {new Date(n.createdAt).toLocaleString()}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* User Profile Pill */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', paddingLeft: '0.75rem', borderLeft: '1px solid #E2E8F0' }}>
          <div
            style={{
              width: 34,
              height: 34,
              borderRadius: '50%',
              background: 'linear-gradient(135deg, #01358b 0%, #0284C7 100%)',
              color: '#FFFFFF',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontWeight: 800,
              fontSize: '0.85rem',
              flexShrink: 0,
            }}
          >
            {user?.name ? user.name[0].toUpperCase() : 'A'}
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', lineHeight: 1.2 }}>
            <span style={{ fontSize: '0.8rem', fontWeight: 700, color: '#0F172A', maxWidth: 130, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {user?.name || 'Administrator'}
            </span>
            <span style={{ fontSize: '0.68rem', fontWeight: 600, color: '#01358b' }}>
              {user?.role?.name || 'Super Admin'}
            </span>
          </div>
        </div>
      </div>
    </header>
  );
}
