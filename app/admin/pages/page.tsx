'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { adminFetch } from '@/lib/adminApi';
import SeoOptimizationPanel, { SeoFormData } from '@/components/seo/SeoOptimizationPanel';

interface PageItem {
  id: string;
  title: string;
  slug: string;
  template: string;
  status: string;
  content: string | null;
  contentHtml?: string | null;
  featuredImage?: string | null;
  updatedAt: string;
}

export default function AdminPagesPage() {
  const [pages, setPages] = useState<PageItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<'create' | 'edit'>('create');
  const [modalTab, setModalTab] = useState<'details' | 'seo'>('details');
  const [currentId, setCurrentId] = useState<string | null>(null);

  // Form Fields
  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [template, setTemplate] = useState('default');
  const [status, setStatus] = useState('published');
  const [content, setContent] = useState('');
  const [featuredImage, setFeaturedImage] = useState('');

  // SEO State
  const [seoData, setSeoData] = useState<SeoFormData>({
    schemaType: 'BreadcrumbList',
    robotsIndex: true,
    robotsFollow: true,
  });

  const [submitting, setSubmitting] = useState(false);
  const [feedbackMsg, setFeedbackMsg] = useState('');

  // Multi-Selection State & Bulk Actions
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkProcessing, setBulkProcessing] = useState(false);

  const fetchPages = async () => {
    try {
      const res = await adminFetch('/api/pages/');
      if (res.ok) {
        const data = await res.json();
        setPages(data.pages || []);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPages();
  }, []);

  const openCreateModal = () => {
    setModalMode('create');
    setModalTab('details');
    setCurrentId(null);
    setTitle('');
    setSlug('');
    setTemplate('default');
    setStatus('published');
    setContent('');
    setFeaturedImage('/assets/images/logo.png');
    setSeoData({
      title: '',
      description: '',
      focusKeyword: '',
      canonicalUrl: '',
      robotsIndex: true,
      robotsFollow: true,
      ogTitle: '',
      ogDescription: '',
      ogImage: '/assets/images/logo.png',
      schemaType: 'BreadcrumbList',
      schemaJson: '',
    });
    setIsModalOpen(true);
    setFeedbackMsg('');
  };

  const openEditModal = async (page: PageItem) => {
    setModalMode('edit');
    setModalTab('details');
    setCurrentId(page.id);
    setTitle(page.title);
    setSlug(page.slug);
    setTemplate(page.template || 'default');
    setStatus(page.status);
    setContent(page.contentHtml || page.content || '');
    setFeaturedImage(page.featuredImage || '');

    setSeoData({
      title: page.title,
      description: '',
      focusKeyword: '',
      canonicalUrl: `https://www.neptuneautomatic.com/${page.slug}/`,
      robotsIndex: true,
      robotsFollow: true,
      ogTitle: page.title,
      ogDescription: '',
      ogImage: page.featuredImage || '',
      schemaType: 'BreadcrumbList',
      schemaJson: '',
    });
    setIsModalOpen(true);
    setFeedbackMsg('');

    // Fetch full page with SEO
    try {
      const res = await adminFetch(`/api/pages/${page.id}/`);
      if (res.ok) {
        const fullData = await res.json();
        if (fullData.seo) {
          setSeoData({
            title: fullData.seo.title || page.title,
            description: fullData.seo.description || '',
            focusKeyword: fullData.seo.focusKeyword || '',
            canonicalUrl: fullData.seo.canonicalUrl || `https://www.neptuneautomatic.com/${page.slug}/`,
            robotsIndex: fullData.seo.robotsIndex !== false,
            robotsFollow: fullData.seo.robotsFollow !== false,
            ogTitle: fullData.seo.ogTitle || page.title,
            ogDescription: fullData.seo.ogDescription || '',
            ogImage: fullData.seo.ogImage || page.featuredImage || '',
            schemaType: fullData.seo.schemaType || 'BreadcrumbList',
            schemaJson: fullData.seo.schemaJson || '',
          });
        }
      }
    } catch (e) {
      console.error('Could not fetch extra page details:', e);
    }
  };

  const handleTitleChange = (val: string) => {
    setTitle(val);
    if (modalMode === 'create' && !slug) {
      setSlug(
        val
          .toLowerCase()
          .replace(/[^\w\s-]/g, '')
          .replace(/\s+/g, '-')
      );
    }
  };

  const handleSavePage = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setFeedbackMsg('');

    try {
      const payload = {
        title,
        slug,
        template,
        status,
        content,
        contentHtml: content,
        featuredImage,
        seo: seoData,
      };

      const url = modalMode === 'create' ? '/api/pages/' : `/api/pages/${currentId}/`;
      const method = modalMode === 'create' ? 'POST' : 'PUT';

      const res = await adminFetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to save page');
      }

      setFeedbackMsg(`Page ${modalMode === 'create' ? 'created' : 'updated'} successfully!`);
      setTimeout(() => {
        setIsModalOpen(false);
        fetchPages();
      }, 700);
    } catch (err: any) {
      setFeedbackMsg(err.message || 'Error occurred');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string, pageTitle: string) => {
    if (!confirm(`Are you sure you want to delete "${pageTitle}"? This action cannot be undone.`)) return;

    try {
      const res = await adminFetch(`/api/pages/${id}/`, { method: 'DELETE' });
      if (res.ok) {
        fetchPages();
      } else {
        const data = await res.json();
        alert(data.error || 'Failed to delete page');
      }
    } catch {
      alert('Network error while deleting page');
    }
  };

  const handleToggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
    );
  };

  const handleSelectAll = (visibleRows: PageItem[]) => {
    if (selectedIds.length === visibleRows.length && visibleRows.length > 0) {
      setSelectedIds([]);
    } else {
      setSelectedIds(visibleRows.map((p) => p.id));
    }
  };

  const handleBulkStatus = async (newStatus: string) => {
    if (selectedIds.length === 0) return;
    setBulkProcessing(true);
    try {
      await Promise.all(
        selectedIds.map((id) =>
          adminFetch(`/api/pages/${id}/`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ status: newStatus }),
          })
        )
      );
      await fetchPages();
      setSelectedIds([]);
    } catch {
      alert('Error updating pages');
    } finally {
      setBulkProcessing(false);
    }
  };

  const handleBulkDelete = async () => {
    if (selectedIds.length === 0) return;
    if (!confirm(`Are you sure you want to permanently delete all ${selectedIds.length} selected pages?`)) return;
    setBulkProcessing(true);
    try {
      await Promise.all(
        selectedIds.map((id) => adminFetch(`/api/pages/${id}/`, { method: 'DELETE' }))
      );
      await fetchPages();
      setSelectedIds([]);
    } catch {
      alert('Error deleting pages');
    } finally {
      setBulkProcessing(false);
    }
  };

  const filteredPages = pages.filter((p) => {
    if (statusFilter !== 'all' && p.status !== statusFilter) return false;
    if (search) {
      const q = search.toLowerCase();
      return p.title.toLowerCase().includes(q) || p.slug.toLowerCase().includes(q);
    }
    return true;
  });

  return (
    <div>
      {/* Top Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h2 style={{ fontSize: '1.45rem', fontWeight: 800, color: '#111827', margin: '0 0 0.25rem 0' }}>
            Website Pages CMS
          </h2>
          <p style={{ fontSize: '0.88rem', color: '#6B7280', margin: 0 }}>
            Create and edit structural pages, layout templates, on-page SEO metadata, and Google JSON-LD rich snippets.
          </p>
        </div>
        <div style={{ display: 'flex', gap: '0.75rem' }}>
          <Link
            href="/admin/builder"
            className="admin-btn admin-btn-secondary"
            style={{ backgroundColor: '#0F172A', color: '#F8FAFC', border: '1px solid #1E293B', display: 'inline-flex', alignItems: 'center', gap: '6px' }}
          >
            <span>🎨</span> Launch Visual Studio
          </Link>
          <button onClick={openCreateModal} className="admin-btn admin-btn-primary">
            + Create New Page
          </button>
        </div>
      </div>

      {/* Filter / Search Bar */}
      <div className="admin-card" style={{ marginBottom: '1.5rem', padding: '1rem 1.25rem' }}>
        <div style={{ display: 'flex', gap: '1rem', alignItems: 'center', flexWrap: 'wrap' }}>
          <div style={{ flex: 1, minWidth: '240px' }}>
            <input
              type="text"
              placeholder="Search pages by title or slug..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="admin-input"
            />
          </div>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            {['all', 'published', 'draft'].map((st) => (
              <button
                key={st}
                onClick={() => setStatusFilter(st)}
                style={{
                  padding: '0.45rem 0.95rem',
                  borderRadius: 6,
                  border: statusFilter === st ? '1px solid #01358b' : '1px solid #E5E7EB',
                  backgroundColor: statusFilter === st ? '#EFF6FF' : '#FFFFFF',
                  color: statusFilter === st ? '#01358b' : '#374151',
                  fontWeight: statusFilter === st ? 700 : 500,
                  fontSize: '0.82rem',
                  cursor: 'pointer',
                  textTransform: 'capitalize',
                }}
              >
                {st}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Bulk Action Ribbon Bar (When 1+ pages selected) */}
      {selectedIds.length > 0 && (
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '0.75rem 1.25rem',
          backgroundColor: '#0F172A',
          color: '#F8FAFC',
          borderRadius: 8,
          marginBottom: '1rem',
          animation: 'slideDown 0.2s ease',
          flexWrap: 'wrap',
          gap: '0.75rem',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <span style={{
              backgroundColor: '#2563EB',
              color: '#FFFFFF',
              fontWeight: 800,
              fontSize: '0.75rem',
              padding: '0.2rem 0.7rem',
              borderRadius: '9999px',
            }}>
              ✓ {selectedIds.length} Page{selectedIds.length === 1 ? '' : 's'} Selected
            </span>
            <span style={{ fontSize: '0.78rem', color: '#94A3B8' }}>
              of {filteredPages.length} visible
            </span>
            <button
              type="button"
              onClick={() => setSelectedIds([])}
              style={{
                background: 'none',
                border: '1px solid #334155',
                color: '#CBD5E1',
                borderRadius: 4,
                padding: '0.2rem 0.55rem',
                fontSize: '0.74rem',
                cursor: 'pointer',
              }}
            >
              Clear Selection
            </button>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={() => handleBulkStatus('published')}
              disabled={bulkProcessing}
              style={{
                backgroundColor: '#059669',
                color: '#FFFFFF',
                border: 'none',
                padding: '0.35rem 0.75rem',
                borderRadius: 6,
                fontSize: '0.76rem',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              ✓ Publish ({selectedIds.length})
            </button>
            <button
              type="button"
              onClick={() => handleBulkStatus('draft')}
              disabled={bulkProcessing}
              style={{
                backgroundColor: '#D97706',
                color: '#FFFFFF',
                border: 'none',
                padding: '0.35rem 0.75rem',
                borderRadius: 6,
                fontSize: '0.76rem',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              Set Draft ({selectedIds.length})
            </button>
            <button
              type="button"
              onClick={handleBulkDelete}
              disabled={bulkProcessing}
              style={{
                backgroundColor: '#DC2626',
                color: '#FFFFFF',
                border: 'none',
                padding: '0.35rem 0.75rem',
                borderRadius: 6,
                fontSize: '0.76rem',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              🗑️ Delete ({selectedIds.length})
            </button>
          </div>
        </div>
      )}

      {/* Pages Table */}
      <div className="admin-table-container">
        <table className="admin-table">
          <thead>
            <tr>
              <th style={{ width: '42px', textAlign: 'center', padding: '0.5rem 0.4rem' }}>
                <input
                  type="checkbox"
                  checked={filteredPages.length > 0 && selectedIds.length === filteredPages.length}
                  onChange={() => handleSelectAll(filteredPages)}
                  style={{ width: 16, height: 16, cursor: 'pointer', accentColor: '#01358b' }}
                />
              </th>
              <th style={{ width: '42%' }}>Page Title</th>
              <th>Template</th>
              <th>Status</th>
              <th>Last Modified</th>
              <th style={{ textAlign: 'right' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={6} style={{ textAlign: 'center', padding: '3rem', color: '#6B7280' }}>
                  Loading pages...
                </td>
              </tr>
            ) : filteredPages.length === 0 ? (
              <tr>
                <td colSpan={6} style={{ textAlign: 'center', padding: '3rem', color: '#9CA3AF' }}>
                  No pages found.
                </td>
              </tr>
            ) : (
              filteredPages.map((page) => {
                const isSelected = selectedIds.includes(page.id);
                return (
                  <tr
                    key={page.id}
                    style={{
                      backgroundColor: isSelected ? '#EFF6FF' : undefined,
                    }}
                  >
                    <td style={{ textAlign: 'center', padding: '0.4rem', backgroundColor: isSelected ? '#DBEAFE' : undefined }}>
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => handleToggleSelect(page.id)}
                        style={{ width: 16, height: 16, cursor: 'pointer', accentColor: '#01358b' }}
                      />
                    </td>
                    <td>
                      <div>
                        <div style={{ fontWeight: 600, color: '#111827', fontSize: '0.9rem' }}>
                          {page.title}
                        </div>
                        <div style={{ fontSize: '0.75rem', color: '#6B7280' }}>
                          /{page.slug}
                        </div>
                      </div>
                    </td>
                  <td>
                    <span style={{ fontSize: '0.82rem', color: '#4B5563', textTransform: 'capitalize' }}>
                      {page.template}
                    </span>
                  </td>
                  <td>
                    <span
                      style={{
                        padding: '0.2rem 0.6rem',
                        borderRadius: '9999px',
                        fontSize: '0.75rem',
                        fontWeight: 600,
                        backgroundColor: page.status === 'published' ? '#DCFCE7' : '#FEF3C7',
                        color: page.status === 'published' ? '#15803D' : '#D97706',
                      }}
                    >
                      {page.status}
                    </span>
                  </td>
                  <td style={{ fontSize: '0.78rem', color: '#6B7280' }}>
                    {new Date(page.updatedAt).toLocaleDateString()}
                  </td>
                  <td style={{ textAlign: 'right' }}>
                    <div style={{ display: 'inline-flex', gap: '0.4rem' }}>
                      <Link
                        href={`/admin/builder?id=${page.id}`}
                        className="admin-btn admin-btn-sm"
                        style={{ backgroundColor: '#2563EB', color: '#FFFFFF', border: 'none', display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                        title="Edit with Elementor Visual Studio"
                      >
                        <span>🎨</span> Visual Studio
                      </Link>
                      <button
                        onClick={() => openEditModal(page)}
                        className="admin-btn admin-btn-secondary admin-btn-sm"
                        title="Edit Page"
                      >
                        Edit
                      </button>
                      <Link
                        href={`/${page.slug === 'home' ? '' : page.slug}`}
                        target="_blank"
                        className="admin-btn admin-btn-secondary admin-btn-sm"
                        title="View Live Page"
                      >
                        View
                      </Link>
                      <button
                        onClick={() => handleDelete(page.id, page.title)}
                        className="admin-btn admin-btn-danger admin-btn-sm"
                        title="Delete Page"
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })
          )}
          </tbody>
        </table>
      </div>

      {/* Create / Edit Page Modal */}
      {isModalOpen && (
        <div className="admin-modal-overlay">
          <div className="admin-modal-card" style={{ maxWidth: '1100px', width: '95vw', maxHeight: '92vh', display: 'flex', flexDirection: 'column' }}>
            {/* Modal Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '1.25rem 1.5rem', borderBottom: '1px solid #E5E7EB', flexShrink: 0 }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 800, color: '#111827' }}>
                  {modalMode === 'create' ? 'Create New Page' : `Edit: ${title}`}
                </h3>
                <div style={{ fontSize: '0.78rem', color: '#6B7280', marginTop: '0.2rem' }}>
                  Layout Configuration &amp; Comprehensive On-Page SEO Engine
                </div>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: '1.35rem', color: '#9CA3AF', padding: '0.25rem 0.5rem' }}
              >
                ✕
              </button>
            </div>

            {/* Modal Tab Switcher */}
            <div style={{ display: 'flex', backgroundColor: '#F8FAFC', borderBottom: '1px solid #E2E8F0', padding: '0 1.5rem', flexShrink: 0 }}>
              <button
                type="button"
                onClick={() => setModalTab('details')}
                style={{
                  padding: '0.85rem 1.25rem',
                  fontSize: '0.88rem',
                  fontWeight: modalTab === 'details' ? 800 : 500,
                  color: modalTab === 'details' ? '#01358b' : '#64748B',
                  border: 'none',
                  borderBottom: modalTab === 'details' ? '2px solid #01358b' : '2px solid transparent',
                  backgroundColor: 'transparent',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.45rem',
                }}
              >
                📄 Page Layout &amp; Content
              </button>
              <button
                type="button"
                onClick={() => setModalTab('seo')}
                style={{
                  padding: '0.85rem 1.25rem',
                  fontSize: '0.88rem',
                  fontWeight: modalTab === 'seo' ? 800 : 500,
                  color: modalTab === 'seo' ? '#01358b' : '#64748B',
                  border: 'none',
                  borderBottom: modalTab === 'seo' ? '2px solid #01358b' : '2px solid transparent',
                  backgroundColor: 'transparent',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.45rem',
                }}
              >
                🚀 SEO Optimization &amp; Schema Studio
              </button>
            </div>

            {/* Modal Scrollable Body */}
            <div style={{ padding: '1.5rem', overflowY: 'auto', flex: 1 }}>
              {feedbackMsg && (
                <div style={{
                  padding: '0.75rem 1rem',
                  borderRadius: 8,
                  marginBottom: '1rem',
                  fontSize: '0.85rem',
                  backgroundColor: feedbackMsg.includes('success') ? '#DCFCE7' : '#FEE2E2',
                  color: feedbackMsg.includes('success') ? '#15803D' : '#B91C1C',
                  border: `1px solid ${feedbackMsg.includes('success') ? '#86EFAC' : '#FCA5A5'}`,
                }}>
                  {feedbackMsg}
                </div>
              )}

              {/* TAB 1: PAGE DETAILS */}
              {modalTab === 'details' && (
                <div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
                    <div className="admin-form-group">
                      <label className="admin-label">Page Title *</label>
                      <input
                        type="text"
                        required
                        value={title}
                        onChange={(e) => handleTitleChange(e.target.value)}
                        className="admin-input"
                        placeholder="e.g. Automatic Washing Systems"
                      />
                    </div>

                    <div className="admin-form-group">
                      <label className="admin-label">URL Slug *</label>
                      <input
                        type="text"
                        required
                        value={slug}
                        onChange={(e) => setSlug(e.target.value)}
                        className="admin-input"
                        placeholder="e.g. automatic-washing-systems"
                      />
                    </div>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
                    <div className="admin-form-group">
                      <label className="admin-label">Layout Template</label>
                      <select
                        value={template}
                        onChange={(e) => setTemplate(e.target.value)}
                        className="admin-select"
                      >
                        <option value="default">Default Page</option>
                        <option value="home">Home Page</option>
                        <option value="about">About Us</option>
                        <option value="products">Product Catalog</option>
                        <option value="services">Services &amp; EPC</option>
                        <option value="contact">Contact &amp; RFQ</option>
                        <option value="blog">Blog Archive</option>
                      </select>
                    </div>

                    <div className="admin-form-group">
                      <label className="admin-label">Publishing Status</label>
                      <select
                        value={status}
                        onChange={(e) => setStatus(e.target.value)}
                        className="admin-select"
                      >
                        <option value="published">Published</option>
                        <option value="draft">Draft</option>
                      </select>
                    </div>

                    <div className="admin-form-group">
                      <label className="admin-label">Featured Image URL</label>
                      <input
                        type="text"
                        value={featuredImage}
                        onChange={(e) => setFeaturedImage(e.target.value)}
                        className="admin-input"
                        placeholder="/assets/images/banner.jpg"
                      />
                    </div>
                  </div>

                  {/* Main Content / Custom HTML */}
                  <div className="admin-form-group">
                    <label className="admin-label">Page Content / Custom HTML</label>
                    <textarea
                      rows={10}
                      value={content}
                      onChange={(e) => setContent(e.target.value)}
                      className="admin-textarea"
                      placeholder="Enter markdown, HTML blocks, or descriptive body content..."
                    />
                  </div>
                </div>
              )}

              {/* TAB 2: SEO OPTIMIZATION & PAGE SCHEMA */}
              {modalTab === 'seo' && (
                <div>
                  <SeoOptimizationPanel
                    entityType="page"
                    entityTitle={title}
                    entitySlug={slug}
                    contentHtml={content}
                    featuredImage={featuredImage}
                    initialSeo={seoData}
                    onChange={(newSeo) => setSeoData(newSeo)}
                  />
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '1rem 1.5rem', borderTop: '1px solid #E5E7EB', backgroundColor: '#F8FAFC', flexShrink: 0 }}>
              <div style={{ fontSize: '0.78rem', color: '#64748B' }}>
                {modalTab === 'details' ? (
                  <span>Need to audit rankings? Switch to <strong>SEO Optimization &amp; Schema</strong> tab.</span>
                ) : (
                  <span>Editing rich snippet Breadcrumbs/Org schema for: <strong>/{slug || 'page-slug'}</strong></span>
                )}
              </div>
              <div style={{ display: 'flex', gap: '0.75rem' }}>
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="admin-btn admin-btn-secondary"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSavePage}
                  disabled={submitting}
                  className="admin-btn admin-btn-primary"
                >
                  {submitting ? 'Saving...' : modalMode === 'create' ? 'Create Page' : 'Save Changes'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
