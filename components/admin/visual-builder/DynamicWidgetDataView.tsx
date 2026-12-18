'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { WidgetType } from './builderTypes';

export default function DynamicWidgetDataView({
  type,
  content,
  cssClass,
  inlineCss,
  isEditing = false,
}: {
  type: WidgetType;
  content: Record<string, any>;
  cssClass?: string;
  inlineCss: React.CSSProperties;
  isEditing?: boolean;
}) {
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [searching, setSearching] = useState(false);

  const count = Number(content.count || content.limit || 4);
  const categorySlug = content.categorySlug || 'all';

  useEffect(() => {
    let kind = '';
    if (['posts_grid', 'posts_list', 'related_posts', 'blog_carousel'].includes(type)) kind = 'posts';
    else if (type === 'blog_category_listing') kind = 'blog_categories';
    else if (['product_grid', 'product_carousel', 'related_products', 'product_category', 'product_comparison'].includes(type)) kind = 'products';
    else if (['event_listing', 'event_calendar', 'related_events'].includes(type)) kind = 'events';
    else if (type === 'logo_carousel') kind = 'clients';
    else if (type === 'nav_menu') kind = 'menu';

    if (!kind) {
      setLoading(false);
      return;
    }

    const params = new URLSearchParams({
      kind,
      limit: String(count),
      category: categorySlug,
      slug: content.menuSlug || 'primary_header',
    });

    fetch(`/api/builder/data/?${params.toString()}`)
      .then((res) => (res.ok ? res.json() : ({} as any)))
      .then((d: any) => {
        setItems(d.posts || d.categories || d.products || d.events || d.clients || d.items || []);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [type, count, categorySlug, content.menuSlug]);

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim() || isEditing) return;
    setSearching(true);
    try {
      const res = await fetch(`/api/builder/data/?kind=search&q=${encodeURIComponent(searchQuery.trim())}`);
      if (res.ok) {
        const d = await res.json();
        setSearchResults(d.results || []);
      }
    } finally {
      setSearching(false);
    }
  };

  if (type === 'search_bar') {
    return (
      <div className={cssClass} style={{ ...inlineCss }}>
        <form onSubmit={handleSearch} style={{ display: 'flex', gap: '0.5rem', maxWidth: '580px' }}>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={content.placeholder || 'Search products, articles, specs...'}
            style={{ flex: 1, padding: '0.75rem 1rem', borderRadius: 8, border: '1px solid #CBD5E1', fontSize: '0.92rem' }}
          />
          <button
            type="submit"
            disabled={searching}
            style={{ padding: '0.75rem 1.25rem', borderRadius: 8, backgroundColor: 'var(--vb-primary, #01358b)', color: '#fff', border: 'none', fontWeight: 700, cursor: 'pointer' }}
          >
            {searching ? '...' : 'Search'}
          </button>
        </form>
        {searchResults.length > 0 && (
          <div style={{ marginTop: '0.65rem', backgroundColor: '#fff', border: '1px solid #E2E8F0', borderRadius: 8, padding: '0.65rem' }}>
            {searchResults.map((r, i) => (
              <Link key={i} href={r.url} style={{ display: 'flex', justifyContent: 'space-between', padding: '0.4rem 0.5rem', textDecoration: 'none', color: '#0F172A', borderBottom: '1px solid #F1F5F9', fontSize: '0.85rem' }}>
                <strong>{r.label}</strong>
                <span style={{ color: '#64748B', fontSize: '0.75rem' }}>{r.type}</span>
              </Link>
            ))}
          </div>
        )}
      </div>
    );
  }

  if (type === 'nav_menu') {
    const defaultLinks = [
      { label: 'Home', url: '/' },
      { label: 'Products', url: '/products/' },
      { label: 'Clientele', url: '/clientele/' },
      { label: 'Blogs', url: '/blogs/' },
      { label: 'Events', url: '/events/' },
      { label: 'Contact', url: '/contact/' },
    ];
    const links = items.length > 0 ? items : defaultLinks;
    return (
      <nav className={cssClass} style={{ display: 'flex', flexWrap: 'wrap', gap: '1.25rem', alignItems: 'center', ...inlineCss }}>
        {links.map((it: any, idx: number) => (
          <Link key={idx} href={isEditing ? '#' : it.url || '/'} style={{ color: inlineCss.color || '#0F172A', textDecoration: 'none', fontWeight: 600, fontSize: '0.92rem' }}>
            {it.label}
          </Link>
        ))}
      </nav>
    );
  }

  if (loading) {
    return <div style={{ padding: '1.25rem', textAlign: 'center', color: '#64748B', fontSize: '0.84rem' }}>Loading live {type.replace(/_/g, ' ')}...</div>;
  }

  if (['posts_grid', 'posts_list', 'related_posts', 'blog_carousel'].includes(type)) {
    const isList = type === 'posts_list';
    return (
      <div className={cssClass} style={inlineCss}>
        {content.heading && <h3 style={{ margin: '0 0 1rem 0', fontSize: '1.35rem', fontWeight: 800, color: '#0A1128' }}>{content.heading}</h3>}
        <div style={{ display: 'grid', gridTemplateColumns: isList ? '1fr' : 'repeat(auto-fit, minmax(250px, 1fr))', gap: '1.25rem' }}>
          {items.map((p, idx) => (
            <Link key={idx} href={isEditing ? '#' : `/blogs/${p.slug}/`} style={{ textDecoration: 'none', color: 'inherit', display: isList ? 'flex' : 'block', gap: '1rem', border: '1px solid #E2E8F0', borderRadius: 10, overflow: 'hidden', backgroundColor: '#fff' }}>
              <img src={p.image || '/assets/images/blog/blog-1.jpg'} alt={p.title} style={{ width: isList ? 140 : '100%', height: isList ? 105 : 165, objectFit: 'cover', flexShrink: 0 }} />
              <div style={{ padding: '0.95rem' }}>
                <span style={{ fontSize: '0.7rem', fontWeight: 700, color: '#01358b', textTransform: 'uppercase' }}>{p.category}</span>
                <h4 style={{ margin: '0.25rem 0 0.4rem 0', fontSize: '1rem', fontWeight: 800, color: '#0F172A' }}>{p.title}</h4>
                <p style={{ margin: 0, fontSize: '0.82rem', color: '#64748B', lineHeight: 1.5 }}>{p.excerpt?.slice(0, 110)}</p>
              </div>
            </Link>
          ))}
        </div>
      </div>
    );
  }

  if (type === 'blog_category_listing') {
    return (
      <div className={cssClass} style={inlineCss}>
        {content.heading && <h3 style={{ margin: '0 0 0.75rem 0', fontWeight: 800 }}>{content.heading}</h3>}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
          {items.map((c: any, idx: number) => (
            <Link key={idx} href={isEditing ? '#' : `/blogs/category/${c.slug}/`} style={{ padding: '0.45rem 0.9rem', borderRadius: 999, backgroundColor: '#EFF6FF', color: '#01358b', fontWeight: 700, fontSize: '0.82rem', textDecoration: 'none' }}>
              {c.name} ({c._count?.posts ?? 0})
            </Link>
          ))}
        </div>
      </div>
    );
  }

  if (type === 'product_comparison') {
    return (
      <div className={cssClass} style={{ overflowX: 'auto', ...inlineCss }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', backgroundColor: '#fff', fontSize: '0.84rem' }}>
          <thead>
            <tr style={{ backgroundColor: '#F8FAFC' }}>
              <th style={{ padding: '0.75rem', border: '1px solid #E2E8F0', textAlign: 'left' }}>Model</th>
              <th style={{ padding: '0.75rem', border: '1px solid #E2E8F0', textAlign: 'left' }}>Category</th>
              <th style={{ padding: '0.75rem', border: '1px solid #E2E8F0', textAlign: 'left' }}>Key Specs</th>
              <th style={{ padding: '0.75rem', border: '1px solid #E2E8F0', textAlign: 'left' }}>Action</th>
            </tr>
          </thead>
          <tbody>
            {items.map((p: any, idx: number) => (
              <tr key={idx}>
                <td style={{ padding: '0.75rem', border: '1px solid #E2E8F0', fontWeight: 700 }}>{p.name} <div style={{ fontSize: '0.72rem', color: '#64748B' }}>{p.modelCode}</div></td>
                <td style={{ padding: '0.75rem', border: '1px solid #E2E8F0' }}>{p.categoryName}</td>
                <td style={{ padding: '0.75rem', border: '1px solid #E2E8F0' }}>{(p.specs || []).map((s: any) => `${s.key}: ${s.value}`).join(' • ') || p.shortDesc}</td>
                <td style={{ padding: '0.75rem', border: '1px solid #E2E8F0' }}>
                  <Link href={isEditing ? '#' : `/products/${p.categorySlug}/${p.slug}/`} style={{ color: '#01358b', fontWeight: 700 }}>Inspect →</Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  if (['product_grid', 'product_carousel', 'related_products', 'product_category'].includes(type)) {
    return (
      <div className={cssClass} style={inlineCss}>
        {content.heading && <h3 style={{ margin: '0 0 1rem 0', fontSize: '1.35rem', fontWeight: 800, color: '#0A1128' }}>{content.heading}</h3>}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))', gap: '1.15rem' }}>
          {items.map((p, idx) => (
            <Link key={idx} href={isEditing ? '#' : `/products/${p.categorySlug}/${p.slug}/`} style={{ textDecoration: 'none', color: 'inherit', border: '1px solid #E2E8F0', borderRadius: 10, padding: '1rem', backgroundColor: '#fff', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
              <img src={p.image || '/assets/images/boom-barrier.png'} alt={p.name} style={{ width: '100%', height: 145, objectFit: 'contain' }} />
              <div style={{ fontSize: '0.7rem', fontWeight: 700, color: '#01358b' }}>{p.categoryName}</div>
              <h4 style={{ margin: 0, fontSize: '0.96rem', fontWeight: 800, color: '#0F172A' }}>{p.name}</h4>
              <p style={{ margin: 0, fontSize: '0.78rem', color: '#64748B' }}>{p.shortDesc?.slice(0, 95)}</p>
            </Link>
          ))}
        </div>
      </div>
    );
  }

  if (['event_listing', 'event_calendar', 'related_events'].includes(type)) {
    return (
      <div className={cssClass} style={inlineCss}>
        {content.heading && <h3 style={{ margin: '0 0 1rem 0', fontSize: '1.35rem', fontWeight: 800, color: '#0A1128' }}>{content.heading}</h3>}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '1rem' }}>
          {items.map((ev, idx) => (
            <Link key={idx} href={isEditing ? '#' : `/events/${ev.slug}/`} style={{ textDecoration: 'none', color: 'inherit', border: '1px solid #E2E8F0', borderRadius: 10, overflow: 'hidden', backgroundColor: '#fff' }}>
              <img src={ev.image || '/assets/images/logo.png'} alt={ev.shortName} style={{ width: '100%', height: 150, objectFit: 'cover' }} />
              <div style={{ padding: '0.95rem' }}>
                <span style={{ fontSize: '0.7rem', fontWeight: 800, color: '#D32628' }}>{ev.date}</span>
                <h4 style={{ margin: '0.25rem 0', fontSize: '1rem', fontWeight: 800, color: '#0F172A' }}>{ev.shortName}</h4>
                <div style={{ fontSize: '0.78rem', color: '#64748B' }}>{ev.venueName || ev.location}</div>
              </div>
            </Link>
          ))}
        </div>
      </div>
    );
  }

  if (type === 'logo_carousel') {
    return (
      <div className={cssClass} style={inlineCss}>
        {content.heading && <div style={{ textAlign: 'center', fontWeight: 700, fontSize: '0.9rem', color: '#64748B', marginBottom: '0.85rem' }}>{content.heading}</div>}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem', justifyContent: 'center', alignItems: 'center' }}>
          {items.map((c: any, idx: number) => (
            <div key={idx} style={{ padding: '0.65rem 1rem', border: '1px solid #E2E8F0', borderRadius: 8, backgroundColor: '#fff', display: 'flex', alignItems: 'center', gap: 8 }}>
              {c.logoSrc && <img src={c.logoSrc} alt={c.name} style={{ height: 28, width: 'auto', objectFit: 'contain' }} />}
              <span style={{ fontSize: '0.78rem', fontWeight: 600, color: '#334155' }}>{c.name}</span>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return null;
}
