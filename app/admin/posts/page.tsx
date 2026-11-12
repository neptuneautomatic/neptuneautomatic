'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { adminFetch } from '@/lib/adminApi';
import BlockEditor, { EditorBlock } from '@/components/seo/BlockEditor';
import SeoOptimizationPanel, { SeoFormData } from '@/components/seo/SeoOptimizationPanel';

interface PostItem {
  id: string;
  title: string;
  slug: string;
  excerpt?: string | null;
  contentHtml?: string | null;
  content?: string | null;
  contentJson?: string | null;
  featuredImage?: string | null;
  status: string;
  authorName?: string | null;
  readTime?: string | null;
  readingTime?: number | null;
  viewsCount?: number;
  viewCount?: number;
  publishedAt?: string | null;
  updatedAt: string;
  categories?: { category: { id: string; name: string } }[];
  tags?: { tag: { id: string; name: string } }[];
}

export default function AdminPostsPage() {
  const [posts, setPosts] = useState<PostItem[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<'create' | 'edit'>('create');
  const [modalTab, setModalTab] = useState<'content' | 'seo'>('content');
  const [currentId, setCurrentId] = useState<string | null>(null);

  // Form Fields
  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [excerpt, setExcerpt] = useState('');
  const [content, setContent] = useState('');
  const [contentJson, setContentJson] = useState<EditorBlock[] | null>(null);
  const [featuredImage, setFeaturedImage] = useState('');
  const [status, setStatus] = useState('published');
  const [authorName, setAuthorName] = useState('Neptune Editorial Team');
  const [readingTime, setReadingTime] = useState(5);
  const [categoryId, setCategoryId] = useState('');
  const [tagsInput, setTagsInput] = useState('');
  const [seoData, setSeoData] = useState<SeoFormData>({
    schemaType: 'BlogPosting',
    robotsIndex: true,
    robotsFollow: true,
  });

  const [submitting, setSubmitting] = useState(false);
  const [feedbackMsg, setFeedbackMsg] = useState('');

  // Multi-Selection State & Bulk Actions
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkProcessing, setBulkProcessing] = useState(false);

  const fetchPosts = async () => {
    try {
      const res = await adminFetch('/api/posts/');
      if (res.ok) {
        const data = await res.json();
        setPosts(data.posts || []);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const fetchCategories = async () => {
    try {
      const res = await adminFetch('/api/categories/?type=blog');
      if (res.ok) {
        const data = await res.json();
        setCategories(data.categories || []);
      }
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    fetchPosts();
    fetchCategories();
  }, []);

  const openCreateModal = () => {
    setModalMode('create');
    setModalTab('content');
    setCurrentId(null);
    setTitle('');
    setSlug('');
    setExcerpt('');
    setContent('');
    setContentJson(null);
    setFeaturedImage('/assets/images/blog/blog-1.jpg');
    setStatus('published');
    setAuthorName('Neptune Editorial Team');
    setReadingTime(5);
    setCategoryId(categories.length > 0 ? categories[0].id : '');
    setTagsInput('Automation, Washing Systems, Sustainability');
    setSeoData({
      title: '',
      description: '',
      focusKeyword: '',
      canonicalUrl: '',
      robotsIndex: true,
      robotsFollow: true,
      ogTitle: '',
      ogDescription: '',
      ogImage: '/assets/images/blog/blog-1.jpg',
      schemaType: 'BlogPosting',
      schemaJson: '',
    });
    setIsModalOpen(true);
    setFeedbackMsg('');
  };

  const openEditModal = async (post: PostItem) => {
    setModalMode('edit');
    setModalTab('content');
    setCurrentId(post.id);
    setTitle(post.title);
    setSlug(post.slug);
    setExcerpt(post.excerpt || '');
    setContent(post.contentHtml || post.content || '');
    try {
      setContentJson(post.contentJson ? JSON.parse(post.contentJson) : null);
    } catch {
      setContentJson(null);
    }
    setFeaturedImage(post.featuredImage || '');
    setStatus(post.status);
    setAuthorName(post.authorName || 'Neptune Editorial Team');
    setReadingTime(post.readingTime || 5);
    setCategoryId(post.categories?.[0]?.category?.id || '');
    setTagsInput(post.tags?.map(t => t.tag.name).join(', ') || '');

    // Default SEO based on post
    setSeoData({
      title: post.title,
      description: post.excerpt || '',
      focusKeyword: '',
      canonicalUrl: `https://www.neptuneautomatic.com/blogs/${post.slug}/`,
      robotsIndex: true,
      robotsFollow: true,
      ogTitle: post.title,
      ogDescription: post.excerpt || '',
      ogImage: post.featuredImage || '',
      schemaType: 'BlogPosting',
      schemaJson: '',
    });
    setIsModalOpen(true);
    setFeedbackMsg('');

    // Fetch full post with SEO
    try {
      const res = await adminFetch(`/api/posts/${post.id}/`);
      if (res.ok) {
        const fullData = await res.json();
        if (fullData.seo) {
          setSeoData({
            title: fullData.seo.title || post.title,
            description: fullData.seo.description || post.excerpt || '',
            focusKeyword: fullData.seo.focusKeyword || '',
            canonicalUrl: fullData.seo.canonicalUrl || `https://www.neptuneautomatic.com/blogs/${post.slug}/`,
            robotsIndex: fullData.seo.robotsIndex !== false,
            robotsFollow: fullData.seo.robotsFollow !== false,
            ogTitle: fullData.seo.ogTitle || post.title,
            ogDescription: fullData.seo.ogDescription || post.excerpt || '',
            ogImage: fullData.seo.ogImage || post.featuredImage || '',
            schemaType: fullData.seo.schemaType || 'BlogPosting',
            schemaJson: fullData.seo.schemaJson || '',
          });
        }
      }
    } catch (e) {
      console.error('Could not fetch extra post details:', e);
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

  const handleSavePost = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setFeedbackMsg('');

    try {
      const categoryIds = categoryId ? [categoryId] : [];
      const tags = tagsInput
        .split(',')
        .map(t => t.trim())
        .filter(Boolean);

      const payload = {
        title,
        slug,
        excerpt,
        contentHtml: content,
        content: content,
        contentJson,
        featuredImage,
        status,
        authorName,
        readingTime: Number(readingTime) || 5,
        categoryIds,
        tags,
        seo: seoData,
      };

      const url = modalMode === 'create' ? '/api/posts/' : `/api/posts/${currentId}/`;
      const method = modalMode === 'create' ? 'POST' : 'PUT';

      const res = await adminFetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to save blog post');
      }

      setFeedbackMsg(`Article ${modalMode === 'create' ? 'published' : 'saved'} successfully!`);
      setTimeout(() => {
        setIsModalOpen(false);
        fetchPosts();
      }, 700);
    } catch (err: any) {
      setFeedbackMsg(err.message || 'Error occurred');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string, postTitle: string) => {
    if (!confirm(`Are you sure you want to delete "${postTitle}"?`)) return;

    try {
      const res = await adminFetch(`/api/posts/${id}/`, { method: 'DELETE' });
      if (res.ok) {
        fetchPosts();
      } else {
        const data = await res.json();
        alert(data.error || 'Failed to delete post');
      }
    } catch (e) {
      console.error(e);
      alert('Error connecting to server');
    }
  };

  const handleToggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
    );
  };

  const handleSelectAll = (visibleRows: PostItem[]) => {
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
          adminFetch(`/api/posts/${id}/`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ status: newStatus }),
          })
        )
      );
      await fetchPosts();
      setSelectedIds([]);
    } catch {
      alert('Error updating articles');
    } finally {
      setBulkProcessing(false);
    }
  };

  const handleBulkDelete = async () => {
    if (selectedIds.length === 0) return;
    if (!confirm(`Are you sure you want to permanently delete all ${selectedIds.length} selected articles?`)) return;
    setBulkProcessing(true);
    try {
      await Promise.all(
        selectedIds.map((id) => adminFetch(`/api/posts/${id}/`, { method: 'DELETE' }))
      );
      await fetchPosts();
      setSelectedIds([]);
    } catch {
      alert('Error deleting articles');
    } finally {
      setBulkProcessing(false);
    }
  };

  const filteredPosts = posts.filter(p => {
    if (statusFilter !== 'all' && p.status !== statusFilter) return false;
    if (search) {
      const q = search.toLowerCase();
      return (
        p.title.toLowerCase().includes(q) ||
        p.slug.toLowerCase().includes(q) ||
        (p.excerpt && p.excerpt.toLowerCase().includes(q))
      );
    }
    return true;
  });

  return (
    <div>
      {/* Top Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h2 style={{ fontSize: '1.45rem', fontWeight: 800, color: '#111827', margin: '0 0 0.25rem 0' }}>
            Blog Articles &amp; Insights CMS
          </h2>
          <p style={{ fontSize: '0.88rem', color: '#6B7280', margin: 0 }}>
            Create and edit technical thought-leadership articles, industry case studies, and engineering updates with visual block building and on-page SEO scoring.
          </p>
        </div>
        <button onClick={openCreateModal} className="admin-btn admin-btn-primary">
          + Add New Article
        </button>
      </div>

      {/* Filter / Search Bar */}
      <div className="admin-card" style={{ marginBottom: '1.5rem', padding: '1rem 1.25rem' }}>
        <div style={{ display: 'flex', gap: '1rem', alignItems: 'center', flexWrap: 'wrap' }}>
          <div style={{ flex: 1, minWidth: '240px' }}>
            <input
              type="text"
              placeholder="Search articles by title, slug, or content..."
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

      {/* Bulk Action Ribbon Bar (When 1+ articles selected) */}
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
              ✓ {selectedIds.length} Article{selectedIds.length === 1 ? '' : 's'} Selected
            </span>
            <span style={{ fontSize: '0.78rem', color: '#94A3B8' }}>
              of {filteredPosts.length} visible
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

      {/* Posts Table */}
      <div className="admin-table-container">
        <table className="admin-table">
          <thead>
            <tr>
              <th style={{ width: '42px', textAlign: 'center', padding: '0.5rem 0.4rem' }}>
                <input
                  type="checkbox"
                  checked={filteredPosts.length > 0 && selectedIds.length === filteredPosts.length}
                  onChange={() => handleSelectAll(filteredPosts)}
                  style={{ width: 16, height: 16, cursor: 'pointer', accentColor: '#01358b' }}
                />
              </th>
              <th style={{ width: '38%' }}>Article Title</th>
              <th>Category</th>
              <th>Author</th>
              <th>Status</th>
              <th>Updated</th>
              <th style={{ textAlign: 'right' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={7} style={{ textAlign: 'center', padding: '3rem', color: '#6B7280' }}>
                  Loading articles...
                </td>
              </tr>
            ) : filteredPosts.length === 0 ? (
              <tr>
                <td colSpan={7} style={{ textAlign: 'center', padding: '3rem', color: '#9CA3AF' }}>
                  No articles found. Click &quot;Add New Article&quot; to publish your first post.
                </td>
              </tr>
            ) : (
              filteredPosts.map((post) => {
                const isSelected = selectedIds.includes(post.id);
                return (
                  <tr
                    key={post.id}
                    style={{
                      backgroundColor: isSelected ? '#EFF6FF' : undefined,
                    }}
                  >
                    <td style={{ textAlign: 'center', padding: '0.4rem', backgroundColor: isSelected ? '#DBEAFE' : undefined }}>
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => handleToggleSelect(post.id)}
                        style={{ width: 16, height: 16, cursor: 'pointer', accentColor: '#01358b' }}
                      />
                    </td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
                        {post.featuredImage ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={post.featuredImage}
                            alt={post.title}
                            style={{ width: 44, height: 44, objectFit: 'cover', borderRadius: 6, flexShrink: 0 }}
                          />
                        ) : (
                          <div style={{ width: 44, height: 44, backgroundColor: '#E5E7EB', borderRadius: 6, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.75rem', color: '#9CA3AF', flexShrink: 0 }}>
                            IMG
                          </div>
                        )}
                        <div>
                          <div style={{ fontWeight: 600, color: '#111827', fontSize: '0.9rem' }}>
                            {post.title}
                          </div>
                          <div style={{ fontSize: '0.75rem', color: '#6B7280' }}>
                            /blogs/{post.slug}
                          </div>
                        </div>
                      </div>
                    </td>
                  <td>
                    {post.categories && post.categories.length > 0 ? (
                      <span className="admin-badge admin-badge-primary">
                        {post.categories[0].category.name}
                      </span>
                    ) : (
                      <span style={{ color: '#9CA3AF', fontSize: '0.75rem' }}>General</span>
                    )}
                  </td>
                  <td style={{ fontSize: '0.82rem', color: '#374151' }}>
                    {post.authorName || 'Neptune Editorial'}
                  </td>
                  <td>
                    <span
                      style={{
                        padding: '0.2rem 0.6rem',
                        borderRadius: '9999px',
                        fontSize: '0.75rem',
                        fontWeight: 600,
                        backgroundColor: post.status === 'published' ? '#DCFCE7' : '#FEF3C7',
                        color: post.status === 'published' ? '#15803D' : '#D97706',
                      }}
                    >
                      {post.status}
                    </span>
                  </td>
                  <td style={{ fontSize: '0.78rem', color: '#6B7280' }}>
                    {new Date(post.updatedAt).toLocaleDateString()}
                  </td>
                  <td style={{ textAlign: 'right' }}>
                    <div style={{ display: 'inline-flex', gap: '0.4rem' }}>
                      <button
                        onClick={() => openEditModal(post)}
                        className="admin-btn admin-btn-secondary admin-btn-sm"
                        title="Edit Article"
                      >
                        Edit
                      </button>
                      <Link
                        href={`/blogs/${post.slug}`}
                        target="_blank"
                        className="admin-btn admin-btn-secondary admin-btn-sm"
                        title="View Live Article"
                      >
                        View
                      </Link>
                      <button
                        onClick={() => handleDelete(post.id, post.title)}
                        className="admin-btn admin-btn-danger admin-btn-sm"
                        title="Delete Article"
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

      {/* Create / Edit Post Modal */}
      {isModalOpen && (
        <div className="admin-modal-overlay">
          <div className="admin-modal-card" style={{ maxWidth: '1100px', width: '95vw', maxHeight: '92vh', display: 'flex', flexDirection: 'column' }}>
            {/* Modal Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '1.25rem 1.5rem', borderBottom: '1px solid #E5E7EB', flexShrink: 0 }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 800, color: '#111827' }}>
                  {modalMode === 'create' ? 'Create New Blog Post' : `Edit: ${title || 'Article'}`}
                </h3>
                <div style={{ fontSize: '0.78rem', color: '#6B7280', marginTop: '0.2rem' }}>
                  Full WordPress-style Block Editor &amp; Rank Math-inspired On-Page SEO Engine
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
                onClick={() => setModalTab('content')}
                style={{
                  padding: '0.85rem 1.25rem',
                  fontSize: '0.88rem',
                  fontWeight: modalTab === 'content' ? 800 : 500,
                  color: modalTab === 'content' ? '#01358b' : '#64748B',
                  border: 'none',
                  borderBottom: modalTab === 'content' ? '2px solid #01358b' : '2px solid transparent',
                  backgroundColor: 'transparent',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.45rem',
                }}
              >
                ✍️ Content &amp; Visual Block Editor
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

              {/* TAB 1: ARTICLE CONTENT & DETAILS */}
              {modalTab === 'content' && (
                <div>
                  <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
                    <div className="admin-form-group">
                      <label className="admin-label">Article Headline *</label>
                      <input
                        type="text"
                        required
                        value={title}
                        onChange={(e) => handleTitleChange(e.target.value)}
                        className="admin-input"
                        placeholder="e.g. Next-Gen Automatic Wheel Washers for Mining"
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
                      />
                    </div>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '1rem', marginBottom: '1rem' }}>
                    <div className="admin-form-group">
                      <label className="admin-label">Category</label>
                      <select
                        value={categoryId}
                        onChange={(e) => setCategoryId(e.target.value)}
                        className="admin-select"
                      >
                        <option value="">Select Category</option>
                        {categories.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name}
                          </option>
                        ))}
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
                      <label className="admin-label">Est. Read Time (mins)</label>
                      <input
                        type="number"
                        value={readingTime}
                        onChange={(e) => setReadingTime(Number(e.target.value))}
                        className="admin-input"
                      />
                    </div>

                    <div className="admin-form-group">
                      <label className="admin-label">Author Name</label>
                      <input
                        type="text"
                        value={authorName}
                        onChange={(e) => setAuthorName(e.target.value)}
                        className="admin-input"
                      />
                    </div>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
                    <div className="admin-form-group">
                      <label className="admin-label">Featured Image URL</label>
                      <input
                        type="text"
                        value={featuredImage}
                        onChange={(e) => setFeaturedImage(e.target.value)}
                        className="admin-input"
                        placeholder="/assets/images/blog/..."
                      />
                    </div>

                    <div className="admin-form-group">
                      <label className="admin-label">Tags (comma-separated)</label>
                      <input
                        type="text"
                        value={tagsInput}
                        onChange={(e) => setTagsInput(e.target.value)}
                        className="admin-input"
                        placeholder="Automotive, Mining, EPC, High Pressure Wash"
                      />
                    </div>
                  </div>

                  <div className="admin-form-group" style={{ marginBottom: '1.25rem' }}>
                    <label className="admin-label">Article Excerpt (Summary)</label>
                    <textarea
                      rows={2}
                      value={excerpt}
                      onChange={(e) => setExcerpt(e.target.value)}
                      className="admin-textarea"
                      placeholder="Brief summary displayed on blog cards, search snippets, and social shares..."
                    />
                  </div>

                  {/* Visual Block Builder */}
                  <div className="admin-form-group">
                    <label className="admin-label" style={{ fontSize: '0.95rem', fontWeight: 800, color: '#0F172A', marginBottom: '0.5rem', display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                      🧱 Article Body Content (Visual Block Editor)
                    </label>
                    <BlockEditor
                      initialHtml={content}
                      initialJson={contentJson ? JSON.stringify(contentJson) : undefined}
                      onChange={(newHtml, newJson) => {
                        setContent(newHtml);
                        setContentJson(newJson);
                      }}
                    />
                  </div>
                </div>
              )}

              {/* TAB 2: SEO OPTIMIZATION & SCHEMA STUDIO */}
              {modalTab === 'seo' && (
                <div>
                  <SeoOptimizationPanel
                    entityType="post"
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
                {modalTab === 'content' ? (
                  <span>Need to audit rankings? Switch to <strong>SEO Optimization &amp; Schema</strong> tab.</span>
                ) : (
                  <span>Editing meta &amp; rich snippets for: <strong>/blogs/{slug || 'post-slug'}</strong></span>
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
                  onClick={handleSavePost}
                  disabled={submitting}
                  className="admin-btn admin-btn-primary"
                >
                  {submitting ? 'Saving...' : modalMode === 'create' ? 'Publish Article' : 'Save Changes'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
