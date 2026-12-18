'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { adminFetch } from '@/lib/adminApi';
import BlockEditor, { EditorBlock } from '@/components/seo/BlockEditor';
import SeoOptimizationPanel, { SeoFormData } from '@/components/seo/SeoOptimizationPanel';
import FullScreenStudioModal from '@/components/admin/studio/FullScreenStudioModal';
import BlogPostLivePreview from '@/components/admin/studio/BlogPostLivePreview';
import { PageSection } from '@/components/admin/visual-builder/builderTypes';

interface PostItem {
  id: string;
  title: string;
  slug: string;
  excerpt?: string | null;
  contentHtml?: string | null;
  content?: string | null;
  contentJson?: string | null;
  keyTakeaways?: string | null;
  featuredImage?: string | null;
  status: string;
  authorName?: string | null;
  authorProfileId?: string | null;
  authorProfile?: { id: string; slug: string; displayName: string; photoUrl?: string | null } | null;
  readTime?: string | null;
  readingTime?: number | null;
  viewsCount?: number;
  viewCount?: number;
  seoScore?: number | null;
  seoStatus?: string | null;
  focusKeyword?: string;
  scheduledAt?: string | null;
  publishedAt?: string | null;
  updatedAt: string;
  categories?: { category: { id: string; name: string } }[];
  tags?: { tag: { id: string; name: string } }[];
  _count?: { comments: number };
}

