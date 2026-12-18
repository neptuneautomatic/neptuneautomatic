'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { adminFetch } from '@/lib/adminApi';
import SeoOptimizationPanel, { SeoFormData } from '@/components/seo/SeoOptimizationPanel';
import FullScreenStudioModal from '@/components/admin/studio/FullScreenStudioModal';
import ProductLivePreview from '@/components/admin/studio/ProductLivePreview';
import CustomFieldsRenderer from '@/components/admin/CustomFieldsRenderer';
import { PageSection } from '@/components/admin/visual-builder/builderTypes';

interface ProductItem {
  id: string;
  name: string;
  slug: string;
  modelCode?: string | null;
  modelNumber?: string | null;
  shortDesc?: string | null;
  description?: string | null;
  image?: string | null;
  images?: string[];
  status: string;
  featured?: boolean;
  isFeatured?: boolean;
  specs?: { key: string; value: string }[];
  specifications?: any;
  features?: any;
  category?: { id: string; name: string; slug: string } | null;
  categorySlug?: string;
  updatedAt: string;
}

export default function AdminProductsPage() {
  const [products, setProducts] = useState<ProductItem[]>([]);
  const [stats, setStats] = useState<any>({});
  const [categories, setCategories] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [missingFilter, setMissingFilter] = useState<'' | 'images' | 'seo'>('');

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<'create' | 'edit'>('create');
  const [modalTab, setModalTab] = useState<'details' | 'extended' | 'seo'>('details');
  const [currentId, setCurrentId] = useState<string | null>(null);

  // Form Fields
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [modelNumber, setModelNumber] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [image, setImage] = useState('');
  const [galleryText, setGalleryText] = useState('');
  const [status, setStatus] = useState('published');
  const [scheduledAt, setScheduledAt] = useState('');
  const [isFeatured, setIsFeatured] = useState(false);
  const [shortDesc, setShortDesc] = useState('');
  const [description, setDescription] = useState('');
  const [specsText, setSpecsText] = useState('');
  const [featuresText, setFeaturesText] = useState('');
  const [benefitsText, setBenefitsText] = useState('');
  const [applicationsText, setApplicationsText] = useState('');
  const [operatingInfo, setOperatingInfo] = useState('');
  const [datasheetUrl, setDatasheetUrl] = useState('');
  const [brochureUrl, setBrochureUrl] = useState('');
  const [manualUrl, setManualUrl] = useState('');
  const [installGuideUrl, setInstallGuideUrl] = useState('');
  const [enquiryButtonText, setEnquiryButtonText] = useState('Enquire Now');
  const [enquiryButtonUrl, setEnquiryButtonUrl] = useState('');
  const [customFields, setCustomFields] = useState<Record<string, any>>({});
  const [bulkReassignCategoryId, setBulkReassignCategoryId] = useState('');
  const [visualSections, setVisualSections] = useState<PageSection[]>([]);

  // SEO State
  const [seoData, setSeoData] = useState<SeoFormData>({
    schemaType: 'Product',
    robotsIndex: true,
    robotsFollow: true,
  });

  const [submitting, setSubmitting] = useState(false);
  const [feedbackMsg, setFeedbackMsg] = useState('');

  // Multi-Selection State & Bulk Actions
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkProcessing, setBulkProcessing] = useState(false);

  const fetchProducts = async () => {
    try {
      const params = new URLSearchParams({ limit: '250' });
      if (missingFilter) params.set('missing', missingFilter);
      if (statusFilter !== 'all') params.set('status', statusFilter);
      const res = await adminFetch(`/api/products/?${params.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setProducts(data.products || []);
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
      const res = await adminFetch('/api/product-categories/');
      if (res.ok) {
        const data = await res.json();
        setCategories(data.categories || []);
      }
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => {
    fetchProducts();
  }, [statusFilter, missingFilter]);

  useEffect(() => {
    fetchCategories();
  }, []);

  const openCreateModal = () => {
    setModalMode('create');
    setModalTab('details');
    setCurrentId(null);
    setName('');
    setSlug('');
    setModelNumber('');
    setCategoryId(categories.length > 0 ? categories[0].id : '');
    setImage('/assets/images/products/product-1.jpg');
    setGalleryText('');
    setStatus('published');
    setScheduledAt('');
    setIsFeatured(false);
    setShortDesc('');
    setDescription('');
    setSpecsText('Wash Cycle Time: 30-45 sec\nRecirculation Rate: 95%\nPower: 415V 50Hz\nOperating Pressure: 4-6 Bar');
    setFeaturesText('Heavy-duty hot-dip galvanized steel chassis\nFully automated optical sensor activation\nIntegrated sediment sludge removal conveyor');
    setBenefitsText('');
    setApplicationsText('');
    setOperatingInfo('');
    setDatasheetUrl('');
    setBrochureUrl('');
    setManualUrl('');
    setInstallGuideUrl('');
    setEnquiryButtonText('Enquire Now');
    setEnquiryButtonUrl('');
    setCustomFields({});
    setVisualSections([]);
    setSeoData({
      title: '',
      description: '',
      focusKeyword: '',
      canonicalUrl: '',
      robotsIndex: true,
      robotsFollow: true,
      ogTitle: '',
      ogDescription: '',
      ogImage: '/assets/images/products/product-1.jpg',
      schemaType: 'Product',
      schemaJson: '',
    });
    setIsModalOpen(true);
    setFeedbackMsg('');
  };

  const openEditModal = async (prod: ProductItem) => {
    setModalMode('edit');
    setModalTab('details');
    setCurrentId(prod.id);
    setName(prod.name);
    setSlug(prod.slug);
    setModelNumber(prod.modelCode || prod.modelNumber || '');
    setCategoryId(prod.category?.id || '');
    const firstImg = (Array.isArray(prod.images) && prod.images[0]) || prod.image || '';
    setImage(firstImg);
    setGalleryText(Array.isArray(prod.images) ? prod.images.join('\n') : firstImg);
    setStatus(prod.status);
    setScheduledAt('');
    setIsFeatured(Boolean(prod.featured ?? prod.isFeatured));
    setShortDesc(prod.shortDesc || '');
    setDescription(prod.description || '');
    setBenefitsText(Array.isArray((prod as any).benefits) ? (prod as any).benefits.join('\n') : '');
    setApplicationsText(Array.isArray((prod as any).applications) ? (prod as any).applications.join('\n') : '');
    setOperatingInfo((prod as any).operatingInfo || '');
    const dls: any[] = Array.isArray((prod as any).downloads) ? (prod as any).downloads : [];
    setDatasheetUrl((prod as any).datasheetUrl || dls.find((d) => d.type === 'datasheet')?.url || '');
    setBrochureUrl((prod as any).brochureUrl || dls.find((d) => d.type === 'brochure')?.url || '');
    setManualUrl(dls.find((d) => d.type === 'manual')?.url || '');
    setInstallGuideUrl(dls.find((d) => d.type === 'installation')?.url || '');
    setEnquiryButtonText((prod as any).enquiryConfig?.buttonText || 'Enquire Now');
    setEnquiryButtonUrl((prod as any).enquiryConfig?.buttonUrl || '');
    setCustomFields((prod as any).customFields || {});

    // Format specifications (supports both API `specs` array and `specifications` map)
    let formattedSpecs = '';
    if (Array.isArray(prod.specs) && prod.specs.length > 0) {
      formattedSpecs = prod.specs
        .map((s) => `${s.key}: ${s.value}`)
        .join('\n');
    } else if (prod.specifications) {
      if (typeof prod.specifications === 'object') {
        formattedSpecs = Object.entries(prod.specifications)
          .map(([k, v]) => `${k}: ${v}`)
          .join('\n');
      } else {
        formattedSpecs = String(prod.specifications);
      }
    }
    setSpecsText(formattedSpecs);

    // Format features
    let formattedFeatures = '';
    if (Array.isArray(prod.features)) {
      formattedFeatures = prod.features.join('\n');
    } else if (typeof prod.features === 'string') {
      try {
        const parsed = JSON.parse(prod.features);
        formattedFeatures = Array.isArray(parsed) ? parsed.join('\n') : prod.features;
      } catch {
        formattedFeatures = prod.features;
      }
    }
    setFeaturesText(formattedFeatures);
    setVisualSections([]);

    // Default SEO based on product
    const initialCategorySlug = prod.category?.slug || prod.categorySlug || 'products';
    setSeoData({
      title: `${prod.name} - Neptune Automatic`,
      description: prod.shortDesc || '',
      focusKeyword: '',
      canonicalUrl: `https://www.neptuneautomatic.com/products/${initialCategorySlug}/${prod.slug}/`,
      robotsIndex: true,
      robotsFollow: true,
      ogTitle: prod.name,
      ogDescription: prod.shortDesc || '',
      ogImage: prod.image || '',
      schemaType: 'Product',
      schemaJson: '',
    });
    setIsModalOpen(true);
    setFeedbackMsg('');

    // Fetch full product with SEO
    try {
      const res = await adminFetch(`/api/products/${prod.id}/`);
      if (res.ok) {
        const fullData = await res.json();
        if (fullData.seo) {
          setSeoData({
            title: fullData.seo.title || `${prod.name} - Neptune Automatic`,
            description: fullData.seo.description || prod.shortDesc || '',
            focusKeyword: fullData.seo.focusKeyword || '',
            canonicalUrl: fullData.seo.canonicalUrl || `https://www.neptuneautomatic.com/products/${initialCategorySlug}/${prod.slug}/`,
            robotsIndex: fullData.seo.robotsIndex !== false,
            robotsFollow: fullData.seo.robotsFollow !== false,
            ogTitle: fullData.seo.ogTitle || prod.name,
            ogDescription: fullData.seo.ogDescription || prod.shortDesc || '',
            ogImage: fullData.seo.ogImage || prod.image || '',
            schemaType: fullData.seo.schemaType || 'Product',
            schemaJson: fullData.seo.schemaJson || '',
          });
        }
      }
    } catch (e) {
      console.error('Could not fetch extra product details:', e);
    }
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

  const handleSaveProduct = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setSubmitting(true);
    setFeedbackMsg('');

    try {
      // Parse specifications from key: value
      const specsObj: Record<string, string> = {};
      specsText.split('\n').forEach(line => {
        const parts = line.split(':');
        if (parts.length >= 2) {
          const key = parts[0].trim();
          const val = parts.slice(1).join(':').trim();
          if (key) specsObj[key] = val;
        }
      });

      // Parse features & gallery
      const featuresArr = featuresText
        .split('\n')
        .map(f => f.trim())
        .filter(Boolean);

      const galleryArr = galleryText
        .split('\n')
        .map((u) => u.trim())
        .filter(Boolean);
      const mergedImages = galleryArr.length > 0 ? galleryArr : image ? [image] : [];

      const downloadsArr = [
        datasheetUrl.trim() ? { label: 'Technical Datasheet', type: 'datasheet', url: datasheetUrl.trim() } : null,
        brochureUrl.trim() ? { label: 'Product Brochure', type: 'brochure', url: brochureUrl.trim() } : null,
        manualUrl.trim() ? { label: 'Product User Manual', type: 'manual', url: manualUrl.trim() } : null,
        installGuideUrl.trim() ? { label: 'Installation Guide', type: 'installation', url: installGuideUrl.trim() } : null,
      ].filter(Boolean);

      const payload = {
        name,
        slug,
        modelNumber,
        categoryId: categoryId || null,
        image: mergedImages[0] || image,
        images: mergedImages,
        status,
        scheduledAt: status === 'scheduled' ? scheduledAt : null,
        isFeatured,
        shortDesc,
        description,
        specifications: specsObj,
        features: featuresArr,
        benefits: benefitsText.split('\n').map((s) => s.trim()).filter(Boolean),
        applications: applicationsText.split('\n').map((s) => s.trim()).filter(Boolean),
        operatingInfo,
        datasheetUrl: datasheetUrl.trim() || null,
        brochureUrl: brochureUrl.trim() || null,
        downloads: downloadsArr,
        enquiryConfig: {
          buttonText: enquiryButtonText || 'Enquire Now',
          buttonUrl: enquiryButtonUrl.trim() || undefined,
        },
        customFields,
        seo: seoData,
      };

      const url = modalMode === 'create' ? '/api/products/' : `/api/products/${currentId}/`;
      const method = modalMode === 'create' ? 'POST' : 'PUT';

      const res = await adminFetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to save product');
      }

      setFeedbackMsg(`Product ${modalMode === 'create' ? 'created' : 'saved'} successfully!`);
      setTimeout(() => {
        setIsModalOpen(false);
        fetchProducts();
      }, 700);
    } catch (err: any) {
      setFeedbackMsg(err.message || 'Error occurred');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: string, prodName: string) => {
    if (!confirm(`Are you sure you want to delete "${prodName}" from catalog?`)) return;

    try {
      const res = await adminFetch(`/api/products/${id}/`, { method: 'DELETE' });
      if (res.ok) {
        fetchProducts();
      } else {
        const data = await res.json();
        alert(data.error || 'Failed to delete product');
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

  const handleSelectAll = (visibleRows: ProductItem[]) => {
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
          adminFetch(`/api/products/${id}/`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ status: newStatus }),
          })
        )
      );
      await fetchProducts();
      setSelectedIds([]);
    } catch {
      alert('Error updating products');
    } finally {
      setBulkProcessing(false);
    }
  };

  const handleBulkDelete = async () => {
    if (selectedIds.length === 0) return;
    if (!confirm(`Are you sure you want to permanently delete all ${selectedIds.length} selected products?`)) return;
    setBulkProcessing(true);
    try {
      await Promise.all(
        selectedIds.map((id) => adminFetch(`/api/products/${id}/`, { method: 'DELETE' }))
      );
      await fetchProducts();
      setSelectedIds([]);
    } catch {
      alert('Error deleting products');
    } finally {
      setBulkProcessing(false);
    }
  };

  const filteredProducts = products.filter(p => {
    if (categoryFilter !== 'all' && p.category?.slug !== categoryFilter) return false;
    if (search) {
      const q = search.toLowerCase();
      return (
        p.name.toLowerCase().includes(q) ||
        p.slug.toLowerCase().includes(q) ||
        ((p.modelCode || p.modelNumber) && (p.modelCode || p.modelNumber)!.toLowerCase().includes(q))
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
            Products &amp; Hardware Catalog CMS
          </h2>
          <p style={{ fontSize: '0.88rem', color: '#6B7280', margin: 0 }}>
            Manage industrial automation, boom barriers, tire killers, parking management systems, and configure Google Rich Snippet product schemas.
          </p>
        </div>
        <button onClick={openCreateModal} className="admin-btn admin-btn-primary">
          + Add New Product
        </button>
      </div>

      {/* Product Health Dashboard Cards (Module 3.1) */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '0.75rem', marginBottom: '1.25rem' }}>
        {[
          { label: 'Total Products', val: stats.total ?? products.length, filter: () => { setStatusFilter('all'); setMissingFilter(''); }, active: statusFilter === 'all' && !missingFilter, color: '#01358b' },
          { label: 'Published', val: stats.published ?? 0, filter: () => { setStatusFilter('published'); setMissingFilter(''); }, active: statusFilter === 'published', color: '#15803D' },
          { label: 'Drafts', val: stats.draft ?? 0, filter: () => { setStatusFilter('draft'); setMissingFilter(''); }, active: statusFilter === 'draft', color: '#D97706' },
          { label: 'Missing Images', val: stats.missingImages ?? 0, filter: () => setMissingFilter((m) => m === 'images' ? '' : 'images'), active: missingFilter === 'images', color: '#DC2626' },
          { label: 'Missing SEO', val: stats.missingSeo ?? 0, filter: () => setMissingFilter((m) => m === 'seo' ? '' : 'seo'), active: missingFilter === 'seo', color: '#EA580C' },
        ].map((c) => (
          <button
            key={c.label}
            type="button"
            onClick={c.filter}
            className="admin-card"
            style={{
              padding: '0.85rem 1rem',
              textAlign: 'left',
              cursor: 'pointer',
              borderColor: c.active ? c.color : undefined,
              boxShadow: c.active ? `0 0 0 2px ${c.color}` : undefined,
            }}
          >
            <div style={{ fontSize: '0.72rem', fontWeight: 700, color: '#64748B', textTransform: 'uppercase' }}>{c.label}</div>
            <div style={{ fontSize: '1.35rem', fontWeight: 800, color: c.color, marginTop: 2 }}>{c.val}</div>
          </button>
        ))}
      </div>

      {/* Filter / Search Bar */}
      <div className="admin-card" style={{ marginBottom: '1.5rem', padding: '1rem 1.25rem' }}>
        <div style={{ display: 'flex', gap: '1rem', alignItems: 'center', flexWrap: 'wrap' }}>
          <div style={{ flex: 1, minWidth: '240px' }}>
            <input
              type="text"
              placeholder="Search products by model, name, or slug..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="admin-input"
            />
          </div>
          <div style={{ minWidth: '180px' }}>
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="admin-select"
            >
              <option value="all">All Product Categories</option>
              {categories.map((c) => (
                <option key={c.id} value={c.slug}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          <div style={{ minWidth: '150px' }}>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="admin-select"
            >
              <option value="all">All Statuses</option>
              <option value="published">Published</option>
              <option value="draft">Draft</option>
              <option value="pending_review">Pending Review</option>
              <option value="scheduled">Scheduled</option>
              <option value="archived">Archived</option>
              <option value="trash">Trash</option>
            </select>
          </div>
          <button type="button" onClick={fetchProducts} className="admin-btn admin-btn-secondary admin-btn-sm">
            Refresh
          </button>
        </div>
      </div>

      {/* Bulk Action Ribbon Bar (When 1+ products selected) */}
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
              ✓ {selectedIds.length} Product{selectedIds.length === 1 ? '' : 's'} Selected
            </span>
            <span style={{ fontSize: '0.78rem', color: '#94A3B8' }}>
              of {filteredProducts.length} visible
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
            <select
              value={bulkReassignCategoryId}
              onChange={(e) => setBulkReassignCategoryId(e.target.value)}
              className="admin-select"
              style={{ width: 'auto', fontSize: '0.76rem', backgroundColor: '#1E293B', color: '#F8FAFC', borderColor: '#334155' }}
            >
              <option value="">Reassign Category...</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
            {bulkReassignCategoryId && (
              <button
                type="button"
                onClick={async () => {
                  await adminFetch('/api/products/', {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ bulkIds: selectedIds, bulkAction: 'reassign_category', targetCategoryId: bulkReassignCategoryId }),
                  });
                  setSelectedIds([]);
                  fetchProducts();
                }}
                style={{ backgroundColor: '#0284C7', color: '#fff', border: 'none', padding: '0.35rem 0.65rem', borderRadius: 6, fontSize: '0.75rem', fontWeight: 700, cursor: 'pointer' }}
              >
                Move
              </button>
            )}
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

      {/* Products Table */}
      <div className="admin-table-container">
        <table className="admin-table">
          <thead>
            <tr>
              <th style={{ width: '42px', textAlign: 'center', padding: '0.5rem 0.4rem' }}>
                <input
                  type="checkbox"
                  checked={filteredProducts.length > 0 && selectedIds.length === filteredProducts.length}
                  onChange={() => handleSelectAll(filteredProducts)}
                  style={{ width: 16, height: 16, cursor: 'pointer', accentColor: '#01358b' }}
                />
              </th>
              <th style={{ width: '38%' }}>Product Name</th>
              <th>Category</th>
              <th>Model Code</th>
              <th>Status</th>
              <th>Updated</th>
              <th style={{ textAlign: 'right' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={7} style={{ textAlign: 'center', padding: '3rem', color: '#6B7280' }}>
                  Loading catalog...
                </td>
              </tr>
            ) : filteredProducts.length === 0 ? (
              <tr>
                <td colSpan={7} style={{ textAlign: 'center', padding: '3rem', color: '#9CA3AF' }}>
                  No products found.
                </td>
              </tr>
            ) : (
              filteredProducts.map((prod) => {
                const isSelected = selectedIds.includes(prod.id);
                return (
                  <tr
                    key={prod.id}
                    style={{
                      backgroundColor: isSelected ? '#EFF6FF' : undefined,
                    }}
                  >
                    <td style={{ textAlign: 'center', padding: '0.4rem', backgroundColor: isSelected ? '#DBEAFE' : undefined }}>
                      <input
                        type="checkbox"
                        checked={isSelected}
                        onChange={() => handleToggleSelect(prod.id)}
                        style={{ width: 16, height: 16, cursor: 'pointer', accentColor: '#01358b' }}
                      />
                    </td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
                        {(prod.images?.[0] || prod.image) ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={prod.images?.[0] || prod.image || ''}
                            alt={prod.name}
                            style={{ width: 44, height: 44, objectFit: 'cover', borderRadius: 6, flexShrink: 0 }}
                          />
                        ) : (
                          <div style={{ width: 44, height: 44, backgroundColor: '#E5E7EB', borderRadius: 6, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.75rem', color: '#9CA3AF', flexShrink: 0 }}>
                            IMG
                          </div>
                        )}
                        <div>
                          <div style={{ fontWeight: 600, color: '#111827', fontSize: '0.9rem' }}>
                            {prod.name}
                          </div>
                          <div style={{ fontSize: '0.75rem', color: '#6B7280' }}>
                            /products/{prod.category?.slug || prod.categorySlug || 'solutions'}/{prod.slug}
                          </div>
                        </div>
                      </div>
                    </td>
                  <td>
                    {prod.category ? (
                      <span className="admin-badge admin-badge-primary">
                        {prod.category.name}
                      </span>
                    ) : (
                      <span style={{ color: '#9CA3AF', fontSize: '0.75rem' }}>Uncategorized</span>
                    )}
                  </td>
                  <td style={{ fontSize: '0.82rem', fontFamily: 'monospace', color: '#374151' }}>
                    {prod.modelCode || prod.modelNumber || '—'}
                  </td>
                  <td>
                    <span
                      style={{
                        padding: '0.2rem 0.6rem',
                        borderRadius: '9999px',
                        fontSize: '0.75rem',
                        fontWeight: 600,
                        backgroundColor: prod.status === 'published' ? '#DCFCE7' : '#FEF3C7',
                        color: prod.status === 'published' ? '#15803D' : '#D97706',
                      }}
                    >
                      {prod.status}
                    </span>
                  </td>
                  <td style={{ fontSize: '0.78rem', color: '#6B7280' }}>
                    {new Date(prod.updatedAt).toLocaleDateString()}
                  </td>
                  <td style={{ textAlign: 'right' }}>
                    <div style={{ display: 'inline-flex', gap: '0.4rem' }}>
                      <button
                        onClick={() => openEditModal(prod)}
                        className="admin-btn admin-btn-secondary admin-btn-sm"
                        title="Edit Product"
                      >
                        Edit
                      </button>
                      <a
                        href={`/products/${prod.category?.slug || 'access-automation'}/${prod.slug}/`}
                        target="_blank"
                        rel="noreferrer"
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
                        title="Open exact live product page in a different window"
                      >
                        <span>👁️ Preview ↗</span>
                      </a>
                      <button
                        onClick={() => handleDelete(prod.id, prod.name)}
                        className="admin-btn admin-btn-danger admin-btn-sm"
                        title="Delete Product"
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

      {/* Full-Screen Live Studio Modal (Product Specs/Overview + Realtime Live Sync) */}
      <FullScreenStudioModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={name || (modalMode === 'create' ? 'Add New Product to Catalog' : 'Edit Product')}
        slug={slug}
        entityType="product"
        liveUrl={`/products/${categories.find(c => c.id === categoryId)?.slug || 'access-automation'}/${slug}/`}
        onSave={() => handleSaveProduct()}
        saving={submitting}
        saveMessage={feedbackMsg}
        editorContent={
          <div>
            {/* Modal Tab Switcher */}
            <div style={{ display: 'flex', backgroundColor: '#F8FAFC', borderBottom: '1px solid #E2E8F0', padding: '0 0.5rem', marginBottom: '1.25rem', borderRadius: 8 }}>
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
                🛠️ Hardware Specifications &amp; Overview
              </button>
              <button
                type="button"
                onClick={() => setModalTab('extended')}
                style={{
                  padding: '0.85rem 1.25rem',
                  fontSize: '0.88rem',
                  fontWeight: modalTab === 'extended' ? 800 : 500,
                  color: modalTab === 'extended' ? '#01358b' : '#64748B',
                  border: 'none',
                  borderBottom: modalTab === 'extended' ? '2px solid #01358b' : '2px solid transparent',
                  backgroundColor: 'transparent',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.45rem',
                }}
              >
                📄 Benefits, Downloads &amp; Enquiry CTA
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

            {/* TAB 1: PRODUCT DETAILS */}
            {modalTab === 'details' && (
              <div>
                <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
                  <div className="admin-form-group">
                    <label className="admin-label">Product Name *</label>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => handleNameChange(e.target.value)}
                      className="admin-input"
                      placeholder="e.g. Automatic Wheel Washing System - Drive Thru"
                    />
                  </div>

                  <div className="admin-form-group">
                    <label className="admin-label">Model Number</label>
                    <input
                      type="text"
                      value={modelNumber}
                      onChange={(e) => setModelNumber(e.target.value)}
                      className="admin-input"
                      placeholder="e.g. NAPL-WW-800"
                    />
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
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
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
                  <div className="admin-form-group">
                    <label className="admin-label">Image URL</label>
                    <input
                      type="text"
                      value={image}
                      onChange={(e) => setImage(e.target.value)}
                      className="admin-input"
                      placeholder="/assets/images/products/..."
                    />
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
                    <label className="admin-label">Featured Product</label>
                    <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginTop: '0.65rem', cursor: 'pointer', fontSize: '0.85rem' }}>
                      <input
                        type="checkbox"
                        checked={isFeatured}
                        onChange={(e) => setIsFeatured(e.target.checked)}
                        style={{ width: 16, height: 16 }}
                      />
                      Display on Homepage
                    </label>
                  </div>
                </div>

                <div className="admin-form-group" style={{ marginBottom: '1rem' }}>
                  <label className="admin-label">Short Summary</label>
                  <input
                    type="text"
                    value={shortDesc}
                    onChange={(e) => setShortDesc(e.target.value)}
                    className="admin-input"
                    placeholder="One sentence overview for catalog cards and search engine snippets..."
                  />
                </div>

                {/* Specifications Key-Value Block */}
                <div className="admin-form-group" style={{ marginBottom: '1rem' }}>
                  <label className="admin-label">Technical Specifications (One per line: Key: Value)</label>
                  <textarea
                    rows={4}
                    value={specsText}
                    onChange={(e) => setSpecsText(e.target.value)}
                    className="admin-textarea"
                    placeholder="Wash Cycle: 30-45 sec&#10;Water Recirculation: 95%&#10;Power Supply: 415V 3-Phase&#10;Chassis: Hot-Dip Galvanized"
                  />
                </div>

                {/* Key Features Block */}
                <div className="admin-form-group" style={{ marginBottom: '1rem' }}>
                  <label className="admin-label">Key Features / Fast Facts (One per line)</label>
                  <textarea
                    rows={4}
                    value={featuresText}
                    onChange={(e) => setFeaturesText(e.target.value)}
                    className="admin-textarea"
                    placeholder="Optical sensor activation&#10;Automatic sludge conveyor&#10;Energy efficient high-pressure pumps"
                  />
                </div>

                <div className="admin-form-group">
                  <label className="admin-label">Full Product Description</label>
                  <textarea
                    rows={6}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    className="admin-textarea"
                    placeholder="Detailed technical description, application sectors, engineering standards..."
                  />
                </div>
              </div>
            )}

            {/* TAB 2: BENEFITS, APPLICATIONS, DOWNLOADS, ENQUIRY CTA & CUSTOM FIELDS */}
            {modalTab === 'extended' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                <div>
                  <label className="admin-label">Gallery Image URLs (One per line)</label>
                  <textarea rows={3} value={galleryText} onChange={(e) => setGalleryText(e.target.value)} className="admin-textarea" placeholder="/assets/images/products/view-1.jpg&#10;/assets/images/products/view-2.jpg" />
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div>
                    <label className="admin-label">Product Benefits (One per line)</label>
                    <textarea rows={4} value={benefitsText} onChange={(e) => setBenefitsText(e.target.value)} className="admin-textarea" placeholder="Reduces vehicle entry bottlenecks&#10;Lowers gate power consumption by 40%" />
                  </div>
                  <div>
                    <label className="admin-label">Applications / Industries (One per line)</label>
                    <textarea rows={4} value={applicationsText} onChange={(e) => setApplicationsText(e.target.value)} className="admin-textarea" placeholder="IT Parks &amp; Corporate Towers&#10;NHAI Toll Plazas&#10;Defense Perimeters" />
                  </div>
                </div>
                <div>
                  <label className="admin-label">Operating &amp; Environmental Information</label>
                  <textarea rows={3} value={operatingInfo} onChange={(e) => setOperatingInfo(e.target.value)} className="admin-textarea" placeholder="Operating Temp: -20C to +55C, IP65 Protection..." />
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.85rem' }}>
                  <div>
                    <label className="admin-label">Datasheet PDF URL</label>
                    <input type="text" value={datasheetUrl} onChange={(e) => setDatasheetUrl(e.target.value)} className="admin-input" placeholder="/assets/uploads/datasheet.pdf" />
                  </div>
                  <div>
                    <label className="admin-label">Product Brochure URL</label>
                    <input type="text" value={brochureUrl} onChange={(e) => setBrochureUrl(e.target.value)} className="admin-input" placeholder="/assets/uploads/brochure.pdf" />
                  </div>
                  <div>
                    <label className="admin-label">User Manual PDF URL</label>
                    <input type="text" value={manualUrl} onChange={(e) => setManualUrl(e.target.value)} className="admin-input" />
                  </div>
                  <div>
                    <label className="admin-label">Installation Guide URL</label>
                    <input type="text" value={installGuideUrl} onChange={(e) => setInstallGuideUrl(e.target.value)} className="admin-input" />
                  </div>
                  <div>
                    <label className="admin-label">Enquiry CTA Button Text</label>
                    <input type="text" value={enquiryButtonText} onChange={(e) => setEnquiryButtonText(e.target.value)} className="admin-input" />
                  </div>
                  <div>
                    <label className="admin-label">Custom Enquiry Target URL (optional)</label>
                    <input type="text" value={enquiryButtonUrl} onChange={(e) => setEnquiryButtonUrl(e.target.value)} className="admin-input" placeholder="/contact/" />
                  </div>
                </div>
                <CustomFieldsRenderer entityType="product" values={customFields} onChange={setCustomFields} contextData={{ categoryId, status }} />
              </div>
            )}

            {/* TAB 3: SEO OPTIMIZATION & PRODUCT SCHEMA */}
            {modalTab === 'seo' && (
              <div>
                <SeoOptimizationPanel
                  entityType="product"
                  entityTitle={name}
                  entitySlug={slug}
                  contentHtml={description + '\n' + featuresText + '\n' + specsText}
                  featuredImage={image}
                  initialSeo={seoData}
                  onChange={(newSeo) => setSeoData(newSeo)}
                />
              </div>
            )}
          </div>
        }
        livePreviewContent={
          <ProductLivePreview
            name={name}
            slug={slug}
            modelNumber={modelNumber}
            categoryName={categories.find((c) => c.id === categoryId)?.name || 'Security Hardware'}
            categorySlug={categories.find((c) => c.id === categoryId)?.slug || 'products'}
            image={image}
            shortDesc={shortDesc}
            description={description}
            specsText={specsText}
            featuresText={featuresText}
            status={status}
            visualSections={visualSections}
          />
        }
      />
    </div>
  );
}
