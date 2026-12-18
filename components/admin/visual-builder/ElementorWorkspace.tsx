'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';
import Link from 'next/link';
import {
  BuilderDevice,
  createDefaultSection,
  createDefaultWidget,
  DEFAULT_GLOBAL_DESIGN_TOKENS,
  ElementStyle,
  generateDefaultId,
  GlobalDesignTokens,
  PageElement,
  PageSection,
  WIDGET_CATALOG,
  WidgetType,
} from './builderTypes';
import ElementRenderer, { compileInlineStyles } from './ElementRenderer';
import { adminFetch } from '@/lib/adminApi';

export interface BuilderPageSettings {
  title: string;
  slug: string;
  status: string;
  headerVisible: boolean;
  footerVisible: boolean;
  sidebarVisible: boolean;
  contentWidth: string;
  fullWidth: boolean;
  customCss: string;
  customJs: string;
  cssClass: string;
}

interface ElementorWorkspaceProps {
  entityType: string;
  entityId: string;
  initialSections: PageSection[];
  initialSettings: BuilderPageSettings;
  liveUrl: string;
  backHref: string;
  revisions?: any[];
  canEditJs?: boolean;
  onSavePayload: (payload: {
    sections: PageSection[];
    settings: BuilderPageSettings;
    targetStatus?: string;
  }) => Promise<{ ok: boolean; message?: string }>;
  onRestoreRevision?: (revisionId: string) => Promise<void>;
}

