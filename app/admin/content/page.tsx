'use client';

import React, { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { adminFetch } from '@/lib/adminApi';

interface ContentRow {
  id: string;
  title: string;
  contentType: string;
  typeLabel: string;
  slug: string;
  url: string;
  featuredImage: string | null;
  category: string;
  author: string;
  status: string;
  publishedAt: string | null;
  updatedAt: string;
  seoScore: number | null;
  seoStatus: string;
  lastEditor: string;
  editHref: string;
  builderHref: string | null;
  isVirtual?: boolean;
}

const ALL_COLUMNS = [
  { key: 'title', label: 'Title' },
  { key: 'contentType', label: 'Content Type' },
  { key: 'url', label: 'Permalink' },
  { key: 'featuredImage', label: 'Image' },
  { key: 'category', label: 'Category' },
  { key: 'author', label: 'Author' },
  { key: 'status', label: 'Status' },
  { key: 'publishedAt', label: 'Published' },
  { key: 'updatedAt', label: 'Modified' },
  { key: 'seoScore', label: 'SEO Score' },
  { key: 'lastEditor', label: 'Last Editor' },
] as const;

export default function AdminUniversalContentPage() {
  const [items, setItems] = useState<ContentRow[]>([]);
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [total, setTotal] = useState(0);
  const [pageNum, setPageNum] = useState(1);
  const [limit, setLimit] = useState(50);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);

  // Filters & Sort
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [seoFilter, setSeoFilter] = useState('all');
  const [sortBy, setSortBy] = useState('updatedAt');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');

  // Column visibility
  const [visibleCols, setVisibleCols] = useState<string[]>(ALL_COLUMNS.map((c) => c.key));
  const [showColMenu, setShowColMenu] = useState(false);

  // Selection & Quick Edit
  const [selectedKeys, setSelectedKeys] = useState<string[]>([]);
  const [quickEditRow, setQuickEditRow] = useState<ContentRow | null>(null);
  const [qeTitle, setQeTitle] = useState('');
  const [qeSlug, setQeSlug] = useState('');
  const [qeStatus, setQeStatus] = useState('published');
  const [qeSchedule, setQeSchedule] = useState('');
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const fetchContent = useCallback(async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams({
        page: String(pageNum),
        limit: String(limit),
        type: typeFilter,
        status: statusFilter,
        seoRange: seoFilter,
        sortBy,
        sortDir,
      });
      if (search.trim()) params.set('search', search.trim());

      const res = await adminFetch(`/api/content/?${params.toString()}`);
      if (res.ok) {
        const d = await res.json();
        setItems(d.items || []);
        setCounts(d.countsByStatus || {});
        setTotal(d.total || 0);
        setTotalPages(d.totalPages || 1);
      }
    } finally {
      setLoading(false);
    }
  }, [pageNum, limit, typeFilter, statusFilter, seoFilter, sortBy, sortDir, search]);

  useEffect(() => {
    fetchContent();
  }, [fetchContent]);

  const rowKey = (r: ContentRow) => `${r.contentType}::${r.id}`;

  const toggleSort = (field: string) => {
    if (sortBy === field) setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    else {
      setSortBy(field);
      setSortDir('asc');
    }
  };

  const handleDuplicate = async (r: ContentRow) => {
    const res = await adminFetch('/api/content/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'duplicate', id: r.id, contentType: r.contentType }),
    });
    const d = await res.json();
    if (res.ok) {
      setFeedback({ type: 'success', text: `Created draft duplicate "${d.title}".` });
      fetchContent();
    } else {
      setFeedback({ type: 'error', text: d.error || 'Duplicate failed.' });
    }
  };

  const openQuickEdit = (r: ContentRow) => {
    setQuickEditRow(r);
    setQeTitle(r.title);
    setQeSlug(r.slug);
    setQeStatus(r.status);
    setQeSchedule('');
  };

  const handleSaveQuickEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickEditRow) return;
    const res = await adminFetch('/api/content/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'quick_edit',
        quickEditData: {
          id: quickEditRow.id,
          contentType: quickEditRow.contentType,
          title: qeTitle,
          slug: qeSlug,
          status: qeStatus,
          scheduledAt: qeStatus === 'scheduled' ? qeSchedule : null,
        },
      }),
    });
    if (res.ok) {
      setQuickEditRow(null);
      setFeedback({ type: 'success', text: `Updated "${qeTitle}".` });
      fetchContent();
    }
  };

  const runRowAction = async (r: ContentRow, action: string) => {
    if (action === 'permanent_delete') {
      if (
        !confirm(
          `PERMANENTLY DELETE "${r.title}"?\n\nConsequences: This removes the database record, its revision snapshots, and its live public URL (${r.url}). This action cannot be undone.`
        )
      ) {
        return;
      }
    } else if (action === 'trash') {
      if (!confirm(`Move "${r.title}" to Trash? You can restore it later from the Trash tab.`)) return;
    }

    const res = await adminFetch('/api/content/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action, items: [{ id: r.id, contentType: r.contentType }] }),
    });
    if (res.ok) {
      setFeedback({ type: 'success', text: `Applied "${action}" to "${r.title}".` });
      fetchContent();
    }
  };

  const runBulkAction = async (action: string) => {
    const selected = items.filter((r) => selectedKeys.includes(rowKey(r)) && !r.isVirtual);
    if (selected.length === 0) return;

    if (action === 'permanent_delete') {
      if (!confirm(`PERMANENTLY DELETE ${selected.length} items? All revisions and URLs will be erased irreversibly.`)) return;
    } else if (action === 'trash') {
      if (!confirm(`Move ${selected.length} selected items to Trash?`)) return;
    }

    const res = await adminFetch('/api/content/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action,
        items: selected.map((r) => ({ id: r.id, contentType: r.contentType })),
      }),
    });
    const d = await res.json();
    if (res.ok) {
      setSelectedKeys([]);
      setFeedback({ type: 'success', text: `Updated ${d.affected} item(s).` });
      fetchContent();
    }
  };

  const colEnabled = (k: string) => visibleCols.includes(k);

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.15rem', flexWrap: 'wrap', gap: '0.75rem' }}>
        <div>
          <h2 style={{ fontSize: '1.3rem', fontWeight: 800, color: '#0F172A', margin: 0 }}>
            Website Content Inventory (All Types)
          </h2>
          <p style={{ fontSize: '0.82rem', color: '#64748B', margin: '2px 0 0 0' }}>
            Centralized CMS table unifying Pages, Blogs, Products, Categories, Tags, Events, Authors, Visual Templates &amp; Archives
          </p>
        </div>

        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          <Link href="/admin/pages" className="admin-btn admin-btn-secondary admin-btn-sm">+ New Page</Link>
          <Link href="/admin/posts" className="admin-btn admin-btn-secondary admin-btn-sm">+ New Blog</Link>
          <Link href="/admin/products" className="admin-btn admin-btn-secondary admin-btn-sm">+ New Product</Link>
          <Link href="/admin/events" className="admin-btn admin-btn-primary admin-btn-sm">+ New Event</Link>
        </div>
      </div>

      {/* Status Filter Pills */}
      <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap', marginBottom: '0.9rem' }}>
        {[
          { key: 'all', label: `All (${counts.all ?? 0})` },
          { key: 'published', label: `Published (${counts.published ?? 0})` },
          { key: 'draft', label: `Drafts (${counts.draft ?? 0})` },
          { key: 'scheduled', label: `Scheduled (${counts.scheduled ?? 0})` },
          { key: 'pending_review', label: `Pending Review (${counts.pending_review ?? 0})` },
          { key: 'trash', label: `Trash (${counts.trash ?? 0})` },
        ].map((st) => (
          <button
            key={st.key}
            type="button"
            onClick={() => { setStatusFilter(st.key); setPageNum(1); }}
            style={{
              padding: '0.4rem 0.85rem',
              borderRadius: 999,
              border: `1px solid ${statusFilter === st.key ? '#01358b' : '#CBD5E1'}`,
              backgroundColor: statusFilter === st.key ? '#01358b' : '#fff',
              color: statusFilter === st.key ? '#fff' : '#334155',
              fontWeight: 700,
              fontSize: '0.78rem',
              cursor: 'pointer',
            }}
          >
            {st.label}
          </button>
        ))}
      </div>

      {feedback && (
        <div
          style={{
            padding: '0.7rem 1rem',
            borderRadius: 8,
            marginBottom: '1rem',
            fontSize: '0.84rem',
            fontWeight: 600,
            backgroundColor: feedback.type === 'success' ? '#DCFCE7' : '#FEE2E2',
            color: feedback.type === 'success' ? '#166534' : '#991B1B',
          }}
        >
          {feedback.text}
        </div>
      )}

      {/* Toolbar */}
      <div className="admin-card" style={{ padding: '0.85rem 1rem', marginBottom: '1rem', display: 'flex', flexWrap: 'wrap', gap: '0.65rem', alignItems: 'center' }}>
        <input
          type="text"
          placeholder="Search title, slug, URL, category, author..."
          value={search}
          onChange={(e) => { setSearch(e.target.value); setPageNum(1); }}
          className="admin-input"
          style={{ maxWidth: '280px' }}
        />

        <select value={typeFilter} onChange={(e) => { setTypeFilter(e.target.value); setPageNum(1); }} className="admin-select" style={{ width: 'auto' }}>
          <option value="all">All Content Types</option>
          <option value="static_page">Static / Core Pages</option>
          <option value="dynamic_page">Dynamic Pages</option>
          <option value="landing_page">Landing Pages</option>
          <option value="product">Products</option>
          <option value="product_category">Product Categories</option>
          <option value="post">Blog Posts</option>
          <option value="blog_category">Blog Categories</option>
          <option value="tag">Tags</option>
          <option value="event">Events</option>
          <option value="author">Authors</option>
          <option value="header_footer">Header &amp; Footer</option>
          <option value="reusable_section">Reusable Sections</option>
          <option value="template">Dynamic Templates</option>
          <option value="archive">Archives</option>
        </select>

        <select value={seoFilter} onChange={(e) => { setSeoFilter(e.target.value); setPageNum(1); }} className="admin-select" style={{ width: 'auto' }}>
          <option value="all">All SEO Scores</option>
          <option value="not_analyzed">Not Analyzed</option>
          <option value="critical">Critical (&lt; 50)</option>
          <option value="needs_work">Needs Work (50–79)</option>
          <option value="excellent">Excellent (80+)</option>
        </select>

        <div style={{ marginLeft: 'auto', position: 'relative' }}>
          <button type="button" onClick={() => setShowColMenu((v) => !v)} className="admin-btn admin-btn-secondary admin-btn-sm">
            Columns ({visibleCols.length}/{ALL_COLUMNS.length})
          </button>
          {showColMenu && (
            <div style={{ position: 'absolute', right: 0, top: '110%', zIndex: 40, backgroundColor: '#fff', border: '1px solid #CBD5E1', borderRadius: 8, padding: '0.65rem', width: 200, boxShadow: '0 8px 20px rgba(0,0,0,0.12)' }}>
              {ALL_COLUMNS.map((c) => (
                <label key={c.key} style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.78rem', padding: '0.2rem 0', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={visibleCols.includes(c.key)}
                    onChange={(e) =>
                      setVisibleCols((prev) =>
                        e.target.checked ? [...prev, c.key] : prev.filter((x) => x !== c.key)
                      )
                    }
                  />
                  {c.label}
                </label>
              ))}
            </div>
          )}
        </div>
      </div>

      {selectedKeys.length > 0 && (
        <div style={{ backgroundColor: '#EFF6FF', border: '1px solid #BFDBFE', padding: '0.65rem 1rem', borderRadius: 8, marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
          <strong style={{ fontSize: '0.84rem', color: '#1E40AF' }}>{selectedKeys.length} selected</strong>
          <button onClick={() => runBulkAction('publish')} className="admin-btn admin-btn-secondary admin-btn-sm">Publish</button>
          <button onClick={() => runBulkAction('draft')} className="admin-btn admin-btn-secondary admin-btn-sm">Set Draft</button>
          {statusFilter === 'trash' ? (
            <>
              <button onClick={() => runBulkAction('restore')} className="admin-btn admin-btn-primary admin-btn-sm">Restore</button>
              <button onClick={() => runBulkAction('permanent_delete')} className="admin-btn admin-btn-danger admin-btn-sm">Delete Permanently</button>
            </>
          ) : (
            <button onClick={() => runBulkAction('trash')} className="admin-btn admin-btn-danger admin-btn-sm">Move to Trash</button>
          )}
          <button onClick={() => setSelectedKeys([])} className="admin-btn admin-btn-secondary admin-btn-sm" style={{ marginLeft: 'auto' }}>Clear</button>
        </div>
      )}

      {/* Structured Content Table */}
      <div className="admin-table-container" style={{ overflowX: 'auto' }}>
        <table className="admin-table" style={{ fontSize: '0.8rem' }}>
          <thead>
            <tr>
              <th style={{ width: 32 }}>
                <input
                  type="checkbox"
                  checked={items.length > 0 && items.every((r) => r.isVirtual || selectedKeys.includes(rowKey(r)))}
                  onChange={(e) =>
                    setSelectedKeys(e.target.checked ? items.filter((r) => !r.isVirtual).map(rowKey) : [])
                  }
                />
              </th>
              {colEnabled('title') && <th style={{ cursor: 'pointer' }} onClick={() => toggleSort('title')}>Title {sortBy === 'title' ? (sortDir === 'asc' ? '▲' : '▼') : ''}</th>}
              {colEnabled('contentType') && <th style={{ cursor: 'pointer' }} onClick={() => toggleSort('contentType')}>Type</th>}
              {colEnabled('url') && <th>URL / Permalink</th>}
              {colEnabled('featuredImage') && <th>Image</th>}
              {colEnabled('category') && <th>Category</th>}
              {colEnabled('author') && <th style={{ cursor: 'pointer' }} onClick={() => toggleSort('author')}>Author</th>}
              {colEnabled('status') && <th style={{ cursor: 'pointer' }} onClick={() => toggleSort('status')}>Status</th>}
              {colEnabled('publishedAt') && <th style={{ cursor: 'pointer' }} onClick={() => toggleSort('publishedAt')}>Published</th>}
              {colEnabled('updatedAt') && <th style={{ cursor: 'pointer' }} onClick={() => toggleSort('updatedAt')}>Modified</th>}
              {colEnabled('seoScore') && <th style={{ cursor: 'pointer' }} onClick={() => toggleSort('seoScore')}>SEO</th>}
              {colEnabled('lastEditor') && <th>Last Editor</th>}
              <th style={{ textAlign: 'right' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={13} style={{ textAlign: 'center', padding: '2rem', color: '#64748B' }}>Loading website content...</td></tr>
            ) : items.length === 0 ? (
              <tr><td colSpan={13} style={{ textAlign: 'center', padding: '2rem', color: '#94A3B8' }}>No matching records.</td></tr>
            ) : (
              items.map((r) => {
                const key = rowKey(r);
                const editableLifecycle = ['dynamic_page', 'landing_page', 'static_page', 'post', 'product', 'event'].includes(r.contentType) && !r.isVirtual;
                return (
                  <tr key={key}>
                    <td>
                      <input
                        type="checkbox"
                        disabled={Boolean(r.isVirtual)}
                        checked={selectedKeys.includes(key)}
                        onChange={(e) =>
                          setSelectedKeys((p) => (e.target.checked ? [...p, key] : p.filter((x) => x !== key)))
                        }
                      />
                    </td>
                    {colEnabled('title') && (
                      <td>
                        <div style={{ fontWeight: 700, color: '#0F172A' }}>{r.title}</div>
                      </td>
                    )}
                    {colEnabled('contentType') && (
                      <td>
                        <span style={{ fontSize: '0.72rem', fontWeight: 700, backgroundColor: '#F1F5F9', color: '#334155', padding: '2px 6px', borderRadius: 4 }}>
                          {r.typeLabel}
                        </span>
                      </td>
                    )}
                    {colEnabled('url') && (
                      <td>
                        <code style={{ fontSize: '0.73rem', color: '#01358b' }}>{r.url}</code>
                      </td>
                    )}
                    {colEnabled('featuredImage') && (
                      <td>
                        {r.featuredImage ? (
                          <img src={r.featuredImage} alt="" style={{ width: 34, height: 26, objectFit: 'cover', borderRadius: 4, border: '1px solid #E2E8F0' }} />
                        ) : (
                          <span style={{ color: '#CBD5E1', fontSize: '0.7rem' }}>None</span>
                        )}
                      </td>
                    )}
                    {colEnabled('category') && <td style={{ color: '#475569' }}>{r.category}</td>}
                    {colEnabled('author') && <td style={{ color: '#475569' }}>{r.author}</td>}
                    {colEnabled('status') && (
                      <td>
                        <span className={`admin-status-badge badge-${r.status}`}>{r.status}</span>
                      </td>
                    )}
                    {colEnabled('publishedAt') && (
                      <td style={{ color: '#64748B', fontSize: '0.74rem' }}>
                        {r.publishedAt ? new Date(r.publishedAt).toLocaleDateString() : '—'}
                      </td>
                    )}
                    {colEnabled('updatedAt') && (
                      <td style={{ color: '#64748B', fontSize: '0.74rem' }}>
                        {new Date(r.updatedAt).toLocaleDateString()}
                      </td>
                    )}
                    {colEnabled('seoScore') && (
                      <td>
                        {r.seoScore !== null ? (
                          <span
                            style={{
                              fontWeight: 800,
                              fontSize: '0.76rem',
                              color: r.seoScore >= 80 ? '#15803D' : r.seoScore >= 50 ? '#B45309' : '#B91C1C',
                            }}
                          >
                            {r.seoScore}/100
                          </span>
                        ) : (
                          <span style={{ fontSize: '0.71rem', color: '#94A3B8' }}>
                            {r.seoStatus === 'insufficient_content' ? 'Insufficient Content' : 'Not Analyzed'}
                          </span>
                        )}
                      </td>
                    )}
                    {colEnabled('lastEditor') && <td style={{ color: '#64748B', fontSize: '0.74rem' }}>{r.lastEditor}</td>}
                    <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                      <div style={{ display: 'inline-flex', gap: '0.3rem', flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                        {r.url !== '#' && (
                          <a href={r.url} target="_blank" rel="noreferrer" className="admin-btn admin-btn-secondary admin-btn-sm">
                            View
                          </a>
                        )}
                        {r.builderHref && (
                          <Link href={r.builderHref} className="admin-btn admin-btn-primary admin-btn-sm">
                            Visual Builder
                          </Link>
                        )}
                        <Link href={r.editHref} className="admin-btn admin-btn-secondary admin-btn-sm">
                          Edit
                        </Link>
                        {editableLifecycle && (
                          <>
                            <button type="button" onClick={() => openQuickEdit(r)} className="admin-btn admin-btn-secondary admin-btn-sm">
                              Quick Edit
                            </button>
                            <button type="button" onClick={() => handleDuplicate(r)} className="admin-btn admin-btn-secondary admin-btn-sm">
                              Duplicate
                            </button>
                            <button
                              type="button"
                              onClick={() => runRowAction(r, r.status === 'published' ? 'draft' : 'publish')}
                              className="admin-btn admin-btn-secondary admin-btn-sm"
                            >
                              {r.status === 'published' ? 'Unpublish' : 'Publish'}
                            </button>
                            <button
                              type="button"
                              onClick={() => runRowAction(r, r.status === 'trash' ? 'restore' : 'trash')}
                              className="admin-btn admin-btn-secondary admin-btn-sm"
                            >
                              {r.status === 'trash' ? 'Restore' : 'Trash'}
                            </button>
                            {r.status === 'trash' && (
                              <button
                                type="button"
                                onClick={() => runRowAction(r, 'permanent_delete')}
                                className="admin-btn admin-btn-danger admin-btn-sm"
                              >
                                Delete
                              </button>
                            )}
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination Bar */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '0.85rem', fontSize: '0.8rem', color: '#475569' }}>
        <div>Showing page {pageNum} of {totalPages} ({total} total records)</div>
        <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
          <select value={limit} onChange={(e) => { setLimit(Number(e.target.value)); setPageNum(1); }} className="admin-select" style={{ width: 'auto' }}>
            <option value={25}>25 / page</option>
            <option value={50}>50 / page</option>
            <option value={100}>100 / page</option>
          </select>
          <button disabled={pageNum <= 1} onClick={() => setPageNum((p) => p - 1)} className="admin-btn admin-btn-secondary admin-btn-sm">Prev</button>
          <button disabled={pageNum >= totalPages} onClick={() => setPageNum((p) => p + 1)} className="admin-btn admin-btn-secondary admin-btn-sm">Next</button>
        </div>
      </div>

      {/* Quick Edit Modal */}
      {quickEditRow && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(15,23,42,0.5)', zIndex: 120, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
          <form onSubmit={handleSaveQuickEdit} style={{ backgroundColor: '#fff', borderRadius: 12, width: '100%', maxWidth: 460, padding: '1.25rem' }}>
            <h3 style={{ margin: '0 0 1rem 0', fontSize: '1rem', fontWeight: 800 }}>Quick Edit: {quickEditRow.title}</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              <div>
                <label className="admin-label">Title</label>
                <input type="text" required value={qeTitle} onChange={(e) => setQeTitle(e.target.value)} className="admin-input" />
              </div>
              <div>
                <label className="admin-label">URL Slug</label>
                <input type="text" required value={qeSlug} onChange={(e) => setQeSlug(e.target.value)} className="admin-input" />
              </div>
              <div>
                <label className="admin-label">Status</label>
                <select value={qeStatus} onChange={(e) => setQeStatus(e.target.value)} className="admin-select">
                  <option value="published">Published</option>
                  <option value="draft">Draft</option>
                  <option value="pending_review">Pending Review</option>
                  <option value="scheduled">Scheduled</option>
                  <option value="private">Private</option>
                  <option value="archived">Archived</option>
                </select>
              </div>
              {qeStatus === 'scheduled' && (
                <div>
                  <label className="admin-label">Scheduled Date &amp; Time</label>
                  <input type="datetime-local" required value={qeSchedule} onChange={(e) => setQeSchedule(e.target.value)} className="admin-input" />
                </div>
              )}
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem', marginTop: '0.5rem' }}>
                <button type="button" onClick={() => setQuickEditRow(null)} className="admin-btn admin-btn-secondary">Cancel</button>
                <button type="submit" className="admin-btn admin-btn-primary">Save Quick Edit</button>
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
