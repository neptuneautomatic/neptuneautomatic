'use client';

import React, { useEffect, useState } from 'react';
import { adminFetch } from '@/lib/adminApi';
import SeoOptimizationPanel, { SeoFormData } from '@/components/seo/SeoOptimizationPanel';

export default function AdminCategoriesPage() {
  const [activeTab, setActiveTab] = useState<'product' | 'blog'>('product');
  const [productCats, setProductCats] = useState<any[]>([]);
  const [blogCats, setBlogCats] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<'create' | 'edit'>('create');
  const [modalTab, setModalTab] = useState<'details' | 'seo'>('details');
  const [currentId, setCurrentId] = useState<string | null>(null);

  // Form Fields
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [description, setDescription] = useState('');
  const [seoData, setSeoData] = useState<SeoFormData>({
    schemaType: 'BreadcrumbList',
    robotsIndex: true,
    robotsFollow: true,
  });

  const [submitting, setSubmitting] = useState(false);
  const [feedbackMsg, setFeedbackMsg] = useState('');

  const fetchAll = async () => {
    try {
      setLoading(true);
      const [resProd, resBlog] = await Promise.all([
        adminFetch('/api/product-categories/'),
        adminFetch('/api/categories/?type=blog'),
      ]);
      if (resProd.ok) {
        const d1 = await resProd.json();
        setProductCats(d1.categories || []);
      }
      if (resBlog.ok) {
        const d2 = await resBlog.json();
        setBlogCats(d2.categories || []);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAll();
  }, []);

  const openCreateModal = () => {
    setModalMode('create');
    setModalTab('details');
    setCurrentId(null);
    setName('');
    setSlug('');
    setDescription('');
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

  const openEditModal = (cat: any) => {
    setModalMode('edit');
    setModalTab('details');
    setCurrentId(cat.id);
    setName(cat.name);
    setSlug(cat.slug);
    setDescription(cat.description || '');

    const catUrl = activeTab === 'product' ? `/products/${cat.slug}/` : `/blog/category/${cat.slug}/`;
    setSeoData({
      title: `${cat.name} - Neptune Automatic`,
      description: cat.description || '',
      focusKeyword: '',
      canonicalUrl: `https://www.neptuneautomatic.com${catUrl}`,
      robotsIndex: true,
      robotsFollow: true,
      ogTitle: cat.name,
      ogDescription: cat.description || '',
      ogImage: cat.heroImage || '/assets/images/logo.png',
      schemaType: 'BreadcrumbList',
      schemaJson: '',
    });
    setIsModalOpen(true);
    setFeedbackMsg('');
  };

  const handleNameChange = (val: string) => {
    setName(val);
    if (modalMode === 'create' && !slug) {
      setSlug(
        val
          .toLowerCase()
          .replace(/[^\w\s-]/g, '')
          .replace(/\s+/g, '-')
      );
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setFeedbackMsg('');

    try {
      const endpoint = activeTab === 'product' ? '/api/product-categories/' : '/api/categories/';
      const url = modalMode === 'create' ? endpoint : `${endpoint}?id=${currentId}`;
      const method = modalMode === 'create' ? 'POST' : 'PUT';

      const payload = {
        id: currentId,
        name,
        slug,
        description,
        ...(activeTab === 'blog' ? { type: 'blog' } : {}),
        seo: seoData,
      };

      const res = await adminFetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to save category');
      }

      setFeedbackMsg(`Category saved successfully!`);
      setTimeout(() => {
        setIsModalOpen(false);
        fetchAll();
      }, 700);
    } catch (err: any) {
      setFeedbackMsg(err.message || 'Error occurred');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string, catName: string) => {
    if (!confirm(`Are you sure you want to delete category "${catName}"?`)) return;

    try {
      const endpoint = activeTab === 'product' ? `/api/product-categories/?id=${id}` : `/api/categories/?id=${id}`;
      const res = await adminFetch(endpoint, { method: 'DELETE' });
      if (res.ok) {
        fetchAll();
      } else {
        const data = await res.json();
        alert(data.error || 'Failed to delete category');
      }
    } catch {
      alert('Network error while deleting category');
    }
  };

  const currentList = activeTab === 'product' ? productCats : blogCats;

  return (
    <div>
      {/* Header Bar */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h2 style={{ fontSize: '1.45rem', fontWeight: 800, color: '#111827', margin: 0 }}>
            Categories &amp; Taxonomies CMS
          </h2>
          <p style={{ fontSize: '0.85rem', color: '#6B7280', margin: '2px 0 0 0' }}>
            Organize products and articles with structured taxonomy classifications and search engine metadata.
          </p>
        </div>
        <button onClick={openCreateModal} className="admin-btn admin-btn-primary">
          + Add {activeTab === 'product' ? 'Product' : 'Blog'} Category
        </button>
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1.5rem', borderBottom: '1px solid #E5E7EB', paddingBottom: '0.5rem' }}>
        <button
          onClick={() => setActiveTab('product')}
          style={{
            padding: '0.5rem 1rem',
            border: 'none',
            background: 'none',
            fontSize: '0.9rem',
            fontWeight: activeTab === 'product' ? 700 : 500,
            color: activeTab === 'product' ? '#01358b' : '#6B7280',
            borderBottom: activeTab === 'product' ? '2px solid #01358b' : '2px solid transparent',
            cursor: 'pointer',
          }}
        >
          Product Categories ({productCats.length})
        </button>
        <button
          onClick={() => setActiveTab('blog')}
          style={{
            padding: '0.5rem 1rem',
            border: 'none',
            background: 'none',
            fontSize: '0.9rem',
            fontWeight: activeTab === 'blog' ? 700 : 500,
            color: activeTab === 'blog' ? '#01358b' : '#6B7280',
            borderBottom: activeTab === 'blog' ? '2px solid #01358b' : '2px solid transparent',
            cursor: 'pointer',
          }}
        >
          Blog Categories ({blogCats.length})
        </button>
      </div>

      {/* Table */}
      <div className="admin-table-container">
        <table className="admin-table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Slug</th>
              <th>Description</th>
              <th>Linked Items</th>
              <th style={{ textAlign: 'right' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={5} style={{ textAlign: 'center', padding: '3rem', color: '#6B7280' }}>
                  Loading categories...
                </td>
              </tr>
            ) : currentList.length === 0 ? (
              <tr>
                <td colSpan={5} style={{ textAlign: 'center', padding: '3rem', color: '#9CA3AF' }}>
                  No categories in this section yet.
                </td>
              </tr>
            ) : (
              currentList.map((cat) => (
                <tr key={cat.id}>
                  <td style={{ fontWeight: 600, color: '#111827' }}>{cat.name}</td>
                  <td style={{ fontSize: '0.8rem', color: '#6B7280', fontFamily: 'monospace' }}>
                    /{cat.slug}
                  </td>
                  <td style={{ fontSize: '0.82rem', color: '#4B5563', maxWidth: '300px' }}>
                    {cat.description || '—'}
                  </td>
                  <td>
                    <span className="admin-badge admin-badge-primary">
                      {activeTab === 'product' ? `${cat.productCount ?? 0} Products` : `${cat._count?.posts ?? 0} Posts`}
                    </span>
                  </td>
                  <td style={{ textAlign: 'right' }}>
                    <div style={{ display: 'inline-flex', gap: '0.4rem' }}>
                      <button
                        onClick={() => openEditModal(cat)}
                        className="admin-btn admin-btn-secondary admin-btn-sm"
                      >
                        Edit &amp; SEO
                      </button>
                      <button
                        onClick={() => handleDelete(cat.id, cat.name)}
                        className="admin-btn admin-btn-danger admin-btn-sm"
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Modal */}
      {isModalOpen && (
        <div className="admin-modal-overlay">
          <div className="admin-modal-card" style={{ maxWidth: '1000px', width: '95vw', maxHeight: '92vh', display: 'flex', flexDirection: 'column' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '1.25rem 1.5rem', borderBottom: '1px solid #E5E7EB', flexShrink: 0 }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 800, color: '#111827' }}>
                  {modalMode === 'create' ? `Add ${activeTab === 'product' ? 'Product' : 'Blog'} Category` : `Edit: ${name}`}
                </h3>
                <div style={{ fontSize: '0.78rem', color: '#6B7280', marginTop: '0.2rem' }}>
                  Taxonomy Metadata &amp; Google Structured Breadcrumb Markup
                </div>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: '1.35rem', color: '#9CA3AF' }}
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
                🏷️ Category Details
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

            <div style={{ padding: '1.5rem', overflowY: 'auto', flex: 1 }}>
              {feedbackMsg && (
                <div style={{
                  padding: '0.75rem 1rem',
                  borderRadius: 8,
                  marginBottom: '1rem',
                  fontSize: '0.85rem',
                  backgroundColor: feedbackMsg.includes('success') ? '#DCFCE7' : '#FEE2E2',
                  color: feedbackMsg.includes('success') ? '#15803D' : '#B91C1C',
                }}>
                  {feedbackMsg}
                </div>
              )}

              {modalTab === 'details' && (
                <div>
                  <div className="admin-form-group">
                    <label className="admin-label">Category Name *</label>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => handleNameChange(e.target.value)}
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
                    />
                  </div>

                  <div className="admin-form-group">
                    <label className="admin-label">Description (SEO Content)</label>
                    <textarea
                      rows={5}
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      className="admin-textarea"
                      placeholder="Description displayed on category archives and search results..."
                    />
                  </div>
                </div>
              )}

              {modalTab === 'seo' && (
                <div>
                  <SeoOptimizationPanel
                    entityType={activeTab === 'product' ? 'product_category' : 'blog_category'}
                    entityTitle={name}
                    entitySlug={slug}
                    contentHtml={description}
                    initialSeo={seoData}
                    onChange={(newSeo) => setSeoData(newSeo)}
                  />
                </div>
              )}
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '1rem 1.5rem', borderTop: '1px solid #E5E7EB', backgroundColor: '#F8FAFC', flexShrink: 0 }}>
              <div style={{ fontSize: '0.78rem', color: '#64748B' }}>
                Editing {activeTab === 'product' ? 'product' : 'blog'} category: <strong>/{slug || 'slug'}</strong>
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
                  onClick={handleSave}
                  disabled={submitting}
                  className="admin-btn admin-btn-primary"
                >
                  {submitting ? 'Saving...' : 'Save Category'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
