'use client';

import React, { useState, useMemo } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { BlogPost, BLOG_CATEGORIES, BlogCategory, ALL_BLOG_POSTS } from '@/data/blogsData';

interface Props {
  initialPosts?: BlogPost[];
}

const POSTS_PER_PAGE = 9;

export default function BlogsView({ initialPosts = ALL_BLOG_POSTS }: Props) {
  const [selectedCategory, setSelectedCategory] = useState<BlogCategory>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [currentPage, setCurrentPage] = useState(1);

  // Category counts
  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = { All: initialPosts.length };
    initialPosts.forEach((post) => {
      counts[post.category] = (counts[post.category] || 0) + 1;
    });
    return counts;
  }, [initialPosts]);

  // Sorted and Filtered posts: always latest blog first, older at last
  const sortedAndFilteredPosts = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    const filtered = initialPosts.filter((post) => {
      // Category filter
      const matchesCategory = selectedCategory === 'All' || post.category === selectedCategory;
      if (!matchesCategory) return false;

      // Search query filter (title, excerpt, category, author, date)
      if (!query) return true;
      const haystack = `${post.title} ${post.excerpt} ${post.category} ${post.author} ${post.date}`.toLowerCase();
      return haystack.includes(query);
    });

    // Sort descending by date (latest first, older at last)
    return [...filtered].sort((a, b) => {
      const timeA = new Date(a.rawDate || a.date).getTime();
      const timeB = new Date(b.rawDate || b.date).getTime();
      if (!isNaN(timeA) && !isNaN(timeB) && timeA !== timeB) {
        return timeB - timeA;
      }
      return (b.id || 0) - (a.id || 0);
    });
  }, [initialPosts, selectedCategory, searchQuery]);

  // Pagination calculations (9 posts per page)
  const totalPosts = sortedAndFilteredPosts.length;
  const totalPages = Math.ceil(totalPosts / POSTS_PER_PAGE) || 1;
  const safeCurrentPage = Math.min(Math.max(1, currentPage), totalPages);
  const startIndex = (safeCurrentPage - 1) * POSTS_PER_PAGE;
  const paginatedPosts = useMemo(() => {
    return sortedAndFilteredPosts.slice(startIndex, startIndex + POSTS_PER_PAGE);
  }, [sortedAndFilteredPosts, startIndex]);

  const handleCategorySelect = (category: BlogCategory) => {
    setSelectedCategory(category);
    setCurrentPage(1);
  };

  const handleSearchChange = (query: string) => {
    setSearchQuery(query);
    setCurrentPage(1);
  };

  const handleResetFilters = () => {
    setSelectedCategory('All');
    setSearchQuery('');
    setCurrentPage(1);
  };

  const handlePageChange = (newPage: number) => {
    setCurrentPage(newPage);
    if (typeof window !== 'undefined') {
      const gridEl = document.getElementById('blog-posts-grid-container');
      if (gridEl) {
        const top = gridEl.getBoundingClientRect().top + window.scrollY - 150;
        window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
      }
    }
  };

  return (
    <div className="blogs-page" style={{ paddingTop: '140px', paddingBottom: '90px' }}>
      <div className="layout-container">
        {/* Breadcrumb */}
        <nav className="breadcrumb-nav" aria-label="Breadcrumb" style={{ marginBottom: '1.5rem' }}>
          <Link href="/">Home</Link>
          <span className="breadcrumb-separator">/</span>
          <span className="breadcrumb-current">Resources &amp; Technical Blogs</span>
        </nav>

        {/* Hero Banner */}
        <section
          style={{
            background: 'linear-gradient(135deg, #062179 0%, #2d50a1 60%, #385aa4 100%)',
            color: '#FFFFFF',
            borderRadius: 'var(--radius-lg)',
            padding: 'clamp(2.5rem, 5vw, 3.75rem) clamp(1.5rem, 4vw, 3rem)',
            marginBottom: '3rem',
            position: 'relative',
            overflow: 'hidden',
            boxShadow: '0 20px 45px rgba(10, 17, 40, 0.2)',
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

          <div style={{ maxWidth: '820px', position: 'relative', zIndex: 1 }}>
            <span
              style={{
                display: 'inline-block',
                background: 'rgba(86, 172, 221, 0.18)',
                border: '1px solid rgba(86, 172, 221, 0.4)',
                borderRadius: '9999px',
                padding: '0.4rem 1rem',
                fontSize: '0.8rem',
                fontWeight: 700,
                color: '#56ACDD',
                textTransform: 'uppercase',
                letterSpacing: '0.06em',
                marginBottom: '1rem',
              }}
            >
              Engineering Knowledge &amp; Research
            </span>
            <h1
              className="force-white-heading"
              style={{
                fontFamily: "'IBM Plex Sans', sans-serif",
                fontSize: 'var(--site-h1-size)',
                fontWeight: 800,
                lineHeight: 1.2,
                marginBottom: '1.25rem',
                color: '#FFFFFF',
                WebkitTextFillColor: '#FFFFFF',
              }}
            >
              Knowledge Center, Technical Articles &amp; Research
            </h1>
            <p
              style={{
                fontSize: 'clamp(1rem, 1.25vw, 1.15rem)',
                color: '#FFFFFF',
                lineHeight: 1.65,
                margin: 0,
              }}
            >
              Comprehensive articles, case studies, technology guides, and architectural overviews across India&apos;s leading access automation, smart parking solutions, hostile vehicle mitigation bollards, and entrance security hardware.
            </p>
          </div>
        </section>

        {/* =========================================================================
            SEARCH & CATEGORY DROPDOWN FILTER ONLY (Center Aligned)
           ========================================================================= */}
        <div
          style={{
            maxWidth: '920px',
            margin: '0 auto 2.5rem auto',
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'center',
            alignItems: 'center',
            gap: '1rem',
          }}
        >
          {/* 1. Real-time In-Blog Search */}
          <div
            style={{
              flex: '1 1 360px',
              maxWidth: '520px',
              position: 'relative',
              display: 'flex',
              alignItems: 'center',
              background: '#FFFFFF',
              borderRadius: '9999px',
              border: '2px solid #E2E8F0',
              boxShadow: '0 4px 14px rgba(1, 53, 139, 0.06)',
              padding: '0.35rem 0.6rem 0.35rem 1.25rem',
              transition: 'border-color 0.2s, box-shadow 0.2s',
            }}
          >
            {/* Search Icon */}
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="var(--color-logo-blue, #01358b)"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
              style={{ flexShrink: 0, marginRight: '0.75rem' }}
              aria-hidden="true"
            >
              <circle cx="11" cy="11" r="8" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>

            {/* Input */}
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => handleSearchChange(e.target.value)}
              placeholder="Search blogs by topic, product, keyword..."
              aria-label="Search blogs"
              style={{
                flex: 1,
                border: 'none',
                outline: 'none',
                background: 'transparent',
                fontFamily: "'IBM Plex Sans', sans-serif",
                fontSize: '0.92rem',
                color: '#1E293B',
                padding: '0.55rem 0',
              }}
            />

            {/* Clear Button */}
            {searchQuery && (
              <button
                type="button"
                onClick={() => handleSearchChange('')}
                aria-label="Clear blog search"
                style={{
                  background: 'none',
                  border: 'none',
                  color: '#94A3B8',
                  fontSize: '1.25rem',
                  lineHeight: 1,
                  padding: '0.4rem 0.6rem',
                  cursor: 'pointer',
                  borderRadius: '50%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
                title="Clear Search"
              >
                &times;
              </button>
            )}

            {/* Live Count Pill */}
            <span
              style={{
                background: 'rgba(1, 53, 139, 0.08)',
                color: 'var(--color-logo-blue, #01358b)',
                fontSize: '0.76rem',
                fontWeight: 700,
                padding: '0.3rem 0.7rem',
                borderRadius: '9999px',
                whiteSpace: 'nowrap',
                marginLeft: '0.25rem',
              }}
            >
              {totalPosts} {totalPosts === 1 ? 'Post' : 'Posts'}
            </span>
          </div>

          {/* 2. Category Dropdown Filter Only (Center Aligned) */}
          <div
            style={{
              flex: '0 1 300px',
              position: 'relative',
              display: 'inline-flex',
              alignItems: 'center',
            }}
          >
            <label
              htmlFor="blogCategorySelect"
              style={{
                position: 'absolute',
                left: '16px',
                pointerEvents: 'none',
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                color: 'var(--color-logo-blue, #01358b)',
                fontWeight: 700,
                fontSize: '0.85rem',
                zIndex: 2,
              }}
            >
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                <polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3" />
              </svg>
              <span>Category:</span>
            </label>

            <select
              id="blogCategorySelect"
              value={selectedCategory}
              onChange={(e) => handleCategorySelect(e.target.value as BlogCategory)}
              aria-label="Filter blogs by category"
              style={{
                width: '100%',
                padding: '0.75rem 2.5rem 0.75rem 7.4rem',
                fontFamily: "'IBM Plex Sans', sans-serif",
                fontSize: '0.88rem',
                fontWeight: 700,
                color: '#1E293B',
                background: '#FFFFFF',
                border: '2px solid #E2E8F0',
                borderRadius: '9999px',
                boxShadow: '0 4px 14px rgba(1, 53, 139, 0.06)',
                cursor: 'pointer',
                outline: 'none',
                appearance: 'none',
                WebkitAppearance: 'none',
                MozAppearance: 'none',
                transition: 'border-color 0.2s, box-shadow 0.2s',
              }}
            >
              {BLOG_CATEGORIES.map((category) => {
                const count = categoryCounts[category] || 0;
                return (
                  <option key={category} value={category}>
                    {category === 'All' ? 'All Categories' : category} ({count})
                  </option>
                );
              })}
            </select>

            {/* Custom Dropdown Chevron */}
            <div
              style={{
                position: 'absolute',
                right: '16px',
                pointerEvents: 'none',
                color: 'var(--color-logo-blue, #01358b)',
                display: 'flex',
                alignItems: 'center',
              }}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="6 9 12 15 18 9" />
              </svg>
            </div>
          </div>
        </div>

        {/* Active Filter State Notice */}
        {(selectedCategory !== 'All' || searchQuery) && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '1rem',
              background: '#F8FAFC',
              border: '1px solid #E2E8F0',
              borderRadius: '8px',
              padding: '0.75rem 1.25rem',
              marginBottom: '2rem',
            }}
          >
            <div style={{ fontSize: '0.875rem', color: '#475569' }}>
              Filtering by:{' '}
              {selectedCategory !== 'All' && (
                <strong style={{ color: 'var(--color-logo-blue)' }}>
                  Category: &ldquo;{selectedCategory}&rdquo;{' '}
                </strong>
              )}
              {searchQuery && (
                <strong style={{ color: 'var(--color-logo-blue)' }}>
                  Keyword: &ldquo;{searchQuery}&rdquo;{' '}
                </strong>
              )}
              ({totalPosts} matching {totalPosts === 1 ? 'result' : 'results'})
            </div>

            <button
              type="button"
              onClick={handleResetFilters}
              style={{
                background: 'none',
                border: 'none',
                color: 'var(--color-logo-red, #D32628)',
                fontWeight: 700,
                fontSize: '0.8125rem',
                cursor: 'pointer',
                textDecoration: 'underline',
              }}
            >
              Reset All Filters
            </button>
          </div>
        )}

        {/* =========================================================================
            BLOGS GRID & PAGINATION (9 Posts Per Page, Latest First)
           ========================================================================= */}
        {totalPosts > 0 ? (
          <div id="blog-posts-grid-container">
            <div
              className="blogs-grid-3col"
              style={{
                marginBottom: totalPages > 1 ? '2.5rem' : '4.5rem',
              }}
            >
              {paginatedPosts.map((post) => (
                <article
                  key={post.id}
                  className="blog-article-card"
                  style={{
                    background: 'var(--theme-bg-surface, #FFFFFF)',
                    border: '1px solid var(--theme-border, #E2E8F0)',
                    borderRadius: 'var(--radius-md, 12px)',
                    overflow: 'hidden',
                    boxShadow: '0 4px 14px rgba(0, 0, 0, 0.05)',
                    display: 'flex',
                    flexDirection: 'column',
                    transition: 'transform 0.22s ease, box-shadow 0.22s ease, border-color 0.22s ease',
                  }}
                >
                  {/* Thumbnail Image */}
                  <div style={{ position: 'relative', width: '100%', height: '220px', background: '#0A1128', overflow: 'hidden' }}>
                    <Link href={`/blogs/${post.slug}`} style={{ display: 'block', width: '100%', height: '100%', position: 'relative' }}>
                      <Image
                        src={post.image}
                        alt={post.title}
                        fill
                        sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                        style={{ objectFit: 'cover' }}
                        loading="lazy"
                      />
                    </Link>
                    {/* Category Pill on Image */}
                    <button
                      type="button"
                      onClick={() => handleCategorySelect(post.category as BlogCategory)}
                      style={{
                        position: 'absolute',
                        top: '14px',
                        left: '14px',
                        background: 'rgba(1, 53, 139, 0.92)',
                        backdropFilter: 'blur(4px)',
                        color: '#FFFFFF',
                        fontSize: '0.72rem',
                        fontWeight: 700,
                        padding: '0.28rem 0.75rem',
                        borderRadius: '9999px',
                        textTransform: 'uppercase',
                        letterSpacing: '0.04em',
                        border: '1px solid rgba(255, 255, 255, 0.2)',
                        cursor: 'pointer',
                        zIndex: 2,
                      }}
                      title={`Filter by ${post.category}`}
                    >
                      {post.category}
                    </button>
                  </div>

                  {/* Card Body */}
                  <div
                    style={{
                      padding: '1.5rem',
                      display: 'flex',
                      flexDirection: 'column',
                      flexGrow: 1,
                      justifyContent: 'space-between',
                    }}
                  >
                    <div>
                      {/* Meta info */}
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '0.75rem',
                          fontSize: '0.8rem',
                          color: '#64748B',
                          marginBottom: '0.75rem',
                        }}
                      >
                        <span>{post.date}</span>
                        <span>&bull;</span>
                        <span>{post.readTime}</span>
                      </div>

                      {/* Title */}
                      <h2
                        style={{
                          fontFamily: "'IBM Plex Sans', sans-serif",
                          fontSize: 'var(--site-h3-size)',
                          fontWeight: 800,
                          lineHeight: 1.35,
                          marginBottom: '0.75rem',
                        }}
                      >
                        <Link
                          href={`/blogs/${post.slug}`}
                          style={{
                            color: 'var(--color-logo-blue, #01358b)',
                            textDecoration: 'none',
                          }}
                        >
                          {post.title}
                        </Link>
                      </h2>

                      {/* Excerpt */}
                      <p
                        style={{
                          fontSize: '0.875rem',
                          color: '#000000',
                          letterSpacing: 'var(--cds-body-02-letter-spacing, 0)',
                          lineHeight: 'var(--cds-body-02-line-height, 1.5)',
                          marginBottom: '1.25rem',
                          display: '-webkit-box',
                          WebkitLineClamp: 3,
                          WebkitBoxOrient: 'vertical',
                          overflow: 'hidden',
                        }}
                      >
                        {post.excerpt}
                      </p>
                    </div>

                    {/* Card Footer */}
                    <div
                      style={{
                        paddingTop: '1rem',
                        borderTop: '1px solid #F1F5F9',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        fontSize: '0.8rem',
                      }}
                    >
                      <span style={{ color: '#64748B', fontWeight: 600 }}>
                        {post.author}
                      </span>

                      <Link
                        href={`/blogs/${post.slug}`}
                        style={{
                          color: 'var(--color-logo-blue, #01358b)',
                          fontWeight: 700,
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '4px',
                          textDecoration: 'none',
                        }}
                      >
                        <span>Read More</span>
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                          <polyline points="9 18 15 12 9 6" />
                        </svg>
                      </Link>
                    </div>
                  </div>
                </article>
              ))}
            </div>

            {/* Pagination Controls */}
            {totalPages > 1 && (
              <nav
                aria-label="Blog articles pagination"
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: '1rem',
                  marginTop: '1rem',
                  marginBottom: '4.5rem',
                }}
              >
                <div style={{ fontSize: '0.875rem', color: '#64748B', fontWeight: 600 }}>
                  Showing <strong style={{ color: '#01358B' }}>{startIndex + 1}–{Math.min(startIndex + POSTS_PER_PAGE, totalPosts)}</strong> of{' '}
                  <strong style={{ color: '#01358B' }}>{totalPosts}</strong> articles (Page {safeCurrentPage} of {totalPages})
                </div>

                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '0.5rem',
                    flexWrap: 'wrap',
                  }}
                >
                  {/* Previous Page Button */}
                  <button
                    type="button"
                    onClick={() => handlePageChange(safeCurrentPage - 1)}
                    disabled={safeCurrentPage === 1}
                    aria-label="Previous Page"
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                      padding: '0.6rem 1.1rem',
                      borderRadius: '8px',
                      border: '1px solid #CBD5E1',
                      background: safeCurrentPage === 1 ? '#F1F5F9' : '#FFFFFF',
                      color: safeCurrentPage === 1 ? '#94A3B8' : '#01358B',
                      fontSize: '0.875rem',
                      fontWeight: 700,
                      cursor: safeCurrentPage === 1 ? 'not-allowed' : 'pointer',
                      transition: 'all 0.2s ease',
                      boxShadow: safeCurrentPage === 1 ? 'none' : '0 2px 6px rgba(0,0,0,0.04)',
                    }}
                  >
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                      <polyline points="15 18 9 12 15 6" />
                    </svg>
                    <span>Previous</span>
                  </button>

                  {/* Page Numbers */}
                  {Array.from({ length: totalPages }, (_, i) => i + 1).map((pageNum) => {
                    const isActive = pageNum === safeCurrentPage;
                    return (
                      <button
                        key={pageNum}
                        type="button"
                        onClick={() => handlePageChange(pageNum)}
                        aria-label={`Go to page ${pageNum}`}
                        aria-current={isActive ? 'page' : undefined}
                        style={{
                          minWidth: '42px',
                          height: '42px',
                          padding: '0 0.75rem',
                          borderRadius: '8px',
                          border: isActive ? '1px solid #062179' : '1px solid #CBD5E1',
                          background: isActive ? 'linear-gradient(135deg, #062179 0%, #2d50a1 100%)' : '#FFFFFF',
                          color: isActive ? '#FFFFFF' : '#1E293B',
                          fontSize: '0.9rem',
                          fontWeight: 700,
                          cursor: 'pointer',
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          transition: 'all 0.2s ease',
                          boxShadow: isActive ? '0 4px 12px rgba(6, 33, 121, 0.25)' : '0 2px 6px rgba(0,0,0,0.04)',
                        }}
                      >
                        {pageNum}
                      </button>
                    );
                  })}

                  {/* Next Page Button */}
                  <button
                    type="button"
                    onClick={() => handlePageChange(safeCurrentPage + 1)}
                    disabled={safeCurrentPage === totalPages}
                    aria-label="Next Page"
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '6px',
                      padding: '0.6rem 1.1rem',
                      borderRadius: '8px',
                      border: '1px solid #CBD5E1',
                      background: safeCurrentPage === totalPages ? '#F1F5F9' : '#FFFFFF',
                      color: safeCurrentPage === totalPages ? '#94A3B8' : '#01358B',
                      fontSize: '0.875rem',
                      fontWeight: 700,
                      cursor: safeCurrentPage === totalPages ? 'not-allowed' : 'pointer',
                      transition: 'all 0.2s ease',
                      boxShadow: safeCurrentPage === totalPages ? 'none' : '0 2px 6px rgba(0,0,0,0.04)',
                    }}
                  >
                    <span>Next</span>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                      <polyline points="9 18 15 12 9 6" />
                    </svg>
                  </button>
                </div>
              </nav>
            )}
          </div>
        ) : (
          /* Empty Search / Filter State */
          <div
            style={{
              textAlign: 'center',
              padding: '4rem 2rem',
              background: '#F8FAFC',
              border: '2px dashed #CBD5E1',
              borderRadius: 'var(--radius-lg, 16px)',
              marginBottom: '4.5rem',
            }}
          >
            <div
              style={{
                width: '64px',
                height: '64px',
                margin: '0 auto 1.25rem auto',
                borderRadius: '50%',
                background: 'rgba(1, 53, 139, 0.08)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'var(--color-logo-blue)',
              }}
            >
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="11" cy="11" r="8" />
                <line x1="21" y1="21" x2="16.65" y2="16.65" />
              </svg>
            </div>
            <h3
              style={{
                fontFamily: "'IBM Plex Sans', sans-serif",
                fontSize: '1.35rem',
                fontWeight: 700,
                color: '#1E293B',
                marginBottom: '0.5rem',
              }}
            >
              No blog articles match your search
            </h3>
            <p style={{ color: '#000000', fontSize: '0.95rem', maxWidth: '480px', margin: '0 auto 1.5rem auto' }}>
              We couldn&apos;t find any posts matching &ldquo;{searchQuery}&rdquo; in category &ldquo;{selectedCategory}&rdquo;.
              Try checking for spelling or searching for another keyword.
            </p>
            <button
              type="button"
              className="btn btn-outline"
              onClick={handleResetFilters}
              style={{ padding: '0.65rem 1.5rem' }}
            >
              Clear Filters &amp; View All Articles
            </button>
          </div>
        )}

        {/* Technical Consultation CTA Banner */}
        <section
          style={{
            background: 'linear-gradient(135deg, #01358B 0%, #1A2F6C 60%, #0A1128 100%)',
            color: '#FFFFFF',
            borderRadius: 'var(--radius-lg)',
            padding: '3rem 2.5rem',
            display: 'flex',
            flexDirection: 'column',
            gap: '1.5rem',
          }}
        >
          <div style={{ maxWidth: '820px' }}>
            <span
              style={{
                fontSize: '0.8rem',
                fontWeight: 700,
                color: '#56ACDD',
                textTransform: 'uppercase',
                letterSpacing: '0.08em',
                display: 'block',
                marginBottom: '0.5rem',
              }}
            >
              Have a Specific Engineering Question?
            </span>
            <h2
              className="force-white-heading"
              style={{
                fontFamily: "'IBM Plex Sans', sans-serif",
                fontSize: 'var(--site-h2-size)',
                fontWeight: 800,
                lineHeight: 1.25,
                marginBottom: '0.75rem',
                color: '#FFFFFF',
                WebkitTextFillColor: '#FFFFFF',
              }}
            >
              Consult with Neptune&apos;s Perimeter Security &amp; Smart Parking Specialists
            </h2>
            <p style={{ fontSize: '0.95rem', color: '#CBD5E1', letterSpacing: 'var(--cds-body-02-letter-spacing, 0)', lineHeight: 'var(--cds-body-02-line-height, 1.5)', margin: 0 }}>
              Our senior automation architects review facility plans, vehicle turn radiuses, duty cycle calculations, and custom FASTag/ANPR software integrations for airports, metro transit, defense, and commercial projects across India.
            </p>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem', alignItems: 'center' }}>
            <Link
              href="/contact"
              className="btn btn-outline"
              style={{
                background: 'rgba(255, 255, 255, 0.1)',
                borderColor: 'rgba(255, 255, 255, 0.4)',
                color: '#FFFFFF',
                padding: '0.85rem 1.75rem',
                fontSize: '0.9375rem',
                fontWeight: 700,
                textDecoration: 'none',
              }}
            >
              <span>Speak with an Engineer</span>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <line x1="5" y1="12" x2="19" y2="12" />
                <polyline points="12 5 19 12 12 19" />
              </svg>
            </Link>
            <a
              href="tel:+918010807000"
              className="btn btn-outline"
              style={{
                borderColor: 'rgba(255, 255, 255, 0.3)',
                color: '#FFFFFF',
                padding: '0.85rem 1.5rem',
                fontSize: '0.9375rem',
                textDecoration: 'none',
              }}
            >
              <span>+91 8010 807 000</span>
            </a>
          </div>
        </section>
      </div>
    </div>
  );
}
