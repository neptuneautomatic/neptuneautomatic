'use client';

import React, { useEffect, useState, useRef } from 'react';
import Link from 'next/link';
import { adminFetch } from '@/lib/adminApi';
import {
  DEFAULT_GLOBAL_DESIGN_TOKENS,
  getDefaultStarterSections,
  GlobalDesignTokens,
} from '@/components/admin/visual-builder/builderTypes';

const TEMPLATE_TYPES = [
  { value: 'all', label: 'All Templates' },
  { value: 'header', label: 'Header Builder' },
  { value: 'footer', label: 'Footer Builder' },
  { value: 'page', label: 'Page Templates' },
  { value: 'section', label: 'Section & Global Blocks' },
  { value: 'single_product', label: 'Single Product Template' },
  { value: 'product_archive', label: 'Product Archive Template' },
  { value: 'product_category', label: 'Product Category Template' },
  { value: 'single_blog', label: 'Single Blog Template' },
  { value: 'blog_archive', label: 'Blog Archive Template' },
  { value: 'single_event', label: 'Single Event Template' },
  { value: 'event_archive', label: 'Event Archive Template' },
  { value: 'author_archive', label: 'Author Archive Template' },
  { value: 'search_results', label: 'Search Results Template' },
];

export default function AdminTemplatesHubPage() {
  const [activeTab, setActiveTab] = useState<'templates' | 'header_footer' | 'design'>('templates');
  const [templates, setTemplates] = useState<any[]>([]);
  const [typeFilter, setTypeFilter] = useState('all');
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Create form
  const [newName, setNewName] = useState('');
  const [newType, setNewType] = useState('section');
  const [newCategory, setNewCategory] = useState('general');
  const [newCondCategorySlug, setNewCondCategorySlug] = useState('all');

  // Global Design System
  const [designTokens, setDesignTokens] = useState<GlobalDesignTokens>(DEFAULT_GLOBAL_DESIGN_TOKENS);
  const [savingDesign, setSavingDesign] = useState(false);

  const importInputRef = useRef<HTMLInputElement>(null);

  const fetchTemplates = async () => {
    try {
      setLoading(true);
      const res = await adminFetch('/api/templates/?designTokens=1');
      if (res.ok) {
        const d = await res.json();
        setTemplates(d.templates || []);
        if (d.designTokens) setDesignTokens(d.designTokens);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const tabParam = new URLSearchParams(window.location.search).get('tab');
      if (tabParam === 'header_footer' || tabParam === 'design') setActiveTab(tabParam);
    }
    fetchTemplates();
  }, []);

  const handleCreateTemplate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;

    const initialContent =
      newType === 'header'
        ? [
            {
              id: 'sec_hdr',
              layout: '2-col',
              containerWidth: 'boxed',
              columns: [
                { id: 'col_logo', widthPercent: 30, elements: [{ id: 'logo_1', type: 'site_logo', content: { src: '/assets/images/neptune-logo.png', height: '40px', linkUrl: '/' }, style: {} }] },
                { id: 'col_nav', widthPercent: 70, elements: [{ id: 'nav_1', type: 'nav_menu', content: { menuSlug: 'primary_header' }, style: { display: 'flex', justifyContent: 'flex-end' } }] },
              ],
              style: { paddingTop: '14px', paddingBottom: '14px', backgroundColor: '#FFFFFF' },
            },
          ]
        : newType === 'footer'
          ? [
              {
                id: 'sec_ftr',
                layout: '3-col',
                containerWidth: 'boxed',
                columns: [
                  { id: 'fcol1', widthPercent: 40, elements: [{ id: 'flogo', type: 'site_logo', content: { src: '/assets/images/neptune-logo.png', height: '36px' }, style: {} }, { id: 'fdesc', type: 'text', content: { html: 'India’s Premier Access Automation & Smart Parking Manufacturer since 2005.' }, style: { textColor: '#CBD5E1', marginTop: '10px' } }] },
                  { id: 'fcol2', widthPercent: 30, elements: [{ id: 'fnav', type: 'nav_menu', content: { menuSlug: 'footer_quick_links' }, style: { textColor: '#FFFFFF' } }] },
                  { id: 'fcol3', widthPercent: 30, elements: [{ id: 'fnews', type: 'newsletter_form', content: { heading: 'Newsletter' }, style: {} }] },
                ],
                style: { paddingTop: '48px', paddingBottom: '48px', backgroundColor: '#0A1128' },
              },
            ]
          : getDefaultStarterSections();

    const res = await adminFetch('/api/templates/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: newName.trim(),
        templateType: newType,
        category: newCategory,
        isGlobal: newType === 'section',
        displayConditions: { categorySlug: newCondCategorySlug },
        contentJson: initialContent,
      }),
    });
    const d = await res.json();
    if (res.ok) {
      setNewName('');
      setFeedback({ type: 'success', text: `Created "${d.template.name}". Click Visual Builder to customize.` });
      fetchTemplates();
    } else {
      setFeedback({ type: 'error', text: d.error || 'Failed to create template.' });
    }
  };

  const handleToggleDefault = async (tpl: any) => {
    const nextVal = !tpl.isDefault;
    const res = await adminFetch('/api/templates/', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: tpl.id, isDefault: nextVal, status: 'published' }),
    });
    if (res.ok) {
      setFeedback({
        type: 'success',
        text: nextVal
          ? `"${tpl.name}" is now active default for "${tpl.templateType}".`
          : `Deactivated default status for "${tpl.name}". Default site layout restored.`,
      });
      fetchTemplates();
    }
  };

  const handleDuplicate = async (tpl: any) => {
    const res = await adminFetch('/api/templates/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'duplicate', id: tpl.id }),
    });
    if (res.ok) {
      setFeedback({ type: 'success', text: `Duplicated "${tpl.name}".` });
      fetchTemplates();
    }
  };

  const handleExportTemplate = (tpl: any) => {
    const blob = new Blob([JSON.stringify(tpl, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${tpl.slug || 'template'}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportJson = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const res = await adminFetch('/api/templates/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: parsed.name || file.name.replace(/\.json$/i, ''),
          templateType: parsed.templateType || 'section',
          category: parsed.category || 'imported',
          contentJson: parsed.contentJson || parsed.sections || parsed,
          cssContent: parsed.cssContent || '',
        }),
      });
      if (res.ok) {
        setFeedback({ type: 'success', text: 'Imported template JSON successfully.' });
        fetchTemplates();
      } else {
        const d = await res.json();
        setFeedback({ type: 'error', text: d.error || 'Import failed.' });
      }
    } catch {
      setFeedback({ type: 'error', text: 'Invalid template JSON file.' });
    } finally {
      if (importInputRef.current) importInputRef.current.value = '';
    }
  };

  const handleSaveGlobalDesign = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingDesign(true);
    try {
      const res = await adminFetch('/api/templates/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'save_design_tokens', designTokens }),
      });
      if (res.ok) setFeedback({ type: 'success', text: 'Global Design System saved and applied across site.' });
    } finally {
      setSavingDesign(false);
    }
  };

  const visibleTemplates = templates.filter((t) => {
    if (activeTab === 'header_footer') return t.templateType === 'header' || t.templateType === 'footer';
    if (typeFilter !== 'all' && t.templateType !== typeFilter) return false;
    return true;
  });

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', flexWrap: 'wrap', gap: '0.75rem' }}>
        <div>
          <h2 style={{ fontSize: '1.3rem', fontWeight: 800, color: '#0F172A', margin: 0 }}>
            Visual Templates, Header/Footer &amp; Design System
          </h2>
          <p style={{ fontSize: '0.82rem', color: '#64748B', margin: '2px 0 0 0' }}>
            Create reusable pages, dynamic archive/product templates with display conditions, visual headers/footers, and global design tokens
          </p>
        </div>

        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <input type="file" ref={importInputRef} onChange={handleImportJson} accept=".json" style={{ display: 'none' }} />
          <button onClick={() => importInputRef.current?.click()} className="admin-btn admin-btn-secondary admin-btn-sm">
            Import JSON
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: '0.75rem', borderBottom: '1px solid #E2E8F0', marginBottom: '1.25rem' }}>
        {[
          { key: 'templates', label: `Template Library (${templates.length})` },
          { key: 'header_footer', label: 'Header & Footer Visual Builder' },
          { key: 'design', label: 'Global Design System' },
        ].map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setActiveTab(t.key as any)}
            style={{
              padding: '0.65rem 0.75rem',
              border: 'none',
              background: 'none',
              borderBottom: activeTab === t.key ? '2px solid #01358b' : '2px solid transparent',
              fontWeight: activeTab === t.key ? 800 : 600,
              color: activeTab === t.key ? '#01358b' : '#64748B',
              cursor: 'pointer',
              fontSize: '0.86rem',
            }}
          >
            {t.label}
          </button>
        ))}
      </div>

      {feedback && (
        <div
          style={{
            padding: '0.75rem 1rem',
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

      {(activeTab === 'templates' || activeTab === 'header_footer') && (
        <>
          {/* Create Template Form */}
          <form onSubmit={handleCreateTemplate} className="admin-card" style={{ padding: '1rem', marginBottom: '1.25rem', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '0.65rem', alignItems: 'end' }}>
            <div>
              <label className="admin-label">Template Name *</label>
              <input type="text" required value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="e.g. Custom Header Layout" className="admin-input" />
            </div>
            <div>
              <label className="admin-label">Template Type</label>
              <select value={activeTab === 'header_footer' && !['header', 'footer'].includes(newType) ? 'header' : newType} onChange={(e) => setNewType(e.target.value)} className="admin-select">
                {TEMPLATE_TYPES.filter((x) => x.value !== 'all').map((t) => (
                  <option key={t.value} value={t.value}>{t.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="admin-label">Display Condition / Scope</label>
              <input type="text" value={newCondCategorySlug} onChange={(e) => setNewCondCategorySlug(e.target.value)} placeholder="all or category-slug" className="admin-input" />
            </div>
            <button type="submit" className="admin-btn admin-btn-primary">+ Create Template</button>
          </form>

          {activeTab === 'templates' && (
            <div style={{ marginBottom: '1rem', display: 'flex', justifyContent: 'flex-end' }}>
              <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} className="admin-select" style={{ width: 'auto' }}>
                {TEMPLATE_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
              </select>
            </div>
          )}

          <div className="admin-table-container">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Template Name</th>
                  <th>Type &amp; Condition</th>
                  <th>Status / Active Default</th>
                  <th>Revisions</th>
                  <th style={{ textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr><td colSpan={5} style={{ textAlign: 'center', padding: '2rem', color: '#64748B' }}>Loading templates...</td></tr>
                ) : visibleTemplates.length === 0 ? (
                  <tr><td colSpan={5} style={{ textAlign: 'center', padding: '2rem', color: '#94A3B8' }}>No templates created in this group yet.</td></tr>
                ) : (
                  visibleTemplates.map((t) => (
                    <tr key={t.id}>
                      <td>
                        <div style={{ fontWeight: 700, color: '#0F172A' }}>{t.name}</div>
                        <div style={{ fontSize: '0.73rem', color: '#64748B' }}>{t.slug}</div>
                      </td>
                      <td>
                        <span style={{ fontSize: '0.73rem', fontWeight: 700, backgroundColor: '#EFF6FF', color: '#1D4ED8', padding: '2px 7px', borderRadius: 4 }}>
                          {t.templateType}
                        </span>
                      </td>
                      <td>
                        <span className={`admin-status-badge badge-${t.status}`}>{t.status}</span>
                        {t.isDefault && (
                          <span style={{ marginLeft: 6, fontSize: '0.7rem', fontWeight: 800, color: '#15803D', backgroundColor: '#DCFCE7', padding: '2px 7px', borderRadius: 999 }}>
                            ACTIVE DEFAULT
                          </span>
                        )}
                      </td>
                      <td style={{ fontSize: '0.8rem', color: '#475569' }}>{t._count?.revisions ?? 1}</td>
                      <td style={{ textAlign: 'right' }}>
                        <div style={{ display: 'inline-flex', gap: '0.35rem', flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                          <Link href={`/admin/builder/template/${t.id}`} className="admin-btn admin-btn-primary admin-btn-sm">
                            Visual Builder →
                          </Link>
                          <button type="button" onClick={() => handleToggleDefault(t)} className="admin-btn admin-btn-secondary admin-btn-sm">
                            {t.isDefault ? 'Disable Default' : 'Set Active'}
                          </button>
                          <button type="button" onClick={() => handleDuplicate(t)} className="admin-btn admin-btn-secondary admin-btn-sm">
                            Duplicate
                          </button>
                          <button type="button" onClick={() => handleExportTemplate(t)} className="admin-btn admin-btn-secondary admin-btn-sm">
                            Export
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              if (!confirm(`Delete template "${t.name}"?`)) return;
                              await adminFetch(`/api/templates/?id=${t.id}`, { method: 'DELETE' });
                              fetchTemplates();
                            }}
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
        </>
      )}

      {activeTab === 'design' && (
        <form onSubmit={handleSaveGlobalDesign} className="admin-card" style={{ padding: '1.25rem', maxWidth: 820 }}>
          <h3 style={{ margin: '0 0 1rem 0', fontSize: '1.02rem', fontWeight: 800 }}>Global Design System Tokens</h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '0.85rem' }}>
            <div>
              <label className="admin-label">Primary Brand Color</label>
              <input type="color" value={designTokens.primaryColor} onChange={(e) => setDesignTokens({ ...designTokens, primaryColor: e.target.value })} style={{ width: '100%', height: 38 }} />
            </div>
            <div>
              <label className="admin-label">Secondary Cyan Color</label>
              <input type="color" value={designTokens.secondaryColor} onChange={(e) => setDesignTokens({ ...designTokens, secondaryColor: e.target.value })} style={{ width: '100%', height: 38 }} />
            </div>
            <div>
              <label className="admin-label">Accent CTA Color</label>
              <input type="color" value={designTokens.accentColor} onChange={(e) => setDesignTokens({ ...designTokens, accentColor: e.target.value })} style={{ width: '100%', height: 38 }} />
            </div>
            <div>
              <label className="admin-label">Base Text Color</label>
              <input type="color" value={designTokens.textColor} onChange={(e) => setDesignTokens({ ...designTokens, textColor: e.target.value })} style={{ width: '100%', height: 38 }} />
            </div>
            <div>
              <label className="admin-label">Heading Font Stack</label>
              <input type="text" value={designTokens.headingFont} onChange={(e) => setDesignTokens({ ...designTokens, headingFont: e.target.value })} className="admin-input" />
            </div>
            <div>
              <label className="admin-label">Body Font Stack</label>
              <input type="text" value={designTokens.bodyFont} onChange={(e) => setDesignTokens({ ...designTokens, bodyFont: e.target.value })} className="admin-input" />
            </div>
            <div>
              <label className="admin-label">H1 Size</label>
              <input type="text" value={designTokens.h1Size} onChange={(e) => setDesignTokens({ ...designTokens, h1Size: e.target.value })} className="admin-input" />
            </div>
            <div>
              <label className="admin-label">Container Max Width</label>
              <input type="text" value={designTokens.containerWidth} onChange={(e) => setDesignTokens({ ...designTokens, containerWidth: e.target.value })} className="admin-input" />
            </div>
            <div>
              <label className="admin-label">Global Border Radius</label>
              <input type="text" value={designTokens.borderRadius} onChange={(e) => setDesignTokens({ ...designTokens, borderRadius: e.target.value })} className="admin-input" />
            </div>
            <div>
              <label className="admin-label">Section Spacing Gap</label>
              <input type="text" value={designTokens.sectionGap} onChange={(e) => setDesignTokens({ ...designTokens, sectionGap: e.target.value })} className="admin-input" />
            </div>
          </div>
          <div style={{ marginTop: '1.15rem' }}>
            <button type="submit" disabled={savingDesign} className="admin-btn admin-btn-primary">
              {savingDesign ? 'Publishing Tokens...' : 'Save Global Design System'}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
