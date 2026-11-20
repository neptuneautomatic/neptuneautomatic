'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  WidgetType,
  PageElement,
  PageColumn,
  PageSection,
  BuilderPageData,
  createDefaultWidget,
  createDefaultSection,
  getDefaultStarterSections,
  generateDefaultId,
} from './builderTypes';
import ElementRenderer, { compileInlineStyles } from './ElementRenderer';
import { adminFetch } from '@/lib/adminApi';

export interface VisualPageBuilderProps {
  initialPageId?: string | null;
  embedded?: boolean;
  entityType?: 'page' | 'post' | 'category' | 'product';
  initialTitle?: string;
  initialSlug?: string;
  initialSections?: PageSection[];
  onChangeSections?: (sections: PageSection[]) => void;
  onSave?: (data: { sections: PageSection[]; customCss?: string; customJs?: string }) => Promise<void>;
  onClose?: () => void;
}

export default function VisualPageBuilder({
  initialPageId,
  embedded = false,
  entityType = 'page',
  initialTitle,
  initialSlug,
  initialSections,
  onChangeSections,
  onSave,
  onClose,
}: VisualPageBuilderProps) {
  // Page list & Current page selection
  const [pagesList, setPagesList] = useState<{ id: string; title: string; slug: string }[]>([]);
  const [selectedPageId, setSelectedPageId] = useState<string>(initialPageId || '');
  const [loading, setLoading] = useState(!embedded);
  const [saving, setSaving] = useState(false);
  const [saveStatus, setSaveStatus] = useState<{ success?: boolean; message?: string } | null>(null);

  // Active Viewport: desktop, tablet, mobile
  const [viewport, setViewport] = useState<'desktop' | 'tablet' | 'mobile'>('desktop');

  // Sidebar Mode: 'widgets' | 'inspector' | 'code' | 'settings'
  const [sidebarTab, setSidebarTab] = useState<'widgets' | 'inspector' | 'code' | 'settings'>('widgets');
  const [inspectorSubTab, setInspectorSubTab] = useState<'content' | 'style' | 'advanced'>('content');

  // Page Data
  const [pageData, setPageData] = useState<BuilderPageData>(() => ({
    id: initialPageId || '',
    title: initialTitle || 'New Landing Page',
    slug: initialSlug || 'new-landing-page',
    template: 'landing',
    status: 'published',
    sections: initialSections && initialSections.length > 0 ? initialSections : getDefaultStarterSections(),
    customCss: '',
    customJs: '',
  }));

  // Notify parent on sections change helper
  const notifySectionsChange = (secs: PageSection[]) => {
    if (onChangeSections) {
      onChangeSections(secs);
    }
  };

  // Selected Entity for Editing: element or section
  const [selectedElementId, setSelectedElementId] = useState<string | null>(null);
  const [selectedSectionId, setSelectedSectionId] = useState<string | null>(null);
  const [targetColumnId, setTargetColumnId] = useState<string | null>(null);

  // Section Add Modal
  const [showAddSectionModal, setShowAddSectionModal] = useState(false);

  // Fetch all pages
  const fetchPagesList = async () => {
    try {
      const res = await adminFetch('/api/pages/');
      if (res.ok) {
        const data = await res.json();
        const list = (data.pages || []).map((p: any) => ({
          id: p.id,
          title: p.title,
          slug: p.slug,
        }));
        setPagesList(list);

        // If no selected page yet and list not empty, select first or initial
        if (!selectedPageId && list.length > 0) {
          const target = initialPageId || list[0].id;
          setSelectedPageId(target);
          loadPageDetails(target);
        } else if (selectedPageId) {
          loadPageDetails(selectedPageId);
        } else {
          setLoading(false);
        }
      }
    } catch (e) {
      console.error('Failed to fetch pages list:', e);
      setLoading(false);
    }
  };

  // Load specific page
  const loadPageDetails = async (pageId: string) => {
    try {
      setLoading(true);
      const res = await adminFetch(`/api/pages/${pageId}/`);
      if (res.ok) {
        const data = await res.json();
        const p = data.page;

        let parsedSections: PageSection[] = [];
        if (p.contentJson) {
          try {
            const raw = JSON.parse(p.contentJson);
            if (Array.isArray(raw)) {
              parsedSections = raw;
            } else if (raw.sections && Array.isArray(raw.sections)) {
              parsedSections = raw.sections;
            }
          } catch (e) {
            console.warn('Could not parse contentJson, using defaults', e);
          }
        }

        if (parsedSections.length === 0) {
          parsedSections = getDefaultStarterSections();
        }

        setPageData({
          id: p.id,
          title: p.title || 'Untitled Page',
          slug: p.slug || 'untitled-page',
          template: p.template || 'landing',
          status: p.status || 'published',
          sections: parsedSections,
          customCss: p.customCss || '',
          customJs: p.customJs || '',
        });

        // Auto select first element
        if (parsedSections[0]?.columns[0]?.elements[0]) {
          setSelectedElementId(parsedSections[0].columns[0].elements[0].id);
        }
      }
    } catch (e) {
      console.error('Failed to load page details:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!embedded) {
      fetchPagesList();
    } else {
      setLoading(false);
    }
  }, [embedded]);

  useEffect(() => {
    if (embedded && initialSections) {
      setPageData((prev) => ({
        ...prev,
        title: initialTitle || prev.title,
        slug: initialSlug || prev.slug,
        sections: initialSections.length > 0 ? initialSections : prev.sections,
      }));
    }
  }, [embedded, initialSections, initialTitle, initialSlug]);

  const handlePageChange = (newPageId: string) => {
    setSelectedPageId(newPageId);
    setSelectedElementId(null);
    setSelectedSectionId(null);
    loadPageDetails(newPageId);
  };

  const handleCreateNewPage = () => {
    const newId = generateDefaultId('page');
    setSelectedPageId(newId);
    setPageData({
      id: newId,
      title: 'High-Throughput Automation Solutions',
      slug: `solutions-${Date.now().toString().slice(-4)}`,
      template: 'landing',
      status: 'published',
      sections: getDefaultStarterSections(),
      customCss: `/* Page-wide Custom CSS */\n.hero-element-container {\n  transition: transform 0.3s ease;\n}\n.feature-card:hover {\n  transform: translateY(-4px);\n}`,
      customJs: `/* Page-wide Custom JavaScript */\nconsole.log("Neptune Visual Studio page loaded successfully!");`,
    });
    setSidebarTab('settings');
  };

  // Find selected element
  let selectedElement: PageElement | null = null;
  let selectedElementSection: PageSection | null = null;
  let selectedElementColumn: PageColumn | null = null;

  for (const sec of pageData.sections) {
    for (const col of sec.columns) {
      for (const el of col.elements) {
        if (el.id === selectedElementId) {
          selectedElement = el;
          selectedElementSection = sec;
          selectedElementColumn = col;
          break;
        }
      }
    }
  }

  // Find selected section
  const selectedSection = pageData.sections.find((s) => s.id === selectedSectionId);

  // Update an element's property
  const updateElement = (updated: Partial<PageElement>) => {
    if (!selectedElementId) return;

    setPageData((prev) => ({
      ...prev,
      sections: prev.sections.map((sec) => ({
        ...sec,
        columns: sec.columns.map((col) => ({
          ...col,
          elements: col.elements.map((el) => {
            if (el.id === selectedElementId) {
              return {
                ...el,
                ...updated,
                style: {
                  ...el.style,
                  ...(updated.style || {}),
                },
                content: {
                  ...el.content,
                  ...(updated.content || {}),
                },
              };
            }
            return el;
          }),
        })),
      })),
    }));
  };

  // Update Section
  const updateSection = (secId: string, updated: Partial<PageSection>) => {
    setPageData((prev) => ({
      ...prev,
      sections: prev.sections.map((sec) => {
        if (sec.id === secId) {
          return {
            ...sec,
            ...updated,
            style: {
              ...sec.style,
              ...(updated.style || {}),
            },
          };
        }
        return sec;
      }),
    }));
  };

  // Add Element to target or selected column
  const handleAddWidget = (type: WidgetType) => {
    const newWidget = createDefaultWidget(type);

    setPageData((prev) => {
      // If targetColumnId is specified
      if (targetColumnId) {
        return {
          ...prev,
          sections: prev.sections.map((sec) => ({
            ...sec,
            columns: sec.columns.map((col) => {
              if (col.id === targetColumnId) {
                return { ...col, elements: [...col.elements, newWidget] };
              }
              return col;
            }),
          })),
        };
      }

      // If selectedElementColumn is active
      if (selectedElementColumn) {
        return {
          ...prev,
          sections: prev.sections.map((sec) => ({
            ...sec,
            columns: sec.columns.map((col) => {
              if (col.id === selectedElementColumn?.id) {
                return { ...col, elements: [...col.elements, newWidget] };
              }
              return col;
            }),
          })),
        };
      }

      // Fallback: Append to last column of last section, or create section
      if (prev.sections.length === 0) {
        const newSec = createDefaultSection('1-col');
        newSec.columns[0].elements = [newWidget];
        return { ...prev, sections: [newSec] };
      }

      const lastSec = prev.sections[prev.sections.length - 1];
      const lastCol = lastSec.columns[lastSec.columns.length - 1];

      return {
        ...prev,
        sections: prev.sections.map((sec, sIdx) => {
          if (sIdx === prev.sections.length - 1) {
            return {
              ...sec,
              columns: sec.columns.map((col, cIdx) => {
                if (cIdx === sec.columns.length - 1) {
                  return { ...col, elements: [...col.elements, newWidget] };
                }
                return col;
              }),
            };
          }
          return sec;
        }),
      };
    });

    setSelectedElementId(newWidget.id);
    setSelectedSectionId(null);
    setSidebarTab('inspector');
    setInspectorSubTab('content');
  };

  // Add Section with selected layout
  const handleAddSection = (layout: PageSection['layout']) => {
    const newSec = createDefaultSection(layout);
    setPageData((prev) => ({
      ...prev,
      sections: [...prev.sections, newSec],
    }));
    setShowAddSectionModal(false);
    setSelectedSectionId(newSec.id);
    setSelectedElementId(null);
  };

  // Element Actions: Move Up, Move Down, Duplicate, Delete
  const handleMoveElement = (elementId: string, direction: 'up' | 'down') => {
    setPageData((prev) => ({
      ...prev,
      sections: prev.sections.map((sec) => ({
        ...sec,
        columns: sec.columns.map((col) => {
          const idx = col.elements.findIndex((e) => e.id === elementId);
          if (idx === -1) return col;

          const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
          if (targetIdx < 0 || targetIdx >= col.elements.length) return col;

          const newElems = [...col.elements];
          const [moved] = newElems.splice(idx, 1);
          newElems.splice(targetIdx, 0, moved);
          return { ...col, elements: newElems };
        }),
      })),
    }));
  };

  const handleDuplicateElement = (elementId: string) => {
    setPageData((prev) => ({
      ...prev,
      sections: prev.sections.map((sec) => ({
        ...sec,
        columns: sec.columns.map((col) => {
          const idx = col.elements.findIndex((e) => e.id === elementId);
          if (idx === -1) return col;

          const orig = col.elements[idx];
          const clone: PageElement = {
            ...JSON.parse(JSON.stringify(orig)),
            id: generateDefaultId(orig.type),
            title: `${orig.title || orig.type} (Copy)`,
          };

          const newElems = [...col.elements];
          newElems.splice(idx + 1, 0, clone);
          return { ...col, elements: newElems };
        }),
      })),
    }));
  };

  const handleDeleteElement = (elementId: string) => {
    setPageData((prev) => ({
      ...prev,
      sections: prev.sections.map((sec) => ({
        ...sec,
        columns: sec.columns.map((col) => ({
          ...col,
          elements: col.elements.filter((e) => e.id !== elementId),
        })),
      })),
    }));
    if (selectedElementId === elementId) {
      setSelectedElementId(null);
    }
  };

  // Section Actions: Move, Duplicate, Delete
  const handleMoveSection = (secId: string, direction: 'up' | 'down') => {
    setPageData((prev) => {
      const idx = prev.sections.findIndex((s) => s.id === secId);
      if (idx === -1) return prev;

      const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
      if (targetIdx < 0 || targetIdx >= prev.sections.length) return prev;

      const newSecs = [...prev.sections];
      const [moved] = newSecs.splice(idx, 1);
      newSecs.splice(targetIdx, 0, moved);
      return { ...prev, sections: newSecs };
    });
  };

  const handleDuplicateSection = (secId: string) => {
    setPageData((prev) => {
      const idx = prev.sections.findIndex((s) => s.id === secId);
      if (idx === -1) return prev;

      const orig = prev.sections[idx];
      const clone: PageSection = {
        ...JSON.parse(JSON.stringify(orig)),
        id: generateDefaultId('sec'),
      };
      // Regenerate IDs for columns and elements
      clone.columns = clone.columns.map((col) => ({
        ...col,
        id: generateDefaultId('col'),
        elements: col.elements.map((el) => ({
          ...el,
          id: generateDefaultId(el.type),
        })),
      }));

      const newSecs = [...prev.sections];
      newSecs.splice(idx + 1, 0, clone);
      return { ...prev, sections: newSecs };
    });
  };

  const handleDeleteSection = (secId: string) => {
    if (pageData.sections.length <= 1) {
      alert('A page must contain at least one section.');
      return;
    }
    setPageData((prev) => ({
      ...prev,
      sections: prev.sections.filter((s) => s.id !== secId),
    }));
    if (selectedSectionId === secId) {
      setSelectedSectionId(null);
    }
  };

  // Save / Publish Page
  const handleSavePage = async () => {
    setSaving(true);
    setSaveStatus(null);

    if (onSave) {
      try {
        await onSave({
          sections: pageData.sections,
          customCss: pageData.customCss,
          customJs: pageData.customJs,
        });
        setSaveStatus({ success: true, message: 'Visual design successfully synchronized and saved!' });
      } catch (err: any) {
        setSaveStatus({ success: false, message: err.message || 'Failed to save visual layout' });
      } finally {
        setSaving(false);
        setTimeout(() => setSaveStatus(null), 4000);
      }
      return;
    }

    try {
      const payload = {
        title: pageData.title,
        slug: pageData.slug,
        template: pageData.template,
        status: pageData.status,
        contentJson: pageData.sections,
        customCss: pageData.customCss,
        customJs: pageData.customJs,
      };

      let res;
      if (pageData.id && pagesList.some((p) => p.id === pageData.id)) {
        res = await adminFetch(`/api/pages/${pageData.id}/`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
      } else {
        res = await adminFetch('/api/pages/', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
      }

      const data = await res.json();
      if (res.ok) {
        setSaveStatus({ success: true, message: 'Page successfully published and saved!' });
        if (data.page?.id && data.page.id !== pageData.id) {
          setPageData((prev) => ({ ...prev, id: data.page.id }));
          setSelectedPageId(data.page.id);
        }
        fetchPagesList();
      } else {
        setSaveStatus({ success: false, message: data.error || 'Failed to save page' });
      }
    } catch {
      setSaveStatus({ success: false, message: 'Server communication error while saving page' });
    } finally {
      setSaving(false);
      setTimeout(() => setSaveStatus(null), 4000);
    }
  };

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        height: '100vh',
        width: '100%',
        backgroundColor: '#0F172A',
        color: '#F8FAFC',
        overflow: 'hidden',
        fontFamily: 'var(--font-lexend, -apple-system, sans-serif)',
      }}
    >
      {/* =========================================================================
          1. TOP APP BAR
          ========================================================================= */}
      <header
        style={{
          height: '60px',
          backgroundColor: '#0A1128',
          borderBottom: '1px solid #1E293B',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '0 1.25rem',
          zIndex: 100,
          flexShrink: 0,
        }}
      >
        {/* Brand & Page Selector */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          {embedded ? (
            <button
              type="button"
              onClick={onClose}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                color: '#94A3B8',
                backgroundColor: 'rgba(255,255,255,0.08)',
                border: 'none',
                fontSize: '0.82rem',
                fontWeight: 600,
                padding: '6px 12px',
                borderRadius: '6px',
                cursor: 'pointer',
              }}
            >
              &larr; Return to Studio
            </button>
          ) : (
            <Link
              href="/admin/pages"
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                color: '#94A3B8',
                textDecoration: 'none',
                fontSize: '0.82rem',
                fontWeight: 600,
                padding: '6px 10px',
                borderRadius: '6px',
                backgroundColor: 'rgba(255,255,255,0.05)',
              }}
            >
              &larr; Exit Admin
            </Link>
          )}

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ fontSize: '1.1rem' }}>🎨</span>
            <span style={{ fontWeight: 800, fontSize: '0.95rem', color: '#FFFFFF', letterSpacing: '-0.3px' }}>
              Visual Studio <span style={{ color: '#56ACDD', fontSize: '0.72rem', backgroundColor: 'rgba(86,172,221,0.15)', padding: '2px 6px', borderRadius: '4px' }}>ELEMENTOR PRO</span>
            </span>
          </div>

          <div style={{ height: '24px', width: '1px', backgroundColor: '#334155' }} />

          {/* Page Dropdown or Embedded Entity Badge */}
          {embedded ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span style={{ background: '#01358B', color: '#FFFFFF', padding: '3px 8px', borderRadius: 4, fontSize: '0.72rem', fontWeight: 700, textTransform: 'uppercase' }}>
                {entityType}
              </span>
              <span style={{ fontSize: '0.85rem', fontWeight: 600, color: '#F8FAFC', maxWidth: '240px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {pageData.title}
              </span>
            </div>
          ) : (
            <>
              <select
                value={selectedPageId}
                onChange={(e) => handlePageChange(e.target.value)}
                style={{
                  backgroundColor: '#1E293B',
                  color: '#F8FAFC',
                  border: '1px solid #334155',
                  borderRadius: '6px',
                  padding: '6px 12px',
                  fontSize: '0.85rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                  maxWidth: '220px',
                }}
              >
                {pagesList.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title} (/{p.slug})
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={handleCreateNewPage}
                style={{
                  backgroundColor: '#2563EB',
                  color: '#FFFFFF',
                  border: 'none',
                  borderRadius: '6px',
                  padding: '6px 12px',
                  fontSize: '0.8rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                }}
              >
                + New Page
              </button>
            </>
          )}
        </div>

        {/* Center: Device Viewport Switcher */}
        <div
          style={{
            display: 'flex',
            backgroundColor: '#1E293B',
            borderRadius: '8px',
            padding: '3px',
            border: '1px solid #334155',
          }}
        >
          <button
            type="button"
            onClick={() => setViewport('desktop')}
            style={{
              padding: '6px 12px',
              borderRadius: '6px',
              border: 'none',
              backgroundColor: viewport === 'desktop' ? '#2563EB' : 'transparent',
              color: viewport === 'desktop' ? '#FFFFFF' : '#94A3B8',
              fontWeight: 700,
              fontSize: '0.8rem',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
            }}
          >
            🖥️ Desktop
          </button>
          <button
            type="button"
            onClick={() => setViewport('tablet')}
            style={{
              padding: '6px 12px',
              borderRadius: '6px',
              border: 'none',
              backgroundColor: viewport === 'tablet' ? '#2563EB' : 'transparent',
              color: viewport === 'tablet' ? '#FFFFFF' : '#94A3B8',
              fontWeight: 700,
              fontSize: '0.8rem',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
            }}
          >
            📱 Tablet (768px)
          </button>
          <button
            type="button"
            onClick={() => setViewport('mobile')}
            style={{
              padding: '6px 12px',
              borderRadius: '6px',
              border: 'none',
              backgroundColor: viewport === 'mobile' ? '#2563EB' : 'transparent',
              color: viewport === 'mobile' ? '#FFFFFF' : '#94A3B8',
              fontWeight: 700,
              fontSize: '0.8rem',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
            }}
          >
            📱 Mobile (390px)
          </button>
        </div>

        {/* Right: Actions (Save, View Live, Status) */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          {saveStatus && (
            <div
              style={{
                fontSize: '0.8rem',
                fontWeight: 700,
                color: saveStatus.success ? '#4ADE80' : '#F87171',
                backgroundColor: saveStatus.success ? 'rgba(74, 222, 128, 0.1)' : 'rgba(248, 113, 113, 0.1)',
                padding: '4px 10px',
                borderRadius: '6px',
              }}
            >
              {saveStatus.success ? '✓ ' : '⚠ '}
              {saveStatus.message}
            </div>
          )}

          <Link
            href={`/p/${pageData.slug}`}
            target="_blank"
            style={{
              color: '#CBD5E1',
              backgroundColor: '#1E293B',
              border: '1px solid #334155',
              padding: '7px 14px',
              borderRadius: '6px',
              textDecoration: 'none',
              fontSize: '0.82rem',
              fontWeight: 600,
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
            }}
          >
            <span>Live URL ↗</span>
          </Link>

          <button
            type="button"
            onClick={handleSavePage}
            disabled={saving}
            style={{
              backgroundColor: '#15803D',
              color: '#FFFFFF',
              border: 'none',
              borderRadius: '6px',
              padding: '8px 18px',
              fontWeight: 800,
              fontSize: '0.88rem',
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              boxShadow: '0 4px 14px rgba(21, 128, 61, 0.4)',
            }}
          >
            {saving ? 'Publishing...' : '💾 Save & Publish'}
          </button>
        </div>
      </header>

      {/* =========================================================================
          2. WORKSPACE BODY: (SIDEBAR + CANVAS)
          ========================================================================= */}
      <div style={{ display: 'flex', flex: 1, overflow: 'hidden' }}>
        {/* =====================================================================
            LEFT SIDEBAR: ELEMENTOR CONTROL CENTER (360px)
            ===================================================================== */}
        <aside
          style={{
            width: '380px',
            backgroundColor: '#0F172A',
            borderRight: '1px solid #1E293B',
            display: 'flex',
            flexDirection: 'column',
            flexShrink: 0,
            overflowY: 'auto',
          }}
        >
          {/* Sidebar Top Nav Tabs */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(4, 1fr)',
              borderBottom: '1px solid #1E293B',
              backgroundColor: '#0A1128',
            }}
          >
            {[
              { id: 'widgets', label: 'Widgets', icon: '▦' },
              { id: 'inspector', label: 'Style', icon: '⚙' },
              { id: 'code', label: 'Code', icon: '❮/❯' },
              { id: 'settings', label: 'Page', icon: '☰' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSidebarTab(tab.id as any)}
                style={{
                  padding: '12px 6px',
                  border: 'none',
                  backgroundColor: sidebarTab === tab.id ? '#1E293B' : 'transparent',
                  color: sidebarTab === tab.id ? '#38BDF8' : '#94A3B8',
                  borderBottom: sidebarTab === tab.id ? '2px solid #38BDF8' : '2px solid transparent',
                  fontWeight: 700,
                  fontSize: '0.78rem',
                  cursor: 'pointer',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: '4px',
                }}
              >
                <span style={{ fontSize: '1rem' }}>{tab.icon}</span>
                <span>{tab.label}</span>
              </button>
            ))}
          </div>

          {/* TAB 1: WIDGETS PALETTE */}
          {sidebarTab === 'widgets' && (
            <div style={{ padding: '1.25rem', overflowY: 'auto' }}>
              <div style={{ marginBottom: '1.25rem' }}>
                <h4 style={{ margin: '0 0 4px 0', fontSize: '0.9rem', fontWeight: 800, color: '#F8FAFC' }}>
                  Elements Palette
                </h4>
                <p style={{ margin: 0, fontSize: '0.75rem', color: '#94A3B8' }}>
                  Click any widget to insert into the active section or column
                </p>
              </div>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: '1fr 1fr',
                  gap: '0.75rem',
                }}
              >
                {[
                  { type: 'heading', label: 'Heading', icon: 'H', desc: 'H1-H6 Title Tag' },
                  { type: 'text', label: 'Rich Text', icon: '¶', desc: 'Multi-line Paragraph' },
                  { type: 'button', label: 'Action Button', icon: '↗', desc: 'CTA Link & Modal' },
                  { type: 'image', label: 'Image Banner', icon: '🖼', desc: 'Graphic & Photos' },
                  { type: 'hero', label: 'Hero Section', icon: '👑', desc: 'Full-Width Hero' },
                  { type: 'feature_card', label: 'Feature Card', icon: '🛡', desc: 'Tech Spec & Icon' },
                  { type: 'cards_grid', label: 'Cards Grid', icon: '⚏', desc: '3-Column Catalog' },
                  { type: 'form', label: 'Lead & RFQ Form', icon: '✉', desc: 'Auto Dual-Email' },
                  { type: 'faq', label: 'FAQ Accordion', icon: '❓', desc: 'Expandable Q&A' },
                  { type: 'video', label: 'Video Embed', icon: '▶', desc: 'YouTube / MP4' },
                  { type: 'divider', label: 'Divider Line', icon: '―', desc: 'Border Line' },
                  { type: 'spacer', label: 'Spacer', icon: '↕', desc: 'Blank Height Gap' },
                  { type: 'html', label: 'Custom HTML', icon: '<>', desc: 'Direct Code Block' },
                ].map((w) => (
                  <button
                    key={w.type}
                    type="button"
                    onClick={() => handleAddWidget(w.type as WidgetType)}
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'center',
                      padding: '14px 10px',
                      backgroundColor: '#1E293B',
                      border: '1px solid #334155',
                      borderRadius: '8px',
                      color: '#F8FAFC',
                      cursor: 'pointer',
                      textAlign: 'center',
                      transition: 'all 0.15s ease',
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.borderColor = '#38BDF8';
                      e.currentTarget.style.backgroundColor = '#0F172A';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.borderColor = '#334155';
                      e.currentTarget.style.backgroundColor = '#1E293B';
                    }}
                  >
                    <span style={{ fontSize: '1.4rem', marginBottom: '6px' }}>{w.icon}</span>
                    <span style={{ fontSize: '0.82rem', fontWeight: 700 }}>{w.label}</span>
                    <span style={{ fontSize: '0.68rem', color: '#94A3B8', marginTop: '2px' }}>{w.desc}</span>
                  </button>
                ))}
              </div>

              <div style={{ marginTop: '1.5rem', paddingTop: '1.5rem', borderTop: '1px solid #1E293B' }}>
                <button
                  type="button"
                  onClick={() => setShowAddSectionModal(true)}
                  style={{
                    width: '100%',
                    padding: '12px',
                    backgroundColor: '#0284C7',
                    color: '#FFFFFF',
                    border: 'none',
                    borderRadius: '8px',
                    fontWeight: 700,
                    fontSize: '0.85rem',
                    cursor: 'pointer',
                  }}
                >
                  + Add New Layout Section
                </button>
              </div>
            </div>
          )}

          {/* TAB 2: STYLE & DESIGN INSPECTOR */}
          {sidebarTab === 'inspector' && (
            <div style={{ padding: '1.25rem', overflowY: 'auto' }}>
              {!selectedElement ? (
                <div style={{ textAlign: 'center', padding: '3rem 1rem', color: '#94A3B8' }}>
                  <div style={{ fontSize: '2rem', marginBottom: '8px' }}>👆</div>
                  <h4 style={{ color: '#F8FAFC', margin: '0 0 6px 0', fontSize: '0.95rem' }}>
                    No Element Selected
                  </h4>
                  <p style={{ fontSize: '0.78rem', margin: 0 }}>
                    Click on any element in the live canvas to inspect and edit its typography, background, spacing, and direct code.
                  </p>
                </div>
              ) : (
                <div>
                  {/* Selected Element Header */}
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      marginBottom: '1rem',
                      paddingBottom: '0.75rem',
                      borderBottom: '1px solid #1E293B',
                    }}
                  >
                    <div>
                      <span style={{ fontSize: '0.7rem', fontWeight: 800, textTransform: 'uppercase', color: '#38BDF8' }}>
                        Editing Widget
                      </span>
                      <h4 style={{ margin: 0, fontSize: '1rem', fontWeight: 800, color: '#FFFFFF' }}>
                        {selectedElement.type.toUpperCase()}
                      </h4>
                    </div>

                    <div style={{ display: 'flex', gap: '4px' }}>
                      <button
                        type="button"
                        onClick={() => handleDuplicateElement(selectedElement!.id)}
                        style={{ background: '#1E293B', border: '1px solid #334155', color: '#fff', borderRadius: '4px', padding: '4px 8px', fontSize: '0.72rem', cursor: 'pointer' }}
                        title="Duplicate"
                      >
                        Duplicate
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteElement(selectedElement!.id)}
                        style={{ background: '#7F1D1D', border: 'none', color: '#FECACA', borderRadius: '4px', padding: '4px 8px', fontSize: '0.72rem', cursor: 'pointer' }}
                        title="Delete"
                      >
                        Delete
                      </button>
                    </div>
                  </div>

                  {/* Inspector Sub-Tabs */}
                  <div
                    style={{
                      display: 'flex',
                      backgroundColor: '#1E293B',
                      borderRadius: '6px',
                      padding: '2px',
                      marginBottom: '1.25rem',
                    }}
                  >
                    {(['content', 'style', 'advanced'] as const).map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => setInspectorSubTab(st)}
                        style={{
                          flex: 1,
                          padding: '6px',
                          border: 'none',
                          borderRadius: '4px',
                          backgroundColor: inspectorSubTab === st ? '#2563EB' : 'transparent',
                          color: inspectorSubTab === st ? '#FFFFFF' : '#94A3B8',
                          fontSize: '0.78rem',
                          fontWeight: 700,
                          textTransform: 'capitalize',
                          cursor: 'pointer',
                        }}
                      >
                        {st}
                      </button>
                    ))}
                  </div>

                  {/* SUB-TAB 1: CONTENT */}
                  {inspectorSubTab === 'content' && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                      {selectedElement.type === 'heading' && (
                        <>
                          <div>
                            <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, color: '#94A3B8', marginBottom: '4px' }}>
                              Heading Text
                            </label>
                            <input
                              type="text"
                              value={selectedElement.content.text || ''}
                              onChange={(e) => updateElement({ content: { ...selectedElement!.content, text: e.target.value } })}
                              style={{ width: '100%', padding: '8px 10px', backgroundColor: '#1E293B', border: '1px solid #334155', color: '#fff', borderRadius: '6px', fontSize: '0.85rem' }}
                            />
                          </div>
                          <div>
                            <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, color: '#94A3B8', marginBottom: '4px' }}>
                              HTML Heading Tag
                            </label>
                            <select
                              value={selectedElement.content.tag || 'h2'}
                              onChange={(e) => updateElement({ content: { ...selectedElement!.content, tag: e.target.value } })}
                              style={{ width: '100%', padding: '8px 10px', backgroundColor: '#1E293B', border: '1px solid #334155', color: '#fff', borderRadius: '6px', fontSize: '0.85rem' }}
                            >
                              <option value="h1">H1 - Main Banner Title</option>
                              <option value="h2">H2 - Major Section Title</option>
                              <option value="h3">H3 - Subsection Title</option>
                              <option value="h4">H4 - Card Title</option>
                            </select>
                          </div>
                        </>
                      )}

                      {selectedElement.type === 'text' && (
                        <div>
                          <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, color: '#94A3B8', marginBottom: '4px' }}>
                            HTML / Markdown Text
                          </label>
                          <textarea
                            rows={6}
                            value={selectedElement.content.html || ''}
                            onChange={(e) => updateElement({ content: { ...selectedElement!.content, html: e.target.value } })}
                            style={{ width: '100%', padding: '8px 10px', backgroundColor: '#1E293B', border: '1px solid #334155', color: '#fff', borderRadius: '6px', fontSize: '0.85rem', fontFamily: 'monospace' }}
                          />
                        </div>
                      )}

                      {selectedElement.type === 'button' && (
                        <>
                          <div>
                            <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, color: '#94A3B8', marginBottom: '4px' }}>
                              Button Label
                            </label>
                            <input
                              type="text"
                              value={selectedElement.content.label || ''}
                              onChange={(e) => updateElement({ content: { ...selectedElement!.content, label: e.target.value } })}
                              style={{ width: '100%', padding: '8px 10px', backgroundColor: '#1E293B', border: '1px solid #334155', color: '#fff', borderRadius: '6px', fontSize: '0.85rem' }}
                            />
                          </div>
                          <div>
                            <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, color: '#94A3B8', marginBottom: '4px' }}>
                              Destination URL
                            </label>
                            <input
                              type="text"
                              value={selectedElement.content.url || ''}
                              onChange={(e) => updateElement({ content: { ...selectedElement!.content, url: e.target.value } })}
                              style={{ width: '100%', padding: '8px 10px', backgroundColor: '#1E293B', border: '1px solid #334155', color: '#fff', borderRadius: '6px', fontSize: '0.85rem' }}
                            />
                          </div>
                          <div>
                            <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, color: '#94A3B8', marginBottom: '4px' }}>
                              Style Variant
                            </label>
                            <select
                              value={selectedElement.content.variant || 'primary'}
                              onChange={(e) => updateElement({ content: { ...selectedElement!.content, variant: e.target.value } })}
                              style={{ width: '100%', padding: '8px 10px', backgroundColor: '#1E293B', border: '1px solid #334155', color: '#fff', borderRadius: '6px', fontSize: '0.85rem' }}
                            >
                              <option value="primary">Neptune Primary Blue</option>
                              <option value="accent">Neptune Brand Red</option>
                              <option value="outline">Border Outline</option>
                            </select>
                          </div>
                        </>
                      )}

                      {selectedElement.type === 'image' && (
                        <>
                          <div>
                            <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, color: '#94A3B8', marginBottom: '4px' }}>
                              Image Source URL
                            </label>
                            <input
                              type="text"
                              value={selectedElement.content.url || ''}
                              onChange={(e) => updateElement({ content: { ...selectedElement!.content, url: e.target.value } })}
                              style={{ width: '100%', padding: '8px 10px', backgroundColor: '#1E293B', border: '1px solid #334155', color: '#fff', borderRadius: '6px', fontSize: '0.85rem' }}
                            />
                          </div>
                          <div>
                            <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, color: '#94A3B8', marginBottom: '4px' }}>
                              Alt Text
                            </label>
                            <input
                              type="text"
                              value={selectedElement.content.alt || ''}
                              onChange={(e) => updateElement({ content: { ...selectedElement!.content, alt: e.target.value } })}
                              style={{ width: '100%', padding: '8px 10px', backgroundColor: '#1E293B', border: '1px solid #334155', color: '#fff', borderRadius: '6px', fontSize: '0.85rem' }}
                            />
                          </div>
                        </>
                      )}

                      {selectedElement.type === 'hero' && (
                        <>
                          <div>
                            <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, color: '#94A3B8', marginBottom: '4px' }}>
                              Badge Eyebrow
                            </label>
                            <input
                              type="text"
                              value={selectedElement.content.badge || ''}
                              onChange={(e) => updateElement({ content: { ...selectedElement!.content, badge: e.target.value } })}
                              style={{ width: '100%', padding: '8px 10px', backgroundColor: '#1E293B', border: '1px solid #334155', color: '#fff', borderRadius: '6px', fontSize: '0.85rem' }}
                            />
                          </div>
                          <div>
                            <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, color: '#94A3B8', marginBottom: '4px' }}>
                              Main Hero Heading
                            </label>
                            <textarea
                              rows={2}
                              value={selectedElement.content.heading || ''}
                              onChange={(e) => updateElement({ content: { ...selectedElement!.content, heading: e.target.value } })}
                              style={{ width: '100%', padding: '8px 10px', backgroundColor: '#1E293B', border: '1px solid #334155', color: '#fff', borderRadius: '6px', fontSize: '0.85rem' }}
                            />
                          </div>
                          <div>
                            <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, color: '#94A3B8', marginBottom: '4px' }}>
                              Hero Subheading
                            </label>
                            <textarea
                              rows={3}
                              value={selectedElement.content.subheading || ''}
                              onChange={(e) => updateElement({ content: { ...selectedElement!.content, subheading: e.target.value } })}
                              style={{ width: '100%', padding: '8px 10px', backgroundColor: '#1E293B', border: '1px solid #334155', color: '#fff', borderRadius: '6px', fontSize: '0.85rem' }}
                            />
                          </div>
                          <div>
                            <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, color: '#94A3B8', marginBottom: '4px' }}>
                              Background Image URL
                            </label>
                            <input
                              type="text"
                              value={selectedElement.content.backgroundImage || ''}
                              onChange={(e) => updateElement({ content: { ...selectedElement!.content, backgroundImage: e.target.value } })}
                              style={{ width: '100%', padding: '8px 10px', backgroundColor: '#1E293B', border: '1px solid #334155', color: '#fff', borderRadius: '6px', fontSize: '0.85rem' }}
                            />
                          </div>
                        </>
                      )}

                      {selectedElement.type === 'html' && (
                        <div>
                          <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, color: '#94A3B8', marginBottom: '4px' }}>
                            Raw Custom HTML / Embed Code
                          </label>
                          <textarea
                            rows={8}
                            value={selectedElement.content.code || ''}
                            onChange={(e) => updateElement({ content: { ...selectedElement!.content, code: e.target.value } })}
                            style={{ width: '100%', padding: '8px 10px', backgroundColor: '#1E293B', border: '1px solid #334155', color: '#fff', borderRadius: '6px', fontSize: '0.85rem', fontFamily: 'monospace' }}
                          />
                        </div>
                      )}
                    </div>
                  )}

                  {/* SUB-TAB 2: STYLE & DESIGN */}
                  {inspectorSubTab === 'style' && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                      {/* Typography */}
                      <div>
                        <h5 style={{ margin: '0 0 8px 0', fontSize: '0.82rem', fontWeight: 800, color: '#F8FAFC' }}>
                          Typography
                        </h5>
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem', marginBottom: '0.5rem' }}>
                          <div>
                            <label style={{ fontSize: '0.72rem', color: '#94A3B8' }}>Font Size</label>
                            <input
                              type="text"
                              placeholder="e.g. 2rem, 16px"
                              value={selectedElement.style.fontSize || ''}
                              onChange={(e) => updateElement({ style: { ...selectedElement!.style, fontSize: e.target.value } })}
                              style={{ width: '100%', padding: '6px 8px', backgroundColor: '#1E293B', border: '1px solid #334155', color: '#fff', borderRadius: '4px', fontSize: '0.8rem' }}
                            />
                          </div>
                          <div>
                            <label style={{ fontSize: '0.72rem', color: '#94A3B8' }}>Font Weight</label>
                            <select
                              value={selectedElement.style.fontWeight || '400'}
                              onChange={(e) => updateElement({ style: { ...selectedElement!.style, fontWeight: e.target.value } })}
                              style={{ width: '100%', padding: '6px 8px', backgroundColor: '#1E293B', border: '1px solid #334155', color: '#fff', borderRadius: '4px', fontSize: '0.8rem' }}
                            >
                              <option value="400">Regular (400)</option>
                              <option value="600">SemiBold (600)</option>
                              <option value="700">Bold (700)</option>
                              <option value="800">ExtraBold (800)</option>
                              <option value="900">Black (900)</option>
                            </select>
                          </div>
                        </div>

                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
                          <div>
                            <label style={{ fontSize: '0.72rem', color: '#94A3B8' }}>Text Alignment</label>
                            <select
                              value={selectedElement.style.textAlign || 'left'}
                              onChange={(e) => updateElement({ style: { ...selectedElement!.style, textAlign: e.target.value as any } })}
                              style={{ width: '100%', padding: '6px 8px', backgroundColor: '#1E293B', border: '1px solid #334155', color: '#fff', borderRadius: '4px', fontSize: '0.8rem' }}
                            >
                              <option value="left">Left</option>
                              <option value="center">Center</option>
                              <option value="right">Right</option>
                              <option value="justify">Justify</option>
                            </select>
                          </div>
                          <div>
                            <label style={{ fontSize: '0.72rem', color: '#94A3B8' }}>Text Color</label>
                            <div style={{ display: 'flex', gap: '4px' }}>
                              <input
                                type="color"
                                value={selectedElement.style.textColor || '#0A1128'}
                                onChange={(e) => updateElement({ style: { ...selectedElement!.style, textColor: e.target.value } })}
                                style={{ width: 28, height: 28, border: 'none', borderRadius: 4, cursor: 'pointer' }}
                              />
                              <input
                                type="text"
                                value={selectedElement.style.textColor || '#0A1128'}
                                onChange={(e) => updateElement({ style: { ...selectedElement!.style, textColor: e.target.value } })}
                                style={{ flex: 1, padding: '4px 6px', backgroundColor: '#1E293B', border: '1px solid #334155', color: '#fff', borderRadius: '4px', fontSize: '0.8rem' }}
                              />
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Background */}
                      <div style={{ borderTop: '1px solid #1E293B', paddingTop: '0.75rem' }}>
                        <h5 style={{ margin: '0 0 8px 0', fontSize: '0.82rem', fontWeight: 800, color: '#F8FAFC' }}>
                          Background Color
                        </h5>
                        <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                          <input
                            type="color"
                            value={selectedElement.style.backgroundColor || '#ffffff'}
                            onChange={(e) => updateElement({ style: { ...selectedElement!.style, backgroundColor: e.target.value } })}
                            style={{ width: 32, height: 32, border: 'none', borderRadius: 4, cursor: 'pointer' }}
                          />
                          <input
                            type="text"
                            placeholder="e.g. #FFFFFF or transparent"
                            value={selectedElement.style.backgroundColor || ''}
                            onChange={(e) => updateElement({ style: { ...selectedElement!.style, backgroundColor: e.target.value } })}
                            style={{ flex: 1, padding: '6px 8px', backgroundColor: '#1E293B', border: '1px solid #334155', color: '#fff', borderRadius: '4px', fontSize: '0.8rem' }}
                          />
                        </div>
                      </div>

                      {/* Spacing (Padding & Margin) */}
                      <div style={{ borderTop: '1px solid #1E293B', paddingTop: '0.75rem' }}>
                        <h5 style={{ margin: '0 0 8px 0', fontSize: '0.82rem', fontWeight: 800, color: '#F8FAFC' }}>
                          Padding (px)
                        </h5>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '4px' }}>
                          {['paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft'].map((pKey) => (
                            <div key={pKey}>
                              <label style={{ fontSize: '0.65rem', color: '#94A3B8' }}>{pKey.replace('padding', '')}</label>
                              <input
                                type="text"
                                placeholder="0px"
                                value={(selectedElement!.style as any)[pKey] || ''}
                                onChange={(e) => updateElement({ style: { ...selectedElement!.style, [pKey]: e.target.value } })}
                                style={{ width: '100%', padding: '4px 6px', backgroundColor: '#1E293B', border: '1px solid #334155', color: '#fff', borderRadius: '4px', fontSize: '0.78rem' }}
                              />
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Borders & Radius */}
                      <div style={{ borderTop: '1px solid #1E293B', paddingTop: '0.75rem' }}>
                        <h5 style={{ margin: '0 0 8px 0', fontSize: '0.82rem', fontWeight: 800, color: '#F8FAFC' }}>
                          Border & Radius
                        </h5>
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
                          <div>
                            <label style={{ fontSize: '0.72rem', color: '#94A3B8' }}>Border Radius</label>
                            <input
                              type="text"
                              placeholder="e.g. 8px, 12px"
                              value={selectedElement.style.borderRadius || ''}
                              onChange={(e) => updateElement({ style: { ...selectedElement!.style, borderRadius: e.target.value } })}
                              style={{ width: '100%', padding: '6px 8px', backgroundColor: '#1E293B', border: '1px solid #334155', color: '#fff', borderRadius: '4px', fontSize: '0.8rem' }}
                            />
                          </div>
                          <div>
                            <label style={{ fontSize: '0.72rem', color: '#94A3B8' }}>Box Shadow</label>
                            <select
                              value={selectedElement.style.boxShadow || ''}
                              onChange={(e) => updateElement({ style: { ...selectedElement!.style, boxShadow: e.target.value } })}
                              style={{ width: '100%', padding: '6px 8px', backgroundColor: '#1E293B', border: '1px solid #334155', color: '#fff', borderRadius: '4px', fontSize: '0.8rem' }}
                            >
                              <option value="">None</option>
                              <option value="0 4px 14px rgba(0,0,0,0.06)">Subtle</option>
                              <option value="0 10px 25px rgba(0,0,0,0.1)">Medium</option>
                              <option value="0 20px 40px rgba(0,0,0,0.2)">Heavy Elevation</option>
                            </select>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* SUB-TAB 3: ADVANCED & CUSTOM CODING */}
                  {inspectorSubTab === 'advanced' && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                      <div>
                        <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, color: '#94A3B8', marginBottom: '4px' }}>
                          CSS Class Names
                        </label>
                        <input
                          type="text"
                          placeholder="e.g. custom-banner glow-effect"
                          value={selectedElement.cssClass || ''}
                          onChange={(e) => updateElement({ cssClass: e.target.value })}
                          style={{ width: '100%', padding: '8px 10px', backgroundColor: '#1E293B', border: '1px solid #334155', color: '#fff', borderRadius: '6px', fontSize: '0.85rem' }}
                        />
                      </div>

                      <div>
                        <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, color: '#94A3B8', marginBottom: '4px' }}>
                          Element-Level Direct Custom CSS
                        </label>
                        <textarea
                          rows={6}
                          placeholder="filter: drop-shadow(0 4px 8px rgba(0,0,0,0.1));&#10;transition: all 0.3s ease;"
                          value={selectedElement.customCss || ''}
                          onChange={(e) => updateElement({ customCss: e.target.value })}
                          style={{ width: '100%', padding: '8px 10px', backgroundColor: '#1E293B', border: '1px solid #334155', color: '#38BDF8', borderRadius: '6px', fontSize: '0.85rem', fontFamily: 'monospace' }}
                        />
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* TAB 3: GLOBAL PAGE CODING (CUSTOM CSS & JAVASCRIPT) */}
          {sidebarTab === 'code' && (
            <div style={{ padding: '1.25rem', overflowY: 'auto' }}>
              <div style={{ marginBottom: '1.25rem' }}>
                <h4 style={{ margin: '0 0 4px 0', fontSize: '0.9rem', fontWeight: 800, color: '#F8FAFC' }}>
                  Direct Code Customizer
                </h4>
                <p style={{ margin: 0, fontSize: '0.75rem', color: '#94A3B8' }}>
                  Write page-wide CSS styling rules and JavaScript routines injected directly into the live page.
                </p>
              </div>

              <div style={{ marginBottom: '1.5rem' }}>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 800, color: '#38BDF8', marginBottom: '6px' }}>
                  🎨 Page-Wide Custom CSS
                </label>
                <textarea
                  rows={10}
                  value={pageData.customCss}
                  onChange={(e) => setPageData({ ...pageData, customCss: e.target.value })}
                  placeholder={`/* Example custom CSS */\n.lead-form-widget button:hover {\n  filter: brightness(1.15);\n}\n.hero-element-container h1 {\n  letter-spacing: -0.5px;\n}`}
                  style={{
                    width: '100%',
                    padding: '10px 12px',
                    backgroundColor: '#1E293B',
                    border: '1px solid #334155',
                    borderRadius: '6px',
                    color: '#38BDF8',
                    fontFamily: 'monospace',
                    fontSize: '0.82rem',
                    lineHeight: 1.5,
                  }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 800, color: '#FACC15', marginBottom: '6px' }}>
                  ⚡ Page-Wide Custom JavaScript
                </label>
                <textarea
                  rows={8}
                  value={pageData.customJs}
                  onChange={(e) => setPageData({ ...pageData, customJs: e.target.value })}
                  placeholder={`/* Custom JS scripts */\nconsole.log("Custom script executed on page: " + window.location.pathname);`}
                  style={{
                    width: '100%',
                    padding: '10px 12px',
                    backgroundColor: '#1E293B',
                    border: '1px solid #334155',
                    borderRadius: '6px',
                    color: '#FDE047',
                    fontFamily: 'monospace',
                    fontSize: '0.82rem',
                    lineHeight: 1.5,
                  }}
                />
              </div>
            </div>
          )}

          {/* TAB 4: PAGE SETTINGS */}
          {sidebarTab === 'settings' && (
            <div style={{ padding: '1.25rem', overflowY: 'auto' }}>
              <div style={{ marginBottom: '1.25rem' }}>
                <h4 style={{ margin: '0 0 4px 0', fontSize: '0.9rem', fontWeight: 800, color: '#F8FAFC' }}>
                  Page Attributes & Settings
                </h4>
                <p style={{ margin: 0, fontSize: '0.75rem', color: '#94A3B8' }}>
                  Configure page title, URL routing slug, publishing status, and layout template.
                </p>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#94A3B8', marginBottom: '4px' }}>
                    Page Title
                  </label>
                  <input
                    type="text"
                    value={pageData.title}
                    onChange={(e) => setPageData({ ...pageData, title: e.target.value })}
                    style={{ width: '100%', padding: '8px 10px', backgroundColor: '#1E293B', border: '1px solid #334155', color: '#fff', borderRadius: '6px', fontSize: '0.85rem' }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#94A3B8', marginBottom: '4px' }}>
                    URL Route Slug (/p/...)
                  </label>
                  <input
                    type="text"
                    value={pageData.slug}
                    onChange={(e) => setPageData({ ...pageData, slug: e.target.value })}
                    style={{ width: '100%', padding: '8px 10px', backgroundColor: '#1E293B', border: '1px solid #334155', color: '#fff', borderRadius: '6px', fontSize: '0.85rem' }}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#94A3B8', marginBottom: '4px' }}>
                    Publishing Status
                  </label>
                  <select
                    value={pageData.status}
                    onChange={(e) => setPageData({ ...pageData, status: e.target.value })}
                    style={{ width: '100%', padding: '8px 10px', backgroundColor: '#1E293B', border: '1px solid #334155', color: '#fff', borderRadius: '6px', fontSize: '0.85rem' }}
                  >
                    <option value="published">Published (Live Online)</option>
                    <option value="draft">Draft (Private)</option>
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, color: '#94A3B8', marginBottom: '4px' }}>
                    Template Style
                  </label>
                  <select
                    value={pageData.template}
                    onChange={(e) => setPageData({ ...pageData, template: e.target.value })}
                    style={{ width: '100%', padding: '8px 10px', backgroundColor: '#1E293B', border: '1px solid #334155', color: '#fff', borderRadius: '6px', fontSize: '0.85rem' }}
                  >
                    <option value="landing">Full Landing Page (Dynamic)</option>
                    <option value="full-width">Full Width Container</option>
                    <option value="default">Standard Content Container</option>
                  </select>
                </div>
              </div>
            </div>
          )}
        </aside>

        {/* =====================================================================
            CENTER CANVAS: LIVE RESPONSIVE WORKSPACE
            ===================================================================== */}
        <main
          style={{
            flex: 1,
            backgroundColor: '#020617',
            overflowY: 'auto',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            padding: '2rem 1rem',
          }}
          onClick={() => {
            setSelectedElementId(null);
            setSelectedSectionId(null);
          }}
        >
          {/* Responsive Canvas Frame */}
          <div
            style={{
              width: viewport === 'desktop' ? '100%' : viewport === 'tablet' ? '768px' : '390px',
              maxWidth: viewport === 'desktop' ? '1240px' : undefined,
              backgroundColor: '#FFFFFF',
              color: '#0F172A',
              borderRadius: viewport === 'desktop' ? '8px' : '16px',
              boxShadow: '0 20px 50px rgba(0,0,0,0.5)',
              overflow: 'hidden',
              transition: 'width 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
              position: 'relative',
              minHeight: '80vh',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Injected Page Custom CSS */}
            {pageData.customCss && <style dangerouslySetInnerHTML={{ __html: pageData.customCss }} />}

            {/* SECTIONS LIST */}
            {pageData.sections.map((section, sIdx) => {
              const isSectionSelected = selectedSectionId === section.id;
              const sectionStyle = compileInlineStyles(section.style);

              return (
                <div
                  key={section.id}
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedSectionId(section.id);
                    setSelectedElementId(null);
                  }}
                  style={{
                    position: 'relative',
                    outline: isSectionSelected ? '2px solid #0284C7' : '1px dashed #CBD5E1',
                    outlineOffset: '-1px',
                    transition: 'outline 0.15s ease',
                    ...sectionStyle,
                  }}
                >
                  {/* Section Top Action Bar */}
                  <div
                    style={{
                      position: 'absolute',
                      top: '4px',
                      left: '8px',
                      backgroundColor: isSectionSelected ? '#0284C7' : 'rgba(15, 23, 42, 0.75)',
                      color: '#FFFFFF',
                      borderRadius: '4px',
                      padding: '2px 8px',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '8px',
                      fontSize: '0.68rem',
                      fontWeight: 800,
                      zIndex: 20,
                      backdropFilter: 'blur(4px)',
                    }}
                    onClick={(e) => e.stopPropagation()}
                  >
                    <span>SECTION ({section.layout})</span>
                    <button
                      type="button"
                      title="Move Up"
                      onClick={() => handleMoveSection(section.id, 'up')}
                      style={{ background: 'none', border: 'none', color: '#fff', cursor: 'pointer', padding: '0 2px' }}
                    >
                      ▲
                    </button>
                    <button
                      type="button"
                      title="Move Down"
                      onClick={() => handleMoveSection(section.id, 'down')}
                      style={{ background: 'none', border: 'none', color: '#fff', cursor: 'pointer', padding: '0 2px' }}
                    >
                      ▼
                    </button>
                    <button
                      type="button"
                      title="Duplicate Section"
                      onClick={() => handleDuplicateSection(section.id)}
                      style={{ background: 'none', border: 'none', color: '#fff', cursor: 'pointer', padding: '0 2px' }}
                    >
                      ⧉
                    </button>
                    <button
                      type="button"
                      title="Delete Section"
                      onClick={() => handleDeleteSection(section.id)}
                      style={{ background: 'none', border: 'none', color: '#FCA5A5', cursor: 'pointer', padding: '0 2px' }}
                    >
                      ✕
                    </button>
                  </div>

                  {/* Columns Grid */}
                  <div
                    style={{
                      maxWidth: section.containerWidth === 'full' ? '100%' : '1200px',
                      margin: '0 auto',
                      display: 'flex',
                      flexWrap: 'wrap',
                      gap: '1.5rem',
                      paddingTop: '20px',
                    }}
                  >
                    {section.columns.map((col) => {
                      const colFlexBasis = col.widthPercent ? `calc(${col.widthPercent}% - 1rem)` : '100%';

                      return (
                        <div
                          key={col.id}
                          style={{
                            flex: `1 1 ${colFlexBasis}`,
                            minWidth: viewport === 'mobile' ? '100%' : '260px',
                            border: '1px dashed #E2E8F0',
                            borderRadius: '6px',
                            padding: '12px',
                            position: 'relative',
                            display: 'flex',
                            flexDirection: 'column',
                          }}
                        >
                          {/* Column Elements */}
                          {col.elements.map((el) => (
                            <ElementRenderer
                              key={el.id}
                              element={el}
                              isEditing={true}
                              isSelected={selectedElementId === el.id}
                              onSelect={() => {
                                setSelectedElementId(el.id);
                                setSelectedSectionId(null);
                                setSidebarTab('inspector');
                              }}
                              onMoveUp={() => handleMoveElement(el.id, 'up')}
                              onMoveDown={() => handleMoveElement(el.id, 'down')}
                              onDuplicate={() => handleDuplicateElement(el.id)}
                              onDelete={() => handleDeleteElement(el.id)}
                            />
                          ))}

                          {/* Quick Add Widget Button inside this specific Column */}
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setTargetColumnId(col.id);
                              setSidebarTab('widgets');
                            }}
                            style={{
                              marginTop: '8px',
                              padding: '8px',
                              border: '1px dashed #94A3B8',
                              borderRadius: '6px',
                              backgroundColor: 'transparent',
                              color: '#64748B',
                              fontSize: '0.78rem',
                              fontWeight: 700,
                              cursor: 'pointer',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              gap: '4px',
                            }}
                          >
                            <span>+ Add Element to Column</span>
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}

            {/* Bottom Add Section Button */}
            <div
              style={{
                padding: '2.5rem',
                borderTop: '2px dashed #CBD5E1',
                textAlign: 'center',
                backgroundColor: '#F8FAFC',
              }}
            >
              <button
                type="button"
                onClick={() => setShowAddSectionModal(true)}
                style={{
                  backgroundColor: '#D32628',
                  color: '#FFFFFF',
                  border: 'none',
                  borderRadius: '9999px',
                  padding: '12px 28px',
                  fontWeight: 800,
                  fontSize: '0.9rem',
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '8px',
                  boxShadow: '0 4px 14px rgba(211, 38, 40, 0.3)',
                }}
              >
                <span>+</span> Add Section
              </button>
            </div>
          </div>
        </main>
      </div>

      {/* =========================================================================
          3. ADD SECTION MODAL (SELECT COLUMN STRUCTURE)
          ========================================================================= */}
      {showAddSectionModal && (
        <div
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: 'rgba(0,0,0,0.7)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 200,
          }}
          onClick={() => setShowAddSectionModal(false)}
        >
          <div
            style={{
              backgroundColor: '#0F172A',
              border: '1px solid #1E293B',
              borderRadius: '12px',
              padding: '24px',
              maxWidth: '620px',
              width: '90vw',
              color: '#F8FAFC',
              boxShadow: '0 25px 50px rgba(0,0,0,0.5)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
              <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 800 }}>
                Select Section Structure
              </h3>
              <button
                type="button"
                onClick={() => setShowAddSectionModal(false)}
                style={{ background: 'none', border: 'none', color: '#94A3B8', fontSize: '1.2rem', cursor: 'pointer' }}
              >
                ✕
              </button>
            </div>

            <p style={{ margin: '0 0 1.5rem 0', fontSize: '0.82rem', color: '#94A3B8' }}>
              Choose the column layout for your new section. You can reorder, resize, and style it anytime.
            </p>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '1rem' }}>
              {[
                { layout: '1-col', label: '1 Column (100%)', cols: [100] },
                { layout: '2-col', label: '2 Columns (50 / 50)', cols: [50, 50] },
                { layout: '3-col', label: '3 Columns (33 / 33 / 33)', cols: [33, 33, 33] },
                { layout: '4-col', label: '4 Columns (25% each)', cols: [25, 25, 25, 25] },
                { layout: '1-2-col', label: 'Sidebar (33 / 66)', cols: [33, 67] },
                { layout: '2-1-col', label: 'Sidebar (66 / 33)', cols: [67, 33] },
              ].map((item) => (
                <button
                  key={item.layout}
                  type="button"
                  onClick={() => handleAddSection(item.layout as any)}
                  style={{
                    padding: '16px 12px',
                    backgroundColor: '#1E293B',
                    border: '1px solid #334155',
                    borderRadius: '8px',
                    cursor: 'pointer',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: '10px',
                    color: '#F8FAFC',
                  }}
                  onMouseEnter={(e) => (e.currentTarget.style.borderColor = '#38BDF8')}
                  onMouseLeave={(e) => (e.currentTarget.style.borderColor = '#334155')}
                >
                  {/* Mini Visual Col preview */}
                  <div style={{ display: 'flex', gap: '3px', width: '100%', height: '36px' }}>
                    {item.cols.map((c, i) => (
                      <div
                        key={i}
                        style={{
                          flex: c,
                          backgroundColor: '#334155',
                          borderRadius: '4px',
                        }}
                      />
                    ))}
                  </div>
                  <span style={{ fontSize: '0.78rem', fontWeight: 700 }}>{item.label}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