export default function AdminPostsPage() {
  const [posts, setPosts] = useState<PostItem[]>([]);
  const [stats, setStats] = useState<{
    total: number;
    published: number;
    draft: number;
    scheduled: number;
    pendingReview: number;
    missingFeaturedImage: number;
    missingFocusKeyword: number;
    seoErrorsCount: number;
  }>({ total: 0, published: 0, draft: 0, scheduled: 0, pendingReview: 0, missingFeaturedImage: 0, missingFocusKeyword: 0, seoErrorsCount: 0 });
  const [categories, setCategories] = useState<any[]>([]);
  const [authors, setAuthors] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [sortBy, setSortBy] = useState<'updatedAt' | 'title' | 'views' | 'seoScore'>('updatedAt');

  // Inline category creation
  const [showNewCat, setShowNewCat] = useState(false);
  const [newCatName, setNewCatName] = useState('');
  const [creatingCat, setCreatingCat] = useState(false);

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
  const [keyTakeaways, setKeyTakeaways] = useState('');
  const [featuredImage, setFeaturedImage] = useState('');
  const [status, setStatus] = useState('published');
  const [scheduledAt, setScheduledAt] = useState('');
  const [authorName, setAuthorName] = useState('Neptune Editorial');
  const [authorProfileId, setAuthorProfileId] = useState('');
  const [readingTime, setReadingTime] = useState(5);
  const [categoryId, setCategoryId] = useState('');
  const [tagsInput, setTagsInput] = useState('');
  const [visualSections, setVisualSections] = useState<PageSection[]>([]);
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
        if (data.stats) setStats(data.stats);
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

  const fetchAuthors = async () => {
    try {
      const res = await adminFetch('/api/authors/?status=active');
      if (res.ok) {
        const data = await res.json();
        setAuthors(data.authors || []);
      }
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    fetchPosts();
    fetchCategories();
    fetchAuthors();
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
    setVisualSections([]);
    setKeyTakeaways('Hostile vehicle mitigation and perimeter automation require certified crash-rated standards (PAS 68, IWA 14-1, ASTM F2656).\nSeamless throughput in high-volume traffic plazas demands 100% continuous duty cycle motors with sub-second opening times.\nNeptune provides end-to-end turnkey engineering: site surveys, civil foundation design, sensor integration, and pan-India 24/7 SLA maintenance.');
    setFeaturedImage('/assets/images/blog/blog-1.jpg');
    setStatus('published');
    setScheduledAt('');
    setAuthorName('Neptune Editorial');
    setAuthorProfileId(authors.length > 0 ? authors[0].id : '');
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
    if (post.keyTakeaways) {
      try {
        if (post.keyTakeaways.trim().startsWith('[')) {
          const arr = JSON.parse(post.keyTakeaways);
          if (Array.isArray(arr)) {
            setKeyTakeaways(arr.join('\n'));
          } else {
            setKeyTakeaways(post.keyTakeaways);
          }
        } else {
          setKeyTakeaways(post.keyTakeaways);
        }
      } catch {
        setKeyTakeaways(post.keyTakeaways);
      }
    } else {
      setKeyTakeaways('');
    }
    try {
      if (post.contentJson) {
        const parsed = JSON.parse(post.contentJson);
        if (Array.isArray(parsed) && parsed.length > 0 && parsed[0]?.columns) {
          setVisualSections(parsed);
          setContentJson(null);
        } else if (Array.isArray(parsed)) {
          setContentJson(parsed);
          setVisualSections([]);
        }
      } else {
        setContentJson(null);
        setVisualSections([]);
      }
    } catch {
      setContentJson(null);
      setVisualSections([]);
    }
    setFeaturedImage(post.featuredImage || '');
    setStatus(post.status);
    setScheduledAt(post.scheduledAt ? new Date(post.scheduledAt).toISOString().slice(0, 16) : '');
    setAuthorName(post.authorName || 'Neptune Editorial');
    setAuthorProfileId(post.authorProfileId || '');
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
        if (fullData.post && fullData.post.keyTakeaways) {
          try {
            if (fullData.post.keyTakeaways.trim().startsWith('[')) {
              const arr = JSON.parse(fullData.post.keyTakeaways);
              if (Array.isArray(arr)) {
                setKeyTakeaways(arr.join('\n'));
              } else {
                setKeyTakeaways(fullData.post.keyTakeaways);
              }
            } else {
              setKeyTakeaways(fullData.post.keyTakeaways);
            }
          } catch {
            setKeyTakeaways(fullData.post.keyTakeaways);
          }
        }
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

  const handleSavePost = async (e?: React.FormEvent, customSections?: PageSection[]) => {
    if (e && e.preventDefault) e.preventDefault();
    setSubmitting(true);
    setFeedbackMsg('');

    try {
      const categoryIds = categoryId ? [categoryId] : [];
      const tags = tagsInput
        .split(',')
        .map(t => t.trim())
        .filter(Boolean);

      const activeSections = customSections || visualSections;
      const finalContentJson = activeSections && activeSections.length > 0 ? activeSections : contentJson;

      const payload = {
        title,
        slug,
        excerpt,
        contentHtml: content,
        content: content,
        contentJson: finalContentJson,
        keyTakeaways,
        featuredImage,
        status,
        scheduledAt: status === 'scheduled' && scheduledAt ? scheduledAt : undefined,
        authorName,
        authorProfileId: authorProfileId || null,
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
      if (modalMode === 'create' && data.post?.id) {
        setCurrentId(data.post.id);
        setModalMode('edit');
      }
      fetchPosts();
      setTimeout(() => setFeedbackMsg(''), 3000);
    } catch (err: any) {
      setFeedbackMsg(err.message || 'Error saving post');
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

  const handleQuickCreateCategory = async () => {
    if (!newCatName.trim()) return;
    setCreatingCat(true);
    try {
      const res = await adminFetch('/api/categories/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: newCatName.trim(), type: 'blog' }),
      });
      const data = await res.json();
      if (res.ok && data.category) {
        await fetchCategories();
        setCategoryId(data.category.id);
        setNewCatName('');
        setShowNewCat(false);
      } else {
        alert(data.error || 'Could not create category');
      }
    } finally {
      setCreatingCat(false);
    }
  };

  const filteredPosts = posts
    .filter((p) => {
      if (statusFilter !== 'all' && p.status !== statusFilter) return false;
      if (categoryFilter !== 'all' && !p.categories?.some((c) => c.category.id === categoryFilter)) return false;
      if (search) {
        const q = search.toLowerCase();
        return (
          p.title.toLowerCase().includes(q) ||
          p.slug.toLowerCase().includes(q) ||
          (p.authorName && p.authorName.toLowerCase().includes(q)) ||
          (p.focusKeyword && p.focusKeyword.toLowerCase().includes(q)) ||
          (p.excerpt && p.excerpt.toLowerCase().includes(q))
        );
      }
      return true;
    })
    .sort((a, b) => {
      if (sortBy === 'title') return a.title.localeCompare(b.title);
      if (sortBy === 'views') return (b.viewsCount || b.viewCount || 0) - (a.viewsCount || a.viewCount || 0);
      if (sortBy === 'seoScore') return (b.seoScore ?? -1) - (a.seoScore ?? -1);
      return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
    });

  return (
    <div>
      {/* Top Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h2 style={{ fontSize: '1.45rem', fontWeight: 800, color: '#111827', margin: '0 0 0.25rem 0' }}>
            Blog Articles &amp; Insights CMS
          </h2>
          <p style={{ fontSize: '0.88rem', color: '#6B7280', margin: 0 }}>
            Create and edit technical thought-leadership articles, assign author profiles, schedule publication, and monitor real SEO audit health.
          </p>
        </div>
        <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
          <Link href="/admin/authors" className="admin-btn admin-btn-secondary">Manage Authors</Link>
          <Link href="/admin/comments" className="admin-btn admin-btn-secondary">Moderate Comments</Link>
          <button onClick={openCreateModal} className="admin-btn admin-btn-primary">
            + Add New Article
          </button>
        </div>
      </div>

      {/* Blog Health Dashboard Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(145px, 1fr))', gap: '0.75rem', marginBottom: '1.25rem' }}>
        <div className="admin-card" style={{ padding: '0.85rem 1rem' }}>
          <div style={{ fontSize: '0.72rem', fontWeight: 700, color: '#64748B', textTransform: 'uppercase' }}>Total Blogs</div>
          <div style={{ fontSize: '1.45rem', fontWeight: 800, color: '#01358b' }}>{stats.total}</div>
        </div>
        <div className="admin-card" style={{ padding: '0.85rem 1rem' }}>
          <div style={{ fontSize: '0.72rem', fontWeight: 700, color: '#64748B', textTransform: 'uppercase' }}>Published</div>
          <div style={{ fontSize: '1.45rem', fontWeight: 800, color: '#15803D' }}>{stats.published}</div>
        </div>
        <div className="admin-card" style={{ padding: '0.85rem 1rem' }}>
          <div style={{ fontSize: '0.72rem', fontWeight: 700, color: '#64748B', textTransform: 'uppercase' }}>Drafts / Pending</div>
          <div style={{ fontSize: '1.45rem', fontWeight: 800, color: '#D97706' }}>{stats.draft + stats.pendingReview}</div>
        </div>
        <div className="admin-card" style={{ padding: '0.85rem 1rem' }}>
          <div style={{ fontSize: '0.72rem', fontWeight: 700, color: '#64748B', textTransform: 'uppercase' }}>Scheduled</div>
          <div style={{ fontSize: '1.45rem', fontWeight: 800, color: '#0369A1' }}>{stats.scheduled}</div>
        </div>
        <div className="admin-card" style={{ padding: '0.85rem 1rem' }}>
          <div style={{ fontSize: '0.72rem', fontWeight: 700, color: '#64748B', textTransform: 'uppercase' }}>No Image</div>
          <div style={{ fontSize: '1.45rem', fontWeight: 800, color: stats.missingFeaturedImage > 0 ? '#B91C1C' : '#0F172A' }}>{stats.missingFeaturedImage}</div>
        </div>
        <div className="admin-card" style={{ padding: '0.85rem 1rem' }}>
          <div style={{ fontSize: '0.72rem', fontWeight: 700, color: '#64748B', textTransform: 'uppercase' }}>No Keyword</div>
          <div style={{ fontSize: '1.45rem', fontWeight: 800, color: stats.missingFocusKeyword > 0 ? '#B45309' : '#0F172A' }}>{stats.missingFocusKeyword}</div>
        </div>
      </div>

      {/* Filter / Search Bar */}
      <div className="admin-card" style={{ marginBottom: '1.25rem', padding: '1rem 1.25rem' }}>
        <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center', flexWrap: 'wrap' }}>
          <div style={{ flex: 1, minWidth: '220px' }}>
            <input
              type="text"
              placeholder="Search title, slug, keyword, or author..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="admin-input"
            />
          </div>
          <select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)} className="admin-select" style={{ width: 175 }}>
            <option value="all">All Categories</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
          <select value={sortBy} onChange={(e) => setSortBy(e.target.value as any)} className="admin-select" style={{ width: 160 }}>
            <option value="updatedAt">Sort: Updated</option>
            <option value="title">Sort: Title A-Z</option>
            <option value="views">Sort: Views</option>
            <option value="seoScore">Sort: SEO Score</option>
          </select>
          <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
            {['all', 'published', 'draft', 'pending_review', 'scheduled'].map((st) => (
              <button
                key={st}
                onClick={() => setStatusFilter(st)}
                style={{
                  padding: '0.4rem 0.75rem',
                  borderRadius: 6,
                  border: statusFilter === st ? '1px solid #01358b' : '1px solid #E5E7EB',
                  backgroundColor: statusFilter === st ? '#EFF6FF' : '#FFFFFF',
                  color: statusFilter === st ? '#01358b' : '#374151',
                  fontWeight: statusFilter === st ? 700 : 500,
                  fontSize: '0.78rem',
                  cursor: 'pointer',
                  textTransform: 'capitalize',
                }}
              >
                {st.replace('_', ' ')}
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
              <th style={{ width: '30%' }}>Article Title</th>
              <th>Category</th>
              <th>Author</th>
              <th>SEO Score</th>
              <th>Status</th>
              <th>Updated</th>
              <th style={{ textAlign: 'right' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={8} style={{ textAlign: 'center', padding: '3rem', color: '#6B7280' }}>
                  Loading articles...
                </td>
              </tr>
            ) : filteredPosts.length === 0 ? (
              <tr>
                <td colSpan={8} style={{ textAlign: 'center', padding: '3rem', color: '#9CA3AF' }}>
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
                          <div style={{ fontWeight: 700, color: '#111827', fontSize: '0.9rem' }}>
                            {post.title}
                          </div>
                          <div style={{ fontSize: '0.75rem', color: '#6B7280', fontFamily: 'monospace' }}>
                            /blogs/{post.slug}/
                          </div>
                          {(post.focusKeyword || typeof post.viewsCount === 'number' || post.readTime) && (
                            <div className="var-chips-wrap" style={{ marginTop: 4 }}>
                              {post.focusKeyword && <span className="var-chip"><strong>keyword:</strong> {post.focusKeyword}</span>}
                              {post.readTime && <span className="var-chip"><strong>read:</strong> {post.readTime}</span>}
                              {typeof post.viewsCount === 'number' && <span className="var-chip"><strong>views:</strong> {post.viewsCount}</span>}
                            </div>
                          )}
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
                    <div>{post.authorProfile?.displayName || post.authorName || 'Neptune Editorial'}</div>
                    {post._count && post._count.comments > 0 && (
                      <div style={{ fontSize: '0.72rem', color: '#64748B' }}>{post._count.comments} comments</div>
                    )}
                  </td>
                  <td style={{ fontSize: '0.8rem' }}>
                    {typeof post.seoScore === 'number' ? (
                      <span style={{ fontWeight: 700, color: post.seoScore >= 80 ? '#15803D' : post.seoScore >= 60 ? '#B45309' : '#B91C1C' }}>
                        {post.seoScore}/100
                      </span>
                    ) : (
                      <span style={{ color: '#94A3B8', fontSize: '0.75rem' }}>
                        {post.seoStatus === 'insufficient_content' ? 'Insufficient Content' : 'Not Analyzed'}
                      </span>
                    )}
                  </td>
                  <td>
                    <span
                      style={{
                        padding: '0.2rem 0.6rem',
                        borderRadius: '9999px',
                        fontSize: '0.75rem',
                        fontWeight: 600,
                        backgroundColor: post.status === 'published' ? '#DCFCE7' : post.status === 'scheduled' ? '#E0F2FE' : '#FEF3C7',
                        color: post.status === 'published' ? '#15803D' : post.status === 'scheduled' ? '#0369A1' : '#D97706',
                      }}
                    >
                      {post.status}
                    </span>
                  </td>
                  <td style={{ fontSize: '0.78rem', color: '#6B7280' }}>
                    {new Date(post.updatedAt).toLocaleDateString()}
                  </td>
                  <td style={{ textAlign: 'right' }}>
                    <div style={{ display: 'inline-flex', gap: '0.4rem', flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                      <button
                        onClick={() => openEditModal(post)}
                        className="admin-btn admin-btn-secondary admin-btn-sm"
                        title="Edit Article"
                      >
                        Edit
                      </button>
                      <Link
                        href={`/admin/builder/post/${post.id}`}
                        className="admin-btn admin-btn-secondary admin-btn-sm"
                        title="Open Drag-and-Drop Visual Builder"
                      >
                        Builder
                      </Link>
                      <Link
                        href={`/blogs/${post.slug}/`}
                        target="_blank"
                        className="admin-btn admin-btn-secondary admin-btn-sm"
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '3px',
                          backgroundColor: '#EFF6FF',
                          color: '#1D4ED8',
                          borderColor: '#BFDBFE',
                          fontWeight: 600,
                        }}
                        title="Open exact live blog article in a different window"
                      >
                        <span>👁️ Preview ↗</span>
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

      {/* Full-Screen Live Studio Modal (Blog Editor + Live Realtime Sync) */}
      <FullScreenStudioModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={title || (modalMode === 'create' ? 'New Blog Article' : 'Edit Article')}
        slug={slug}
        entityType="post"
        status={status}
        liveUrl={`/blogs/${slug}/`}
        onSave={() => handleSavePost()}
        saving={submitting}
        saveMessage={feedbackMsg}
        editorContent={
          <div>
            {/* Modal Tab Switcher */}
            <div style={{ display: 'flex', backgroundColor: '#F8FAFC', borderBottom: '1px solid #E2E8F0', padding: '0 0.5rem', marginBottom: '1.25rem', borderRadius: 8 }}>
              <button
                type="button"
                onClick={() => setModalTab('content')}
                style={{
                  padding: '0.75rem 1.25rem',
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
                ✍️ Article Content &amp; Visual Blocks
              </button>
              <button
                type="button"
                onClick={() => setModalTab('seo')}
                style={{
                  padding: '0.75rem 1.25rem',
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
                🚀 SEO Engine &amp; Rich Snippets
              </button>
            </div>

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
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <label className="admin-label">Category</label>
                      <button type="button" onClick={() => setShowNewCat(!showNewCat)} style={{ background: 'none', border: 'none', color: '#01358b', fontSize: '0.74rem', fontWeight: 700, cursor: 'pointer' }}>
                        + New Category
                      </button>
                    </div>
                    {showNewCat ? (
                      <div style={{ display: 'flex', gap: '0.35rem' }}>
                        <input type="text" className="admin-input" placeholder="Category name..." value={newCatName} onChange={(e) => setNewCatName(e.target.value)} />
                        <button type="button" disabled={creatingCat} onClick={handleQuickCreateCategory} className="admin-btn admin-btn-primary admin-btn-sm">
                          Add
                        </button>
                      </div>
                    ) : (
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
                    )}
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
                      <option value="pending_review">Pending Review</option>
                      <option value="scheduled">Scheduled</option>
                      <option value="private">Private</option>
                      <option value="archived">Archived</option>
                    </select>
                  </div>

                  {status === 'scheduled' && (
                    <div className="admin-form-group">
                      <label className="admin-label">Publish Date &amp; Time *</label>
                      <input
                        type="datetime-local"
                        value={scheduledAt}
                        onChange={(e) => setScheduledAt(e.target.value)}
                        className="admin-input"
                      />
                    </div>
                  )}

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
                    <label className="admin-label">Author Profile</label>
                    <select
                      value={authorProfileId}
                      onChange={(e) => {
                        const id = e.target.value;
                        setAuthorProfileId(id);
                        const found = authors.find((a) => a.id === id);
                        if (found) setAuthorName(found.displayName);
                      }}
                      className="admin-select"
                    >
                      <option value="">Custom Name Below</option>
                      {authors.map((a) => (
                        <option key={a.id} value={a.id}>
                          {a.displayName} {a.designation ? `(${a.designation})` : ''}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="admin-form-group">
                    <label className="admin-label">Author Display Name</label>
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

                {/* Key Takeaways */}
                <div className="admin-form-group" style={{ marginTop: '1.25rem', marginBottom: '0.5rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.45rem' }}>
                    <label className="admin-label" style={{ fontSize: '0.92rem', fontWeight: 700, color: '#0F172A', margin: 0, display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                      <span style={{ color: '#01358b' }}>✓</span> Key Takeaways (Bullet Points)
                    </label>
                    <span style={{ fontSize: '0.78rem', color: '#64748B' }}>
                      One bullet point per line
                    </span>
                  </div>
                  <textarea
                    rows={4}
                    value={keyTakeaways}
                    onChange={(e) => setKeyTakeaways(e.target.value)}
                    className="admin-textarea"
                    placeholder="Enter each key takeaway on a new line, e.g.:&#10;Hostile vehicle mitigation requires certified crash-rated standards.&#10;Continuous duty cycle motors ensure sub-second opening times.&#10;Pan-India turnkey deployment with 24/7 maintenance SLA."
                    style={{ fontFamily: 'inherit', fontSize: '0.88rem', lineHeight: 1.6 }}
                  />
                  <div style={{ fontSize: '0.75rem', color: '#64748B', marginTop: '4px' }}>
                    These bullet points are showcased in the highlighted &quot;Key Takeaways&quot; callout box on the live article.
                  </div>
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
        }
        livePreviewContent={
          <BlogPostLivePreview
            title={title}
            slug={slug}
            excerpt={excerpt}
            content={content}
            contentHtml={content}
            contentJson={contentJson}
            keyTakeaways={keyTakeaways}
            featuredImage={featuredImage}
            authorName={authorName}
            readingTime={readingTime}
            categoryName={categories.find((c) => c.id === categoryId)?.name || 'Security & Access Automation'}
            tags={tagsInput.split(',').map((t) => t.trim()).filter(Boolean)}
            status={status}
            visualSections={visualSections}
          />
        }
      />
    </div>
  );
}