export default function ElementorWorkspace({
  entityType,
  entityId,
  initialSections,
  initialSettings,
  liveUrl,
  backHref,
  revisions = [],
  canEditJs = false,
  onSavePayload,
  onRestoreRevision,
}: ElementorWorkspaceProps) {
  const [sections, setSections] = useState<PageSection[]>(initialSections);
  const [settings, setSettings] = useState<BuilderPageSettings>(initialSettings);

  // Undo / Redo Stacks
  const [historyPast, setHistoryPast] = useState<PageSection[][]>([]);
  const [historyFuture, setHistoryFuture] = useState<PageSection[][]>([]);

  // Selection & Clipboard
  const [selectedSectionId, setSelectedSectionId] = useState<string | null>(initialSections[0]?.id || null);
  const [selectedElementId, setSelectedElementId] = useState<string | null>(null);
  const [copiedElement, setCopiedElement] = useState<PageElement | null>(null);

  // Panels & Modals
  const [leftTab, setLeftTab] = useState<'elements' | 'inspector' | 'global' | 'settings'>('elements');
  const [inspectorTab, setInspectorTab] = useState<'content' | 'style' | 'advanced'>('content');
  const [leftCollapsed, setLeftCollapsed] = useState(false);
  const [showNavigator, setShowNavigator] = useState(false);
  const [showTemplatesModal, setShowTemplatesModal] = useState(false);
  const [showHistoryDrawer, setShowHistoryDrawer] = useState(false);
  const [showPublishConfirm, setShowPublishConfirm] = useState(false);
  const [previewDevice, setPreviewDevice] = useState<BuilderDevice>('desktop');
  const [saveTemplateDialog, setSaveTemplateDialog] = useState<{
    templateType: 'page' | 'section';
    sectionsPayload: PageSection[];
    name: string;
  } | null>(null);

  // Drag-and-drop state
  const [dragPayload, setDragPayload] = useState<
    | { kind: 'new_widget'; widgetType: WidgetType }
    | { kind: 'move_widget'; fromSecId: string; fromColId: string; elemId: string }
    | { kind: 'move_section'; fromSecIdx: number }
    | null
  >(null);
  const [hoverDropColId, setHoverDropColId] = useState<string | null>(null);

  // Catalog & Global Styles & Media Picker
  const [widgetSearch, setWidgetSearch] = useState('');
  const [widgetCategory, setWidgetCategory] = useState<string>('All');
  const [globalTokens, setGlobalTokens] = useState<GlobalDesignTokens>(DEFAULT_GLOBAL_DESIGN_TOKENS);
  const [savedTemplates, setSavedTemplates] = useState<any[]>([]);
  const [mediaAssets, setMediaAssets] = useState<any[]>([]);
  const [mediaPickerTarget, setMediaPickerTarget] = useState<string | null>(null);

  // Save & Autosave States
  const [saving, setSaving] = useState(false);
  const [autosaveStatus, setAutosaveStatus] = useState<string>('');
  const [toastMsg, setToastMsg] = useState<string>('');
  const isDirtyRef = useRef(false);

  const commitSections = useCallback((nextSections: PageSection[]) => {
    setSections((prev) => {
      setHistoryPast((past) => [...past.slice(-29), prev]);
      setHistoryFuture([]);
      isDirtyRef.current = true;
      return nextSections;
    });
  }, []);

  const handleUndo = useCallback(() => {
    setHistoryPast((past) => {
      if (past.length === 0) return past;
      const previous = past[past.length - 1];
      setSections((curr) => {
        setHistoryFuture((fut) => [curr, ...fut]);
        return previous;
      });
      isDirtyRef.current = true;
      return past.slice(0, -1);
    });
  }, []);

  const handleRedo = useCallback(() => {
    setHistoryFuture((fut) => {
      if (fut.length === 0) return fut;
      const next = fut[0];
      setSections((curr) => {
        setHistoryPast((past) => [...past, curr]);
        return next;
      });
      isDirtyRef.current = true;
      return fut.slice(1);
    });
  }, []);

  // Keyboard shortcuts Ctrl+Z / Ctrl+Y / Escape
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setShowTemplatesModal(false);
        setShowPublishConfirm(false);
        setMediaPickerTarget(null);
        setSaveTemplateDialog(null);
        if (!['INPUT', 'TEXTAREA', 'SELECT'].includes((e.target as HTMLElement)?.tagName)) {
          setSelectedElementId(null);
        }
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !e.shiftKey) {
        if (['INPUT', 'TEXTAREA'].includes((e.target as HTMLElement)?.tagName)) return;
        e.preventDefault();
        handleUndo();
      } else if ((e.ctrlKey || e.metaKey) && (e.key.toLowerCase() === 'y' || (e.shiftKey && e.key.toLowerCase() === 'z'))) {
        if (['INPUT', 'TEXTAREA'].includes((e.target as HTMLElement)?.tagName)) return;
        e.preventDefault();
        handleRedo();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleUndo, handleRedo]);

  // Load saved templates & global design tokens
  useEffect(() => {
    adminFetch('/api/templates/?designTokens=1')
      .then((res) => (res.ok ? res.json() : ({} as any)))
      .then((d: any) => {
        if (d.templates) setSavedTemplates(d.templates);
        if (d.designTokens) setGlobalTokens(d.designTokens);
      })
      .catch(() => {});
  }, []);

  // Safe local draft autosave every 15s (NEVER auto-publishes!)
  useEffect(() => {
    const timer = setInterval(() => {
      if (!isDirtyRef.current) return;
      try {
        localStorage.setItem(
          `napl_vb_autosave_${entityType}_${entityId}`,
          JSON.stringify({ sections, settings, savedAt: new Date().toISOString() })
        );
        setAutosaveStatus(`Draft autosaved at ${new Date().toLocaleTimeString()}`);
        isDirtyRef.current = false;
      } catch {}
    }, 15_000);
    return () => clearInterval(timer);
  }, [sections, settings, entityType, entityId]);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(''), 3200);
  };

  // Locate selected node safely with proper TypeScript narrowing
  const { selectedSection, selectedElement, selectedLocation } = (() => {
    let foundSection: PageSection | null = sections.find((s) => s.id === selectedSectionId) || null;
    let foundElement: PageElement | null = null;
    let foundLocation: { secIdx: number; colIdx: number; elIdx: number } | null = null;

    if (selectedElementId) {
      for (let secIdx = 0; secIdx < sections.length; secIdx++) {
        const sec = sections[secIdx];
        for (let colIdx = 0; colIdx < sec.columns.length; colIdx++) {
          const col = sec.columns[colIdx];
          for (let elIdx = 0; elIdx < col.elements.length; elIdx++) {
            const el = col.elements[elIdx];
            if (el.id === selectedElementId) {
              foundElement = el;
              foundSection = sec;
              foundLocation = { secIdx, colIdx, elIdx };
              break;
            }
          }
          if (foundElement) break;
        }
        if (foundElement) break;
      }
    }

    return {
      selectedSection: foundSection,
      selectedElement: foundElement,
      selectedLocation: foundLocation,
    };
  })();

  // Element Mutation Helpers
  const updateSelectedElement = (patch: Partial<PageElement>) => {
    if (!selectedLocation) return;
    const { secIdx, colIdx, elIdx } = selectedLocation;
    const next = sections.map((s, si) =>
      si !== secIdx
        ? s
        : {
            ...s,
            columns: s.columns.map((c, ci) =>
              ci !== colIdx
                ? c
                : {
                    ...c,
                    elements: c.elements.map((el, ei) => (ei !== elIdx ? el : { ...el, ...patch })),
                  }
            ),
          }
    );
    commitSections(next);
  };

  const updateSelectedElementContent = (contentPatch: Record<string, any>) => {
    if (!selectedElement) return;
    updateSelectedElement({ content: { ...selectedElement.content, ...contentPatch } });
  };

  const updateSelectedElementStyle = (stylePatch: Partial<ElementStyle>) => {
    if (!selectedElement) return;
    if (previewDevice !== 'desktop') {
      const prevResp = selectedElement.style.responsive || {};
      const devKey = previewDevice;
      updateSelectedElement({
        style: {
          ...selectedElement.style,
          responsive: {
            ...prevResp,
            [devKey]: {
              ...(prevResp[devKey] || {}),
              ...stylePatch,
            },
          },
        },
      });
    } else {
      updateSelectedElement({ style: { ...selectedElement.style, ...stylePatch } });
    }
  };

  const updateSelectedSection = (patch: Partial<PageSection>) => {
    if (!selectedSection) return;
    const targetId = selectedSection.id;
    commitSections(sections.map((s) => (s.id === targetId ? { ...s, ...patch } : s)));
  };

  const insertWidgetIntoColumn = (secId: string, colId: string, widgetType: WidgetType) => {
    const newEl = createDefaultWidget(widgetType);
    const next = sections.map((s) =>
      s.id !== secId
        ? s
        : {
            ...s,
            columns: s.columns.map((c) => (c.id !== colId ? c : { ...c, elements: [...c.elements, newEl] })),
          }
    );
    commitSections(next);
    setSelectedSectionId(secId);
    setSelectedElementId(newEl.id);
    setLeftTab('inspector');
  };

  const addWidgetToActiveOrNewSection = (widgetType: WidgetType) => {
    if (selectedSection && selectedSection.columns.length > 0) {
      const targetCol = selectedLocation
        ? selectedSection.columns[selectedLocation.colIdx]
        : selectedSection.columns[0];
      insertWidgetIntoColumn(selectedSection.id, targetCol.id, widgetType);
    } else {
      const newSec = createDefaultSection('1-col');
      const w = createDefaultWidget(widgetType);
      newSec.columns[0].elements = [w];
      commitSections([...sections, newSec]);
      setSelectedSectionId(newSec.id);
      setSelectedElementId(w.id);
      setLeftTab('inspector');
    }
  };

  const handleDropOnColumn = (targetSecId: string, targetColId: string) => {
    setHoverDropColId(null);
    if (!dragPayload) return;
    if (dragPayload.kind === 'new_widget') {
      insertWidgetIntoColumn(targetSecId, targetColId, dragPayload.widgetType);
    } else if (dragPayload.kind === 'move_widget') {
      let movedEl: PageElement | null = null;
      const stripped = sections.map((s) => ({
        ...s,
        columns: s.columns.map((c) => {
          const found = c.elements.find((el) => el.id === dragPayload.elemId);
          if (found) movedEl = found;
          return { ...c, elements: c.elements.filter((el) => el.id !== dragPayload.elemId) };
        }),
      }));
      if (movedEl) {
        const placed = stripped.map((s) =>
          s.id !== targetSecId
            ? s
            : {
                ...s,
                columns: s.columns.map((c) => (c.id !== targetColId ? c : { ...c, elements: [...c.elements, movedEl!] })),
              }
        );
        commitSections(placed);
      }
    }
    setDragPayload(null);
  };

  const handleDropSectionReorder = (targetSecIdx: number) => {
    if (!dragPayload || dragPayload.kind !== 'move_section' || dragPayload.fromSecIdx === targetSecIdx) return;
    const next = [...sections];
    const [moved] = next.splice(dragPayload.fromSecIdx, 1);
    next.splice(targetSecIdx, 0, moved);
    commitSections(next);
    setDragPayload(null);
  };

  const moveElementInCol = (secIdx: number, colIdx: number, elIdx: number, dir: -1 | 1) => {
    const col = sections[secIdx].columns[colIdx];
    const target = elIdx + dir;
    if (target < 0 || target >= col.elements.length) return;
    const nextEls = [...col.elements];
    [nextEls[elIdx], nextEls[target]] = [nextEls[target], nextEls[elIdx]];
    commitSections(
      sections.map((s, si) =>
        si !== secIdx
          ? s
          : { ...s, columns: s.columns.map((c, ci) => (ci !== colIdx ? c : { ...c, elements: nextEls })) }
      )
    );
  };

  const duplicateElementInCol = (secIdx: number, colIdx: number, elIdx: number) => {
    const src = sections[secIdx].columns[colIdx].elements[elIdx];
    const clone: PageElement = { ...JSON.parse(JSON.stringify(src)), id: generateDefaultId(src.type) };
    const nextEls = [...sections[secIdx].columns[colIdx].elements];
    nextEls.splice(elIdx + 1, 0, clone);
    commitSections(
      sections.map((s, si) =>
        si !== secIdx ? s : { ...s, columns: s.columns.map((c, ci) => (ci !== colIdx ? c : { ...c, elements: nextEls })) }
      )
    );
    setSelectedElementId(clone.id);
  };

  const deleteElementInCol = (secIdx: number, colIdx: number, elIdx: number) => {
    const targetId = sections[secIdx].columns[colIdx].elements[elIdx]?.id;
    commitSections(
      sections.map((s, si) =>
        si !== secIdx
          ? s
          : { ...s, columns: s.columns.map((c, ci) => (ci !== colIdx ? c : { ...c, elements: c.elements.filter((_, ei) => ei !== elIdx) })) }
      )
    );
    if (selectedElementId === targetId) setSelectedElementId(null);
  };

  const saveAsTemplate = (templateType: 'page' | 'section', payloadSections: PageSection[], defaultName: string) => {
    setSaveTemplateDialog({
      templateType,
      sectionsPayload: payloadSections,
      name: defaultName,
    });
  };

  const submitSaveTemplateDialog = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!saveTemplateDialog || !saveTemplateDialog.name.trim()) return;
    const { templateType, sectionsPayload, name } = saveTemplateDialog;
    const res = await adminFetch('/api/templates/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: name.trim(),
        templateType,
        category: templateType === 'section' ? 'reusable_section' : 'page_layout',
        isGlobal: templateType === 'section',
        contentJson: sectionsPayload,
      }),
    });
    if (res.ok) {
      const d = await res.json();
      setSavedTemplates((prev) => [d.template, ...prev]);
      setSaveTemplateDialog(null);
      showToast(`Saved "${name.trim()}" to Reusable Templates!`);
    } else {
      showToast('Failed to save template.');
    }
  };

  const saveGlobalDesign = async () => {
    const res = await adminFetch('/api/templates/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'save_design_tokens', designTokens: globalTokens }),
    });
    if (res.ok) showToast('Global Design System updated across live website!');
  };

  const openMediaPickerFor = async (fieldKey: string) => {
    setMediaPickerTarget(fieldKey);
    if (mediaAssets.length === 0) {
      const res = await adminFetch('/api/media/?type=image&limit=60');
      if (res.ok) {
        const d = await res.json();
        setMediaAssets(d.media || []);
      }
    }
  };

  const performSave = async (targetStatus?: string) => {
    setSaving(true);
    try {
      const finalSettings = targetStatus ? { ...settings, status: targetStatus } : settings;
      const result = await onSavePayload({ sections, settings: finalSettings, targetStatus });
      if (result.ok) {
        if (targetStatus) setSettings(finalSettings);
        isDirtyRef.current = false;
        showToast(result.message || (targetStatus === 'published' ? 'Published live!' : 'Draft saved!'));
      } else {
        showToast(result.message || 'Save failed.');
      }
    } finally {
      setSaving(false);
      setShowPublishConfirm(false);
    }
  };

  const filteredWidgets = WIDGET_CATALOG.filter((w) => {
    if (widgetCategory !== 'All' && w.category !== widgetCategory) return false;
    if (widgetSearch.trim() && !`${w.label} ${w.description} ${w.category}`.toLowerCase().includes(widgetSearch.trim().toLowerCase())) {
      return false;
    }
    return true;
  });

  const canvasMaxWidth = previewDevice === 'mobile' ? '390px' : previewDevice === 'tablet' ? '768px' : '100%';
  const activeStyleTarget: ElementStyle = selectedElement ? selectedElement.style : selectedSection?.style || {};
  const deviceStyle: Record<string, any> =
    previewDevice === 'desktop'
      ? activeStyleTarget
      : { ...activeStyleTarget, ...(activeStyleTarget.responsive?.[previewDevice] || {}) };

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 90,
        display: 'flex',
        flexDirection: 'column',
        backgroundColor: '#E2E8F0',
        fontFamily: 'Inter, system-ui, sans-serif',
      }}
    >
      {/* Inject Global Design Tokens CSS variables into live canvas */}
      <style>{`
        .vb-canvas-scope {
          --vb-primary: ${globalTokens.primaryColor};
          --vb-secondary: ${globalTokens.secondaryColor};
          --vb-accent: ${globalTokens.accentColor};
          --vb-text: ${globalTokens.textColor};
          --vb-bg: ${globalTokens.backgroundColor};
          font-family: ${globalTokens.bodyFont};
        }
      `}</style>

      {/* TOP CONTROL BAR */}
      <header
        style={{
          height: 56,
          background: 'linear-gradient(90deg, #0B1221 0%, #0F172A 100%)',
          color: '#F8FAFC',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '0 1rem',
          borderBottom: '1px solid rgba(148, 163, 184, 0.2)',
          gap: '0.75rem',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', minWidth: 0 }}>
          <Link href={backHref} style={{ color: '#CBD5E1', textDecoration: 'none', fontSize: '0.78rem', fontWeight: 700, padding: '5px 10px', borderRadius: 7, backgroundColor: '#1E293B', border: '1px solid rgba(148,163,184,0.2)', flexShrink: 0 }}>
            ← Back to Backend
          </Link>
          <button
            type="button"
            onClick={() => setLeftCollapsed((v) => !v)}
            title="Toggle Inspector Panel"
            style={{ backgroundColor: '#1E293B', border: '1px solid rgba(148,163,184,0.2)', color: '#E2E8F0', borderRadius: 7, padding: '5px 10px', cursor: 'pointer', fontSize: '0.78rem', fontWeight: 600, flexShrink: 0 }}
          >
            {leftCollapsed ? '▶ Show Panel' : '◀ Hide Panel'}
          </button>
          <div style={{ minWidth: 0 }}>
            <div style={{ fontSize: '0.86rem', fontWeight: 800, display: 'flex', alignItems: 'center', gap: 6, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              <span>{settings.title || 'Visual Builder'}</span>
              <span style={{ fontSize: '0.66rem', backgroundColor: settings.status === 'published' ? '#15803D' : '#D97706', padding: '1px 8px', borderRadius: 999, textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                {settings.status}
              </span>
            </div>
            <div style={{ fontSize: '0.67rem', color: '#94A3B8', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {autosaveStatus || `Editing ${liveUrl}`}
            </div>
          </div>
        </div>

        {/* Center Responsive & History Controls */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
          <button type="button" onClick={handleUndo} disabled={historyPast.length === 0} title="Undo (Ctrl+Z)" style={{ backgroundColor: '#1E293B', border: 'none', color: historyPast.length ? '#fff' : '#475569', borderRadius: 6, padding: '5px 9px', cursor: 'pointer', fontSize: '0.8rem' }}>
            ↶ Undo
          </button>
          <button type="button" onClick={handleRedo} disabled={historyFuture.length === 0} title="Redo (Ctrl+Y)" style={{ backgroundColor: '#1E293B', border: 'none', color: historyFuture.length ? '#fff' : '#475569', borderRadius: 6, padding: '5px 9px', cursor: 'pointer', fontSize: '0.8rem' }}>
            ↷ Redo
          </button>

          <div style={{ width: 1, height: 22, backgroundColor: '#334155', margin: '0 4px' }} />

          {(['desktop', 'tablet', 'mobile'] as BuilderDevice[]).map((dev) => (
            <button
              key={dev}
              type="button"
              onClick={() => setPreviewDevice(dev)}
              style={{
                backgroundColor: previewDevice === dev ? '#2563EB' : '#1E293B',
                color: '#fff',
                border: 'none',
                borderRadius: 6,
                padding: '5px 10px',
                fontSize: '0.76rem',
                fontWeight: 700,
                textTransform: 'capitalize',
                cursor: 'pointer',
              }}
            >
              {dev}
            </button>
          ))}

          <div style={{ width: 1, height: 22, backgroundColor: '#334155', margin: '0 4px' }} />

          <button type="button" onClick={() => setShowNavigator((v) => !v)} style={{ backgroundColor: showNavigator ? '#2563EB' : '#1E293B', border: 'none', color: '#fff', borderRadius: 6, padding: '5px 9px', fontSize: '0.76rem', fontWeight: 600, cursor: 'pointer' }}>
            Navigator
          </button>
          <button type="button" onClick={() => setShowTemplatesModal(true)} style={{ backgroundColor: '#1E293B', border: 'none', color: '#fff', borderRadius: 6, padding: '5px 9px', fontSize: '0.76rem', fontWeight: 600, cursor: 'pointer' }}>
            Templates ({savedTemplates.length})
          </button>
          <button type="button" onClick={() => setShowHistoryDrawer((v) => !v)} style={{ backgroundColor: showHistoryDrawer ? '#2563EB' : '#1E293B', border: 'none', color: '#fff', borderRadius: 6, padding: '5px 9px', fontSize: '0.76rem', fontWeight: 600, cursor: 'pointer' }}>
            Revisions ({revisions.length})
          </button>
        </div>

        {/* Right Save & Publish Actions */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
          <a
            href={`${liveUrl}${liveUrl.includes('?') ? '&' : '?'}preview=true`}
            target="_blank"
            rel="noreferrer"
            style={{ backgroundColor: '#1E293B', color: '#CBD5E1', textDecoration: 'none', padding: '6px 11px', borderRadius: 6, fontSize: '0.78rem', fontWeight: 700 }}
          >
            Preview ↗
          </a>
          <button
            type="button"
            disabled={saving}
            onClick={() => performSave('draft')}
            style={{ backgroundColor: '#334155', color: '#fff', border: 'none', borderRadius: 6, padding: '6px 12px', fontSize: '0.78rem', fontWeight: 700, cursor: 'pointer' }}
          >
            Save Draft
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => setShowPublishConfirm(true)}
            style={{ backgroundColor: '#16A34A', color: '#fff', border: 'none', borderRadius: 6, padding: '6px 14px', fontSize: '0.8rem', fontWeight: 800, cursor: 'pointer' }}
          >
            {saving ? 'Saving...' : 'Publish Live'}
          </button>
        </div>
      </header>

      {toastMsg && (
        <div style={{ position: 'fixed', bottom: 20, right: 20, zIndex: 200, backgroundColor: '#0F172A', color: '#fff', padding: '0.75rem 1.2rem', borderRadius: 8, fontSize: '0.84rem', fontWeight: 700, boxShadow: '0 8px 25px rgba(0,0,0,0.3)' }}>
          {toastMsg}
        </div>
      )}

      {/* MAIN 3-PART WORKSPACE */}
      <div style={{ flex: 1, display: 'flex', overflow: 'hidden', position: 'relative' }}>
        {/* LEFT SIDEBAR: ELEMENTS, INSPECTOR, GLOBAL DESIGN, PAGE SETTINGS */}
        {!leftCollapsed && (
          <aside
            style={{
              width: 340,
              backgroundColor: '#FFFFFF',
              borderRight: '1px solid #CBD5E1',
              display: 'flex',
              flexDirection: 'column',
              overflow: 'hidden',
              flexShrink: 0,
            }}
          >
            {/* Left Sidebar Primary Switcher */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', borderBottom: '1px solid #E2E8F0', backgroundColor: '#F8FAFC' }}>
              {[
                { key: 'elements', label: 'Widgets' },
                { key: 'inspector', label: 'Edit Node' },
                { key: 'global', label: 'Global' },
                { key: 'settings', label: 'Settings' },
              ].map((t) => (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => setLeftTab(t.key as any)}
                  style={{
                    padding: '0.65rem 0.25rem',
                    border: 'none',
                    backgroundColor: leftTab === t.key ? '#fff' : 'transparent',
                    borderBottom: leftTab === t.key ? '2px solid #01358b' : '2px solid transparent',
                    fontSize: '0.74rem',
                    fontWeight: leftTab === t.key ? 800 : 600,
                    color: leftTab === t.key ? '#01358b' : '#64748B',
                    cursor: 'pointer',
                  }}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <div style={{ flex: 1, overflowY: 'auto', padding: '0.85rem' }}>
              {/* TAB 1: WIDGET PALETTE */}
              {leftTab === 'elements' && (
                <div>
                  <input
                    type="text"
                    placeholder="Search 60+ widgets..."
                    value={widgetSearch}
                    onChange={(e) => setWidgetSearch(e.target.value)}
                    className="admin-input"
                    style={{ marginBottom: '0.6rem', fontSize: '0.8rem' }}
                  />
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4, marginBottom: '0.75rem' }}>
                    {['All', 'Basic', 'Content', 'Products', 'Events', 'Forms', 'Layout & Site'].map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setWidgetCategory(cat)}
                        style={{
                          fontSize: '0.68rem',
                          fontWeight: 700,
                          padding: '3px 7px',
                          borderRadius: 4,
                          border: `1px solid ${widgetCategory === cat ? '#01358b' : '#CBD5E1'}`,
                          backgroundColor: widgetCategory === cat ? '#01358b' : '#fff',
                          color: widgetCategory === cat ? '#fff' : '#475569',
                          cursor: 'pointer',
                        }}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.45rem' }}>
                    {filteredWidgets.map((w) => (
                      <button
                        key={w.type}
                        type="button"
                        draggable
                        onDragStart={() => setDragPayload({ kind: 'new_widget', widgetType: w.type })}
                        onDragEnd={() => setDragPayload(null)}
                        onClick={() => addWidgetToActiveOrNewSection(w.type)}
                        title={w.description}
                        style={{
                          display: 'flex',
                          flexDirection: 'column',
                          alignItems: 'center',
                          justifyContent: 'center',
                          padding: '0.65rem 0.4rem',
                          border: '1px solid #E2E8F0',
                          borderRadius: 8,
                          backgroundColor: '#F8FAFC',
                          cursor: 'grab',
                          textAlign: 'center',
                          gap: 4,
                        }}
                      >
                        <span style={{ fontSize: '1.15rem' }}>{w.icon}</span>
                        <span style={{ fontSize: '0.72rem', fontWeight: 700, color: '#0F172A', lineHeight: 1.2 }}>
                          {w.label}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* TAB 2: SELECTED ELEMENT / SECTION INSPECTOR */}
              {leftTab === 'inspector' && (
                <div>
                  {!selectedElement && !selectedSection ? (
                    <div style={{ padding: '2rem 1rem', textAlign: 'center', color: '#64748B', fontSize: '0.82rem' }}>
                      Click any Section or Widget on the canvas to configure Layout, Style, and Responsive options.
                    </div>
                  ) : (
                    <>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.6rem' }}>
                        <span style={{ fontSize: '0.78rem', fontWeight: 800, color: '#01358b', textTransform: 'uppercase' }}>
                          {selectedElement ? `Widget: ${selectedElement.type.replace(/_/g, ' ')}` : `Section Layout`}
                        </span>
                        <span style={{ fontSize: '0.68rem', backgroundColor: '#DBEAFE', color: '#1E40AF', padding: '1px 6px', borderRadius: 4, fontWeight: 700 }}>
                          {previewDevice.toUpperCase()}
                        </span>
                      </div>

                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 4, marginBottom: '0.85rem' }}>
                        {(['content', 'style', 'advanced'] as const).map((sub) => (
                          <button
                            key={sub}
                            type="button"
                            onClick={() => setInspectorTab(sub)}
                            style={{
                              padding: '0.42rem',
                              fontSize: '0.75rem',
                              fontWeight: 700,
                              textTransform: 'capitalize',
                              border: 'none',
                              borderRadius: 6,
                              backgroundColor: inspectorTab === sub ? '#01358b' : '#F1F5F9',
                              color: inspectorTab === sub ? '#fff' : '#475569',
                              cursor: 'pointer',
                            }}
                          >
                            {sub}
                          </button>
                        ))}
                      </div>

                      {/* CONTENT SUBTAB */}
                      {inspectorTab === 'content' && (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
                          {!selectedElement && selectedSection && (
                            <>
                              <div>
                                <label className="admin-label">Section Layout Structure</label>
                                <select
                                  value={selectedSection.layout}
                                  onChange={(e) => {
                                    const newLayout = e.target.value as PageSection['layout'];
                                    const colMap: Record<string, number[]> = {
                                      '1-col': [100], '2-col': [50, 50], '3-col': [33.33, 33.33, 33.33],
                                      '4-col': [25, 25, 25, 25], '1-2-col': [33.33, 66.66], '2-1-col': [66.66, 33.33],
                                      flex: [100], grid: [33.33, 33.33, 33.33],
                                    };
                                    const widths = colMap[newLayout] || [100];
                                    const existingCols = [...selectedSection!.columns];
                                    const newCols = widths.map((w, i) =>
                                      existingCols[i]
                                        ? { ...existingCols[i], widthPercent: w }
                                        : { id: generateDefaultId('col'), widthPercent: w, elements: [] }
                                    );
                                    updateSelectedSection({ layout: newLayout, columns: newCols });
                                  }}
                                  className="admin-select"
                                >
                                  <option value="1-col">1 Column (100%)</option>
                                  <option value="2-col">2 Columns (50 / 50)</option>
                                  <option value="3-col">3 Columns (33 / 33 / 33)</option>
                                  <option value="4-col">4 Columns (25 / 25 / 25 / 25)</option>
                                  <option value="1-2-col">Asymmetric (33 / 66)</option>
                                  <option value="2-1-col">Asymmetric (66 / 33)</option>
                                  <option value="flex">Flexbox Container</option>
                                  <option value="grid">CSS Grid Container</option>
                                </select>
                              </div>
                              <div>
                                <label className="admin-label">Container Width</label>
                                <select
                                  value={selectedSection.containerWidth}
                                  onChange={(e) => updateSelectedSection({ containerWidth: e.target.value as any })}
                                  className="admin-select"
                                >
                                  <option value="boxed">Boxed (Centered Container)</option>
                                  <option value="full">Full Width (100% Viewport)</option>
                                </select>
                              </div>
                              {selectedSection.columns.map((c, ci) => (
                                <div key={c.id}>
                                  <label className="admin-label">Column {ci + 1} Width ({Math.round(c.widthPercent)}%)</label>
                                  <input
                                    type="range"
                                    min={15}
                                    max={100}
                                    value={Math.round(c.widthPercent)}
                                    onChange={(e) => {
                                      const val = Number(e.target.value);
                                      updateSelectedSection({
                                        columns: selectedSection!.columns.map((col, idx) =>
                                          idx === ci ? { ...col, widthPercent: val } : col
                                        ),
                                      });
                                    }}
                                    style={{ width: '100%' }}
                                  />
                                </div>
                              ))}
                            </>
                          )}

                          {selectedElement && (
                            <>
                              {Object.entries(selectedElement.content || {}).map(([k, v]) => {
                                if (Array.isArray(v)) {
                                  return (
                                    <div key={k}>
                                      <label className="admin-label" style={{ textTransform: 'capitalize' }}>{k} (JSON List)</label>
                                      <textarea
                                        rows={4}
                                        value={JSON.stringify(v, null, 2)}
                                        onChange={(e) => {
                                          try {
                                            updateSelectedElementContent({ [k]: JSON.parse(e.target.value) });
                                          } catch {}
                                        }}
                                        className="admin-input"
                                        style={{ fontSize: '0.73rem', fontFamily: 'monospace' }}
                                      />
                                    </div>
                                  );
                                }
                                const isImageField = k.toLowerCase().includes('image') || k === 'url' || k === 'src';
                                const isLongText = k === 'html' || k === 'code' || k === 'subheading' || k === 'description' || String(v).length > 80;
                                return (
                                  <div key={k}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                      <label className="admin-label" style={{ textTransform: 'capitalize' }}>{k}</label>
                                      {isImageField && (
                                        <button
                                          type="button"
                                          onClick={() => openMediaPickerFor(k)}
                                          style={{ fontSize: '0.68rem', color: '#01358b', fontWeight: 700, border: 'none', background: 'none', cursor: 'pointer' }}
                                        >
                                          Pick Media
                                        </button>
                                      )}
                                    </div>
                                    {typeof v === 'boolean' ? (
                                      <input
                                        type="checkbox"
                                        checked={v}
                                        onChange={(e) => updateSelectedElementContent({ [k]: e.target.checked })}
                                      />
                                    ) : isLongText ? (
                                      <textarea
                                        rows={3}
                                        value={String(v)}
                                        onChange={(e) => updateSelectedElementContent({ [k]: e.target.value })}
                                        className="admin-input"
                                        style={{ fontSize: '0.8rem' }}
                                      />
                                    ) : (
                                      <input
                                        type="text"
                                        value={String(v)}
                                        onChange={(e) => updateSelectedElementContent({ [k]: e.target.value })}
                                        className="admin-input"
                                        style={{ fontSize: '0.8rem' }}
                                      />
                                    )}
                                  </div>
                                );
                              })}
                            </>
                          )}
                        </div>
                      )}

                      {/* STYLE SUBTAB */}
                      {inspectorTab === 'style' && (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
                          {selectedElement ? (
                            <>
                              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
                                <div>
                                  <label className="admin-label">Text Color</label>
                                  <div style={{ display: 'flex', gap: 4 }}>
                                    <input type="color" value={/^#[0-9A-Fa-f]{6}$/.test(deviceStyle.textColor || '') ? deviceStyle.textColor : '#0A1128'} onChange={(e) => updateSelectedElementStyle({ textColor: e.target.value })} style={{ width: 38, height: 34, padding: 2, borderRadius: 6, border: '1px solid #CBD5E1', cursor: 'pointer' }} />
                                    <input type="text" value={deviceStyle.textColor || ''} placeholder="#0A1128" onChange={(e) => updateSelectedElementStyle({ textColor: e.target.value })} className="admin-input" style={{ flex: 1, padding: '0.35rem 0.5rem', fontSize: '0.76rem' }} />
                                  </div>
                                </div>
                                <div>
                                  <label className="admin-label">Background</label>
                                  <div style={{ display: 'flex', gap: 4 }}>
                                    <input type="color" value={/^#[0-9A-Fa-f]{6}$/.test(deviceStyle.backgroundColor || '') ? deviceStyle.backgroundColor : '#FFFFFF'} onChange={(e) => updateSelectedElementStyle({ backgroundColor: e.target.value })} style={{ width: 38, height: 34, padding: 2, borderRadius: 6, border: '1px solid #CBD5E1', cursor: 'pointer' }} />
                                    <input type="text" value={deviceStyle.backgroundColor || ''} placeholder="transparent" onChange={(e) => updateSelectedElementStyle({ backgroundColor: e.target.value })} className="admin-input" style={{ flex: 1, padding: '0.35rem 0.5rem', fontSize: '0.76rem' }} />
                                  </div>
                                </div>
                              </div>
                              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
                                <div>
                                  <label className="admin-label">Font Size ({previewDevice})</label>
                                  <input type="text" placeholder="e.g. 1.25rem" value={deviceStyle.fontSize || ''} onChange={(e) => updateSelectedElementStyle({ fontSize: e.target.value })} className="admin-input" />
                                </div>
                                <div>
                                  <label className="admin-label">Text Align ({previewDevice})</label>
                                  <select value={deviceStyle.textAlign || 'left'} onChange={(e) => updateSelectedElementStyle({ textAlign: e.target.value as any })} className="admin-select">
                                    <option value="left">Left</option>
                                    <option value="center">Center</option>
                                    <option value="right">Right</option>
                                    <option value="justify">Justify</option>
                                  </select>
                                </div>
                              </div>
                              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
                                <div>
                                  <label className="admin-label">Hover Background</label>
                                  <input type="text" placeholder="#0A1128" value={selectedElement.style.hoverBackgroundColor || ''} onChange={(e) => updateSelectedElementStyle({ hoverBackgroundColor: e.target.value })} className="admin-input" />
                                </div>
                                <div>
                                  <label className="admin-label">Border Radius</label>
                                  <input type="text" placeholder="8px" value={selectedElement.style.borderRadius || ''} onChange={(e) => updateSelectedElementStyle({ borderRadius: e.target.value })} className="admin-input" />
                                </div>
                              </div>
                              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
                                <div>
                                  <label className="admin-label">Box Shadow</label>
                                  <input type="text" placeholder="0 4px 16px rgba(0,0,0,0.08)" value={selectedElement.style.boxShadow || ''} onChange={(e) => updateSelectedElementStyle({ boxShadow: e.target.value })} className="admin-input" />
                                </div>
                                <div>
                                  <label className="admin-label">Opacity</label>
                                  <input type="text" placeholder="1" value={selectedElement.style.opacity || ''} onChange={(e) => updateSelectedElementStyle({ opacity: e.target.value })} className="admin-input" />
                                </div>
                              </div>
                            </>
                          ) : selectedSection ? (
                            <>
                              <div>
                                <label className="admin-label">Section Background Color</label>
                                <input type="color" value={selectedSection.style?.backgroundColor || '#FFFFFF'} onChange={(e) => updateSelectedSection({ style: { ...selectedSection!.style, backgroundColor: e.target.value } })} style={{ width: '100%', height: 34 }} />
                              </div>
                              <div>
                                <label className="admin-label">Gradient Overlay CSS</label>
                                <input type="text" placeholder="linear-gradient(...)" value={selectedSection.style?.backgroundGradient || ''} onChange={(e) => updateSelectedSection({ style: { ...selectedSection!.style, backgroundGradient: e.target.value } })} className="admin-input" />
                              </div>
                              <div>
                                <label className="admin-label">Background Video URL (MP4/WebM)</label>
                                <input type="text" placeholder="/assets/uploads/hero-loop.mp4" value={selectedSection.style?.backgroundVideoUrl || ''} onChange={(e) => updateSelectedSection({ style: { ...selectedSection!.style, backgroundVideoUrl: e.target.value } })} className="admin-input" />
                              </div>
                            </>
                          ) : null}
                        </div>
                      )}

                      {/* ADVANCED / LAYOUT SUBTAB */}
                      {inspectorTab === 'advanced' && (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
                          {selectedElement ? (
                            <>
                              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.45rem' }}>
                                <div>
                                  <label className="admin-label">Padding Top</label>
                                  <input type="text" value={deviceStyle.paddingTop || ''} onChange={(e) => updateSelectedElementStyle({ paddingTop: e.target.value })} placeholder="12px" className="admin-input" />
                                </div>
                                <div>
                                  <label className="admin-label">Padding Bottom</label>
                                  <input type="text" value={deviceStyle.paddingBottom || ''} onChange={(e) => updateSelectedElementStyle({ paddingBottom: e.target.value })} placeholder="12px" className="admin-input" />
                                </div>
                                <div>
                                  <label className="admin-label">Margin Top</label>
                                  <input type="text" value={deviceStyle.marginTop || ''} onChange={(e) => updateSelectedElementStyle({ marginTop: e.target.value })} placeholder="0px" className="admin-input" />
                                </div>
                                <div>
                                  <label className="admin-label">Margin Bottom</label>
                                  <input type="text" value={deviceStyle.marginBottom || ''} onChange={(e) => updateSelectedElementStyle({ marginBottom: e.target.value })} placeholder="16px" className="admin-input" />
                                </div>
                              </div>
                              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.45rem' }}>
                                <div>
                                  <label className="admin-label">Width ({previewDevice})</label>
                                  <input type="text" value={deviceStyle.width || ''} onChange={(e) => updateSelectedElementStyle({ width: e.target.value })} placeholder="100%" className="admin-input" />
                                </div>
                                <div>
                                  <label className="admin-label">Position &amp; Z-Index</label>
                                  <select value={selectedElement.style.position || 'static'} onChange={(e) => updateSelectedElementStyle({ position: e.target.value as any })} className="admin-select">
                                    <option value="static">Static</option>
                                    <option value="relative">Relative</option>
                                    <option value="sticky">Sticky</option>
                                    <option value="absolute">Absolute</option>
                                  </select>
                                </div>
                              </div>
                              <div>
                                <label className="admin-label">Motion Entrance Effect</label>
                                <select value={selectedElement.style.motionEffect || 'none'} onChange={(e) => updateSelectedElementStyle({ motionEffect: e.target.value as any })} className="admin-select">
                                  <option value="none">None</option>
                                  <option value="fade-up">Fade Up</option>
                                  <option value="fade-in">Fade In</option>
                                  <option value="zoom-in">Zoom In</option>
                                </select>
                              </div>
                              <div style={{ border: '1px solid #E2E8F0', borderRadius: 6, padding: '0.55rem' }}>
                                <div style={{ fontSize: '0.73rem', fontWeight: 700, marginBottom: 4 }}>Responsive Visibility</div>
                                <div style={{ display: 'flex', gap: '0.6rem', fontSize: '0.74rem' }}>
                                  <label><input type="checkbox" checked={Boolean(selectedElement.style.hideOnDesktop)} onChange={(e) => updateSelectedElement({ style: { ...selectedElement!.style, hideOnDesktop: e.target.checked } })} /> Hide Desktop</label>
                                  <label><input type="checkbox" checked={Boolean(selectedElement.style.hideOnTablet)} onChange={(e) => updateSelectedElement({ style: { ...selectedElement!.style, hideOnTablet: e.target.checked } })} /> Hide Tablet</label>
                                  <label><input type="checkbox" checked={Boolean(selectedElement.style.hideOnMobile)} onChange={(e) => updateSelectedElement({ style: { ...selectedElement!.style, hideOnMobile: e.target.checked } })} /> Hide Mobile</label>
                                </div>
                              </div>
                              <div>
                                <label className="admin-label">CSS ID &amp; Class</label>
                                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.45rem' }}>
                                  <input type="text" placeholder="#id" value={selectedElement.cssId || ''} onChange={(e) => updateSelectedElement({ cssId: e.target.value })} className="admin-input" />
                                  <input type="text" placeholder=".class" value={selectedElement.cssClass || ''} onChange={(e) => updateSelectedElement({ cssClass: e.target.value })} className="admin-input" />
                                </div>
                              </div>
                            </>
                          ) : selectedSection ? (
                            <>
                              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.45rem' }}>
                                <div>
                                  <label className="admin-label">Flex Justify</label>
                                  <select value={selectedSection.style?.justifyContent || 'flex-start'} onChange={(e) => updateSelectedSection({ style: { ...selectedSection!.style, justifyContent: e.target.value as any } })} className="admin-select">
                                    <option value="flex-start">Start</option>
                                    <option value="center">Center</option>
                                    <option value="space-between">Space Between</option>
                                    <option value="flex-end">End</option>
                                  </select>
                                </div>
                                <div>
                                  <label className="admin-label">Flex Align</label>
                                  <select value={selectedSection.style?.alignItems || 'stretch'} onChange={(e) => updateSelectedSection({ style: { ...selectedSection!.style, alignItems: e.target.value as any } })} className="admin-select">
                                    <option value="stretch">Stretch</option>
                                    <option value="flex-start">Top</option>
                                    <option value="center">Middle</option>
                                    <option value="flex-end">Bottom</option>
                                  </select>
                                </div>
                                <div>
                                  <label className="admin-label">Column/Row Gap</label>
                                  <input type="text" value={selectedSection.style?.gap || '24px'} onChange={(e) => updateSelectedSection({ style: { ...selectedSection!.style, gap: e.target.value } })} className="admin-input" />
                                </div>
                                <div>
                                  <label className="admin-label">Z-Index</label>
                                  <input type="text" value={selectedSection.style?.zIndex || ''} onChange={(e) => updateSelectedSection({ style: { ...selectedSection!.style, zIndex: e.target.value } })} className="admin-input" />
                                </div>
                              </div>
                              <div>
                                <label className="admin-label">Section Custom CSS</label>
                                <textarea rows={3} value={selectedSection.customCss || ''} onChange={(e) => updateSelectedSection({ customCss: e.target.value })} placeholder=".builder-section { ... }" className="admin-input" style={{ fontFamily: 'monospace', fontSize: '0.75rem' }} />
                              </div>
                            </>
                          ) : null}
                        </div>
                      )}
                    </>
                  )}
                </div>
              )}

              {/* TAB 3: GLOBAL DESIGN SYSTEM */}
              {leftTab === 'global' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.7rem' }}>
                  <h4 style={{ margin: 0, fontSize: '0.88rem', fontWeight: 800 }}>Global Design System</h4>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '0.45rem' }}>
                    <div>
                      <label className="admin-label">Primary</label>
                      <input type="color" value={globalTokens.primaryColor} onChange={(e) => setGlobalTokens({ ...globalTokens, primaryColor: e.target.value })} style={{ width: '100%', height: 32 }} />
                    </div>
                    <div>
                      <label className="admin-label">Secondary</label>
                      <input type="color" value={globalTokens.secondaryColor} onChange={(e) => setGlobalTokens({ ...globalTokens, secondaryColor: e.target.value })} style={{ width: '100%', height: 32 }} />
                    </div>
                    <div>
                      <label className="admin-label">Accent CTA</label>
                      <input type="color" value={globalTokens.accentColor} onChange={(e) => setGlobalTokens({ ...globalTokens, accentColor: e.target.value })} style={{ width: '100%', height: 32 }} />
                    </div>
                  </div>
                  <div>
                    <label className="admin-label">Heading Font Stack</label>
                    <input type="text" value={globalTokens.headingFont} onChange={(e) => setGlobalTokens({ ...globalTokens, headingFont: e.target.value })} className="admin-input" />
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.45rem' }}>
                    <div>
                      <label className="admin-label">H1 Font Size</label>
                      <input type="text" value={globalTokens.h1Size} onChange={(e) => setGlobalTokens({ ...globalTokens, h1Size: e.target.value })} className="admin-input" />
                    </div>
                    <div>
                      <label className="admin-label">Border Radius</label>
                      <input type="text" value={globalTokens.borderRadius} onChange={(e) => setGlobalTokens({ ...globalTokens, borderRadius: e.target.value })} className="admin-input" />
                    </div>
                  </div>
                  <div>
                    <label className="admin-label">Container Max Width</label>
                    <input type="text" value={globalTokens.containerWidth} onChange={(e) => setGlobalTokens({ ...globalTokens, containerWidth: e.target.value })} className="admin-input" />
                  </div>
                  <button type="button" onClick={saveGlobalDesign} className="admin-btn admin-btn-primary admin-btn-sm">
                    Save Global Styles
                  </button>
                </div>
              )}

              {/* TAB 4: PAGE SETTINGS */}
              {leftTab === 'settings' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
                  <div>
                    <label className="admin-label">Page Title</label>
                    <input type="text" value={settings.title} onChange={(e) => setSettings({ ...settings, title: e.target.value })} className="admin-input" />
                  </div>
                  <div>
                    <label className="admin-label">URL Slug</label>
                    <input type="text" value={settings.slug} onChange={(e) => setSettings({ ...settings, slug: e.target.value })} className="admin-input" />
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: '0.8rem', fontWeight: 600 }}>
                    <label><input type="checkbox" checked={settings.headerVisible} onChange={(e) => setSettings({ ...settings, headerVisible: e.target.checked })} /> Header Visible</label>
                    <label><input type="checkbox" checked={settings.footerVisible} onChange={(e) => setSettings({ ...settings, footerVisible: e.target.checked })} /> Footer Visible</label>
                    <label><input type="checkbox" checked={settings.fullWidth} onChange={(e) => setSettings({ ...settings, fullWidth: e.target.checked })} /> Full-Width Edge Layout</label>
                  </div>
                  <div>
                    <label className="admin-label">Page Custom CSS</label>
                    <textarea rows={4} value={settings.customCss} onChange={(e) => setSettings({ ...settings, customCss: e.target.value })} className="admin-input" style={{ fontFamily: 'monospace', fontSize: '0.75rem' }} />
                  </div>
                  {canEditJs && (
                    <div>
                      <label className="admin-label">Admin Custom JS (Restricted)</label>
                      <textarea rows={3} value={settings.customJs} onChange={(e) => setSettings({ ...settings, customJs: e.target.value })} className="admin-input" style={{ fontFamily: 'monospace', fontSize: '0.75rem' }} />
                    </div>
                  )}
                </div>
              )}
            </div>
          </aside>
        )}

        {/* CENTER LIVE PAGE CANVAS */}
        <main
          className="vb-canvas-scope"
          onClick={() => {
            setSelectedElementId(null);
            setSelectedSectionId(null);
          }}
          style={{
            flex: 1,
            overflowY: 'auto',
            padding: '1rem 1.5rem 2rem',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '0.85rem',
          }}
        >
          {/* Live Hierarchy Breadcrumb & Viewport Status Bar */}
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: '100%',
              maxWidth: '1280px',
              backgroundColor: 'rgba(255, 255, 255, 0.92)',
              backdropFilter: 'blur(8px)',
              border: '1px solid #CBD5E1',
              borderRadius: 10,
              padding: '0.45rem 0.85rem',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '0.5rem',
              fontSize: '0.75rem',
              boxShadow: '0 2px 8px rgba(15, 23, 42, 0.05)',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', flexWrap: 'wrap' }}>
              <button
                type="button"
                onClick={() => { setSelectedElementId(null); setSelectedSectionId(null); setLeftTab('settings'); }}
                style={{ background: '#F1F5F9', border: '1px solid #E2E8F0', borderRadius: 5, padding: '2px 7px', fontWeight: 700, color: '#0F172A', cursor: 'pointer', fontSize: '0.73rem' }}
              >
                📄 {settings.title || 'Page'}
              </button>
              {selectedSection && (
                <>
                  <span style={{ color: '#94A3B8' }}>›</span>
                  <button
                    type="button"
                    onClick={() => { setSelectedElementId(null); setLeftTab('inspector'); }}
                    style={{ background: !selectedElement ? '#DBEAFE' : '#F1F5F9', border: '1px solid #CBD5E1', borderRadius: 5, padding: '2px 7px', fontWeight: 700, color: '#01358b', cursor: 'pointer', fontSize: '0.73rem' }}
                  >
                    Section ({selectedSection.layout})
                  </button>
                </>
              )}
              {selectedElement && selectedLocation && (
                <>
                  <span style={{ color: '#94A3B8' }}>›</span>
                  <span style={{ background: '#EFF6FF', border: '1px solid #93C5FD', borderRadius: 5, padding: '2px 7px', fontWeight: 800, color: '#1D4ED8', fontSize: '0.73rem' }}>
                    Col {selectedLocation.colIdx + 1} · {selectedElement.type.replace(/_/g, ' ')}
                  </span>
                </>
              )}
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', color: '#64748B', fontSize: '0.72rem' }}>
              <span>Viewport: <strong>{previewDevice === 'mobile' ? '390px Mobile' : previewDevice === 'tablet' ? '768px Tablet' : '100% Desktop'}</strong></span>
              <span>·</span>
              <span>Sections: <strong>{sections.length}</strong></span>
            </div>
          </div>

          <div
            style={{
              width: canvasMaxWidth,
              maxWidth: '100%',
              backgroundColor: '#FFFFFF',
              minHeight: '85vh',
              borderRadius: previewDevice === 'desktop' ? 10 : 18,
              boxShadow: '0 14px 38px rgba(15, 23, 42, 0.14)',
              border: previewDevice === 'desktop' ? '1px solid #CBD5E1' : '8px solid #1E293B',
              overflow: 'hidden',
              transition: 'width 0.25s ease',
            }}
          >
            {sections.length === 0 ? (
              <div style={{ padding: '4rem 2rem', textAlign: 'center', color: '#64748B' }}>
                <h3 style={{ margin: '0 0 0.5rem 0', fontWeight: 800 }}>Empty Canvas</h3>
                <p style={{ fontSize: '0.86rem', marginBottom: '1.25rem' }}>Add a section structure below or drag any widget from the left panel.</p>
                <div style={{ display: 'flex', justifyContent: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                  {(['1-col', '2-col', '3-col', 'flex', 'grid'] as PageSection['layout'][]).map((ly) => (
                    <button
                      key={ly}
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        const s = createDefaultSection(ly);
                        commitSections([s]);
                        setSelectedSectionId(s.id);
                      }}
                      className="admin-btn admin-btn-primary admin-btn-sm"
                    >
                      + {ly.toUpperCase()} Section
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              sections.map((section, secIdx) => {
                const isSecSelected = selectedSectionId === section.id && !selectedElementId;
                const secInline = compileInlineStyles(section.style, previewDevice);
                const isGrid = section.layout === 'grid';

                return (
                  <div
                    key={section.id}
                    draggable
                    onDragStart={(e) => {
                      e.stopPropagation();
                      setDragPayload({ kind: 'move_section', fromSecIdx: secIdx });
                    }}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => {
                      if (dragPayload?.kind === 'move_section') {
                        e.stopPropagation();
                        handleDropSectionReorder(secIdx);
                      }
                    }}
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedSectionId(section.id);
                      setSelectedElementId(null);
                      setLeftTab('inspector');
                    }}
                    style={{
                      position: 'relative',
                      border: isSecSelected ? '2px solid #01358b' : '1px dashed rgba(148,163,184,0.35)',
                      ...secInline,
                    }}
                  >
                    {/* Section Controls Pill */}
                    <div
                      onClick={(e) => e.stopPropagation()}
                      style={{
                        position: 'absolute',
                        top: 4,
                        left: '50%',
                        transform: 'translateX(-50%)',
                        zIndex: 25,
                        backgroundColor: isSecSelected ? '#01358b' : 'rgba(15, 23, 42, 0.78)',
                        color: '#fff',
                        borderRadius: 999,
                        padding: '2px 10px',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 8,
                        fontSize: '0.68rem',
                        fontWeight: 700,
                      }}
                    >
                      <span style={{ cursor: 'grab' }}>⋮⋮ {section.layout}</span>
                      <button type="button" onClick={() => secIdx > 0 && handleDropSectionReorder(secIdx - 1)} disabled={secIdx === 0} style={{ background: 'none', border: 'none', color: '#fff', cursor: 'pointer' }}>▲</button>
                      <button type="button" onClick={() => saveAsTemplate('section', [section], section.title || `Section ${secIdx + 1}`)} style={{ background: 'none', border: 'none', color: '#93C5FD', cursor: 'pointer' }}>Save Tpl</button>
                      <button
                        type="button"
                        onClick={() => {
                          const clone = { ...JSON.parse(JSON.stringify(section)), id: generateDefaultId('sec') };
                          const next = [...sections];
                          next.splice(secIdx + 1, 0, clone);
                          commitSections(next);
                        }}
                        style={{ background: 'none', border: 'none', color: '#fff', cursor: 'pointer' }}
                      >
                        ⧉
                      </button>
                      <button
                        type="button"
                        onClick={() => commitSections(sections.filter((s) => s.id !== section.id))}
                        style={{ background: 'none', border: 'none', color: '#FCA5A5', cursor: 'pointer' }}
                      >
                        ✕
                      </button>
                    </div>

                    <div style={{ maxWidth: section.containerWidth === 'full' ? '100%' : '1280px', margin: '0 auto' }}>
                      <div
                        style={{
                          display: isGrid ? 'grid' : 'flex',
                          flexDirection: previewDevice === 'mobile' ? 'column' : ((section.style?.flexDirection as any) || 'row'),
                          flexWrap: isGrid ? undefined : 'wrap',
                          gridTemplateColumns: isGrid ? section.style?.gridTemplateColumns || 'repeat(auto-fit, minmax(220px, 1fr))' : undefined,
                          gap: section.style?.gap || '20px',
                        }}
                      >
                        {section.columns.map((col, colIdx) => {
                          const isDropHover = hoverDropColId === col.id;
                          return (
                            <div
                              key={col.id}
                              onDragOver={(e) => {
                                e.preventDefault();
                                e.stopPropagation();
                                setHoverDropColId(col.id);
                              }}
                              onDragLeave={() => setHoverDropColId(null)}
                              onDrop={(e) => {
                                e.preventDefault();
                                e.stopPropagation();
                                handleDropOnColumn(section.id, col.id);
                              }}
                              style={{
                                flex: isGrid || previewDevice === 'mobile' ? '1 1 100%' : `1 1 calc(${col.widthPercent}% - 20px)`,
                                minWidth: previewDevice === 'mobile' ? '100%' : '180px',
                                padding: 8,
                                borderRadius: 6,
                                border: isDropHover ? '2px dashed #2563EB' : '1px dashed rgba(203,213,225,0.6)',
                                backgroundColor: isDropHover ? 'rgba(37, 99, 235, 0.06)' : undefined,
                              }}
                            >
                              {col.elements.map((el, elIdx) => (
                                <div
                                  key={el.id}
                                  draggable
                                  onDragStart={(e) => {
                                    e.stopPropagation();
                                    setDragPayload({ kind: 'move_widget', fromSecId: section.id, fromColId: col.id, elemId: el.id });
                                  }}
                                >
                                  <ElementRenderer
                                    element={el}
                                    isEditing
                                    isSelected={selectedElementId === el.id}
                                    previewDevice={previewDevice}
                                    onSelect={() => {
                                      setSelectedSectionId(section.id);
                                      setSelectedElementId(el.id);
                                      setLeftTab('inspector');
                                    }}
                                    onUpdateContent={(patch) => {
                                      commitSections(
                                        sections.map((s) =>
                                          s.id !== section.id
                                            ? s
                                            : {
                                                ...s,
                                                columns: s.columns.map((c) =>
                                                  c.id !== col.id
                                                    ? c
                                                    : { ...c, elements: c.elements.map((item) => (item.id === el.id ? { ...item, content: { ...item.content, ...patch } } : item)) }
                                                ),
                                              }
                                        )
                                      );
                                    }}
                                    onMoveUp={() => moveElementInCol(secIdx, colIdx, elIdx, -1)}
                                    onMoveDown={() => moveElementInCol(secIdx, colIdx, elIdx, 1)}
                                    onDuplicate={() => duplicateElementInCol(secIdx, colIdx, elIdx)}
                                    onCopy={() => {
                                      setCopiedElement(el);
                                      showToast(`Copied "${el.type}" to clipboard.`);
                                    }}
                                    onDelete={() => deleteElementInCol(secIdx, colIdx, elIdx)}
                                  />
                                </div>
                              ))}

                              {col.elements.length === 0 && (
                                <div style={{ padding: '1.5rem 0.5rem', textAlign: 'center', fontSize: '0.75rem', color: '#94A3B8' }}>
                                  Drop widget here
                                </div>
                              )}

                              {copiedElement && (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    const pasted = { ...JSON.parse(JSON.stringify(copiedElement)), id: generateDefaultId(copiedElement.type) };
                                    commitSections(
                                      sections.map((s) =>
                                        s.id !== section.id
                                          ? s
                                          : { ...s, columns: s.columns.map((c) => (c.id !== col.id ? c : { ...c, elements: [...c.elements, pasted] })) }
                                      )
                                    );
                                    setSelectedElementId(pasted.id);
                                  }}
                                  style={{ marginTop: 4, width: '100%', border: '1px dashed #93C5FD', backgroundColor: '#EFF6FF', color: '#1D4ED8', fontSize: '0.7rem', fontWeight: 700, padding: '3px', borderRadius: 4, cursor: 'pointer' }}
                                >
                                  Paste Widget Here
                                </button>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                );
              })
            )}

            {/* Add New Section Bar at bottom of canvas */}
            <div
              onClick={(e) => e.stopPropagation()}
              style={{
                padding: '1.25rem',
                borderTop: '1px dashed #CBD5E1',
                backgroundColor: '#F8FAFC',
                display: 'flex',
                justifyContent: 'center',
                gap: '0.5rem',
                flexWrap: 'wrap',
              }}
            >
              <span style={{ fontSize: '0.78rem', fontWeight: 700, color: '#475569', alignSelf: 'center', marginRight: 6 }}>
                + Add Section:
              </span>
              {(['1-col', '2-col', '3-col', '4-col', '1-2-col', '2-1-col', 'flex', 'grid'] as PageSection['layout'][]).map((ly) => (
                <button
                  key={ly}
                  type="button"
                  onClick={() => {
                    const sec = createDefaultSection(ly);
                    commitSections([...sections, sec]);
                    setSelectedSectionId(sec.id);
                    setSelectedElementId(null);
                  }}
                  className="admin-btn admin-btn-secondary admin-btn-sm"
                >
                  {ly}
                </button>
              ))}
            </div>
          </div>
        </main>

        {/* RIGHT FLOATING / DOCKED NAVIGATOR OR HISTORY DRAWER */}
        {showNavigator && (
          <aside style={{ width: 270, backgroundColor: '#fff', borderLeft: '1px solid #CBD5E1', overflowY: 'auto', padding: '0.85rem', flexShrink: 0 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
              <h4 style={{ margin: 0, fontSize: '0.86rem', fontWeight: 800 }}>Structure Navigator</h4>
              <button type="button" onClick={() => setShowNavigator(false)} style={{ background: 'none', border: 'none', cursor: 'pointer' }}>✕</button>
            </div>
            {sections.map((sec, si) => (
              <div key={sec.id} style={{ marginBottom: '0.5rem', border: '1px solid #E2E8F0', borderRadius: 6, padding: '0.45rem' }}>
                <div
                  onClick={() => { setSelectedSectionId(sec.id); setSelectedElementId(null); setLeftTab('inspector'); }}
                  style={{ fontWeight: 700, fontSize: '0.78rem', cursor: 'pointer', color: selectedSectionId === sec.id ? '#01358b' : '#0F172A' }}
                >
                  Section {si + 1} ({sec.layout})
                </div>
                {sec.columns.map((col, ci) => (
                  <div key={col.id} style={{ marginLeft: 10, marginTop: 4 }}>
                    <div style={{ fontSize: '0.7rem', color: '#64748B', fontWeight: 600 }}>Col {ci + 1} ({Math.round(col.widthPercent)}%)</div>
                    {col.elements.map((el) => (
                      <div
                        key={el.id}
                        onClick={() => { setSelectedSectionId(sec.id); setSelectedElementId(el.id); setLeftTab('inspector'); }}
                        style={{
                          marginLeft: 8,
                          padding: '2px 5px',
                          borderRadius: 4,
                          fontSize: '0.74rem',
                          cursor: 'pointer',
                          display: 'flex',
                          justifyContent: 'space-between',
                          backgroundColor: selectedElementId === el.id ? '#EFF6FF' : 'transparent',
                          color: selectedElementId === el.id ? '#01358b' : '#334155',
                          fontWeight: selectedElementId === el.id ? 700 : 500,
                        }}
                      >
                        <span>{el.type.replace(/_/g, ' ')}</span>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            commitSections(
                              sections.map((s) =>
                                s.id !== sec.id
                                  ? s
                                  : { ...s, columns: s.columns.map((c) => (c.id !== col.id ? c : { ...c, elements: c.elements.map((x) => (x.id === el.id ? { ...x, isVisible: x.isVisible === false ? true : false } : x)) })) }
                              )
                            );
                          }}
                          style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: '0.7rem' }}
                          title="Toggle visibility"
                        >
                          {el.isVisible === false ? '🚫' : '👁'}
                        </button>
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            ))}
          </aside>
        )}

        {showHistoryDrawer && (
          <aside style={{ width: 290, backgroundColor: '#fff', borderLeft: '1px solid #CBD5E1', overflowY: 'auto', padding: '0.85rem', flexShrink: 0 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
              <h4 style={{ margin: 0, fontSize: '0.86rem', fontWeight: 800 }}>Revision History</h4>
              <button type="button" onClick={() => setShowHistoryDrawer(false)} style={{ background: 'none', border: 'none', cursor: 'pointer' }}>✕</button>
            </div>
            {revisions.length === 0 ? (
              <p style={{ fontSize: '0.78rem', color: '#64748B' }}>No historical snapshots saved yet.</p>
            ) : (
              revisions.map((rev) => (
                <div key={rev.id} style={{ padding: '0.6rem', border: '1px solid #E2E8F0', borderRadius: 8, marginBottom: '0.5rem', fontSize: '0.76rem' }}>
                  <div style={{ fontWeight: 800, color: '#0F172A' }}>Revision #{rev.revisionNumber}</div>
                  <div style={{ color: '#64748B' }}>{new Date(rev.createdAt).toLocaleString()}</div>
                  {rev.author?.name && <div style={{ color: '#475569' }}>By {rev.author.name}</div>}
                  {onRestoreRevision && (
                    <button
                      type="button"
                      onClick={() => onRestoreRevision(rev.id)}
                      className="admin-btn admin-btn-secondary admin-btn-sm"
                      style={{ marginTop: 6, width: '100%' }}
                    >
                      Restore Version #{rev.revisionNumber}
                    </button>
                  )}
                </div>
              ))
            )}
          </aside>
        )}
      </div>

      {/* TEMPLATE LIBRARY MODAL */}
      {showTemplatesModal && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(15,23,42,0.6)', zIndex: 140, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
          <div style={{ backgroundColor: '#fff', borderRadius: 12, width: '100%', maxWidth: 720, maxHeight: '85vh', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
            <div style={{ padding: '1rem 1.25rem', borderBottom: '1px solid #E2E8F0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ margin: 0, fontWeight: 800, fontSize: '1rem' }}>Reusable Template Library</h3>
              <button type="button" onClick={() => setShowTemplatesModal(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: '1.1rem' }}>✕</button>
            </div>
            <div style={{ padding: '1rem 1.25rem', overflowY: 'auto', flex: 1 }}>
              <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1rem' }}>
                <button type="button" onClick={() => saveAsTemplate('page', sections, `${settings.title || 'Page'} Template`)} className="admin-btn admin-btn-primary admin-btn-sm">
                  + Save Current Layout as Reusable Template
                </button>
                <Link href="/admin/templates" className="admin-btn admin-btn-secondary admin-btn-sm">
                  Manage Full Template Hub →
                </Link>
              </div>
              {savedTemplates.length === 0 ? (
                <p style={{ color: '#64748B', fontSize: '0.84rem' }}>No saved templates yet. Save any section or page layout above!</p>
              ) : (
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                  {savedTemplates.map((tpl) => (
                    <div key={tpl.id} style={{ border: '1px solid #E2E8F0', borderRadius: 8, padding: '0.85rem' }}>
                      <div style={{ fontWeight: 800, fontSize: '0.88rem' }}>{tpl.name}</div>
                      <div style={{ fontSize: '0.74rem', color: '#64748B', marginBottom: 8 }}>{tpl.templateType} • {tpl.category}</div>
                      <button
                        type="button"
                        onClick={() => {
                          try {
                            const parsed = JSON.parse(tpl.contentJson);
                            const newSecs: PageSection[] = (Array.isArray(parsed) ? parsed : []).map((s: any) => ({
                              ...s,
                              id: generateDefaultId('sec'),
                            }));
                            commitSections([...sections, ...newSecs]);
                            setShowTemplatesModal(false);
                            showToast(`Inserted template "${tpl.name}".`);
                          } catch {
                            showToast('Invalid template JSON.');
                          }
                        }}
                        className="admin-btn admin-btn-secondary admin-btn-sm"
                      >
                        Insert Into Canvas
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* MEDIA PICKER MODAL */}
      {mediaPickerTarget && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(15,23,42,0.6)', zIndex: 150, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
          <div style={{ backgroundColor: '#fff', borderRadius: 12, width: '100%', maxWidth: 680, maxHeight: '80vh', overflowY: 'auto', padding: '1.25rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.85rem' }}>
              <h3 style={{ margin: 0, fontWeight: 800, fontSize: '1rem' }}>Select Image from Media Library</h3>
              <button type="button" onClick={() => setMediaPickerTarget(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: '1.1rem' }}>✕</button>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(120px, 1fr))', gap: '0.65rem' }}>
              {mediaAssets.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => {
                    updateSelectedElementContent({ [mediaPickerTarget]: m.url, ...(mediaPickerTarget === 'url' && m.altText ? { alt: m.altText } : {}) });
                    setMediaPickerTarget(null);
                  }}
                  style={{ border: '1px solid #E2E8F0', borderRadius: 8, padding: 6, backgroundColor: '#fff', cursor: 'pointer', textAlign: 'left' }}
                >
                  <img src={m.url} alt={m.altText || m.originalName} style={{ width: '100%', height: 80, objectFit: 'cover', borderRadius: 4 }} />
                  <div style={{ fontSize: '0.68rem', marginTop: 4, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{m.originalName}</div>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* SAVE REUSABLE TEMPLATE MODAL (Replaces blocking browser prompt) */}
      {saveTemplateDialog && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(15,23,42,0.65)', zIndex: 170, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
          <form onSubmit={submitSaveTemplateDialog} style={{ backgroundColor: '#fff', borderRadius: 12, width: '100%', maxWidth: 440, padding: '1.35rem', boxShadow: '0 20px 45px rgba(0,0,0,0.25)' }}>
            <h3 style={{ margin: '0 0 0.4rem 0', fontWeight: 800, fontSize: '1.05rem', color: '#0F172A' }}>
              Save {saveTemplateDialog.templateType === 'section' ? 'Reusable Section' : 'Page Template'}
            </h3>
            <p style={{ margin: '0 0 0.85rem 0', fontSize: '0.82rem', color: '#64748B' }}>
              Store this layout inside the Reusable Template Library so it can be inserted into any page.
            </p>
            <div style={{ marginBottom: '1rem' }}>
              <label className="admin-label">Template Name *</label>
              <input
                type="text"
                required
                autoFocus
                value={saveTemplateDialog.name}
                onChange={(e) => setSaveTemplateDialog({ ...saveTemplateDialog, name: e.target.value })}
                className="admin-input"
              />
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
              <button type="button" onClick={() => setSaveTemplateDialog(null)} className="admin-btn admin-btn-secondary">Cancel</button>
              <button type="submit" className="admin-btn admin-btn-primary">Save to Library</button>
            </div>
          </form>
        </div>
      )}

      {/* PUBLISH CONFIRMATION MODAL (Module 2.10) */}
      {showPublishConfirm && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(15,23,42,0.65)', zIndex: 160, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
          <div style={{ backgroundColor: '#fff', borderRadius: 12, width: '100%', maxWidth: 480, padding: '1.35rem' }}>
            <h3 style={{ margin: '0 0 0.5rem 0', fontWeight: 800, fontSize: '1.05rem', color: '#0F172A' }}>
              Confirm Live Website Publication
            </h3>
            <p style={{ margin: '0 0 0.85rem 0', fontSize: '0.84rem', color: '#475569', lineHeight: 1.55 }}>
              Publishing saves a revision snapshot, updates the database, invalidates cache, and synchronizes <strong>{sections.length}</strong> visual section(s) directly to <code>{liveUrl}</code>.
            </p>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
              <button type="button" onClick={() => setShowPublishConfirm(false)} className="admin-btn admin-btn-secondary">
                Cancel
              </button>
              <a href={`${liveUrl}${liveUrl.includes('?') ? '&' : '?'}preview=true`} target="_blank" rel="noreferrer" className="admin-btn admin-btn-secondary">
                Open Draft Preview
              </a>
              <button type="button" disabled={saving} onClick={() => performSave('published')} className="admin-btn admin-btn-primary">
                {saving ? 'Publishing...' : 'Confirm & Publish Live'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
