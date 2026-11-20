'use client';

import React, { useState } from 'react';

export type StudioMode = 'editor' | 'builder' | 'split' | 'preview';
export type StudioViewport = 'desktop' | 'tablet' | 'mobile';

interface FullScreenStudioModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  slug?: string;
  entityType: 'post' | 'category' | 'product' | 'page';
  status?: string;
  liveUrl?: string;
  onSave: () => Promise<void>;
  saving: boolean;
  saveMessage?: string;
  editorContent: React.ReactNode;
  livePreviewContent: React.ReactNode;
  visualBuilderContent: React.ReactNode;
}

export default function FullScreenStudioModal({
  isOpen,
  onClose,
  title,
  subtitle,
  slug,
  entityType,
  status = 'published',
  liveUrl,
  onSave,
  saving,
  saveMessage,
  editorContent,
  livePreviewContent,
  visualBuilderContent,
}: FullScreenStudioModalProps) {
  const [activeMode, setActiveMode] = useState<StudioMode>('split');
  const [viewport, setViewport] = useState<StudioViewport>('desktop');
  const [dirty, setDirty] = useState(false);

  if (!isOpen) return null;

  const entityTypeLabels: Record<string, { label: string; icon: string; color: string }> = {
    post: { label: 'Blog Article', icon: '📝', color: '#2563EB' },
    category: { label: 'Product Category', icon: '📁', color: '#7C3AED' },
    product: { label: 'Product Catalogue', icon: '⚙️', color: '#D97706' },
    page: { label: 'Landing Page', icon: '🌐', color: '#059669' },
  };

  const currentEntity = entityTypeLabels[entityType] || { label: 'Content', icon: '📄', color: '#2563EB' };

  const getViewportWidth = () => {
    switch (viewport) {
      case 'mobile':
        return '375px';
      case 'tablet':
        return '768px';
      default:
        return '100%';
    }
  };

  const handleClose = () => {
    onClose();
  };

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 999999,
        backgroundColor: '#0F172A',
        color: '#F8FAFC',
        display: 'flex',
        flexDirection: 'column',
        fontFamily: "'Lexend', -apple-system, sans-serif",
        overflow: 'hidden',
      }}
    >
      {/* =========================================================================
          TOP STUDIO TOOLBAR (FULL WIDTH)
          ========================================================================= */}
      <header
        style={{
          height: '62px',
          backgroundColor: '#0A1128',
          borderBottom: '1px solid #1E293B',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '0 1.25rem',
          flexShrink: 0,
          zIndex: 50,
        }}
      >
        {/* Left: Back Button, Entity Badge & Title */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem', minWidth: 0 }}>
          <button
            type="button"
            onClick={handleClose}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              backgroundColor: 'rgba(255, 255, 255, 0.08)',
              color: '#CBD5E1',
              border: 'none',
              padding: '6px 12px',
              borderRadius: '6px',
              fontSize: '0.8rem',
              fontWeight: 600,
              cursor: 'pointer',
              transition: 'background 0.2s',
            }}
          >
            &larr; Close Studio
          </button>

          <div style={{ height: '22px', width: '1px', backgroundColor: '#334155' }} />

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0 }}>
            <span
              style={{
                backgroundColor: currentEntity.color,
                color: '#FFFFFF',
                padding: '3px 8px',
                borderRadius: '4px',
                fontSize: '0.72rem',
                fontWeight: 800,
                textTransform: 'uppercase',
                display: 'flex',
                alignItems: 'center',
                gap: '4px',
                flexShrink: 0,
              }}
            >
              <span>{currentEntity.icon}</span>
              <span>{currentEntity.label}</span>
            </span>

            <div style={{ minWidth: 0, overflow: 'hidden' }}>
              <div
                style={{
                  fontWeight: 800,
                  fontSize: '0.92rem',
                  color: '#FFFFFF',
                  whiteSpace: 'nowrap',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  maxWidth: '280px',
                }}
              >
                {title || 'Untitled'}
              </div>
              {slug && (
                <div style={{ fontSize: '0.72rem', color: '#94A3B8', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  Live Path: {liveUrl || `/${slug}`}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Center: Mode Selector Pills */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', backgroundColor: '#1E293B', padding: '4px', borderRadius: '8px', border: '1px solid #334155' }}>
          <button
            type="button"
            onClick={() => setActiveMode('split')}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              padding: '6px 14px',
              borderRadius: '6px',
              fontSize: '0.8rem',
              fontWeight: 700,
              border: 'none',
              cursor: 'pointer',
              backgroundColor: activeMode === 'split' ? '#01358B' : 'transparent',
              color: activeMode === 'split' ? '#FFFFFF' : '#94A3B8',
              boxShadow: activeMode === 'split' ? '0 2px 6px rgba(1, 53, 139, 0.4)' : 'none',
              transition: 'all 0.15s ease',
            }}
          >
            <span>👁️</span>
            <span>Split Studio (Live Sync)</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveMode('editor')}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              padding: '6px 14px',
              borderRadius: '6px',
              fontSize: '0.8rem',
              fontWeight: 700,
              border: 'none',
              cursor: 'pointer',
              backgroundColor: activeMode === 'editor' ? '#01358B' : 'transparent',
              color: activeMode === 'editor' ? '#FFFFFF' : '#94A3B8',
              boxShadow: activeMode === 'editor' ? '0 2px 6px rgba(1, 53, 139, 0.4)' : 'none',
              transition: 'all 0.15s ease',
            }}
          >
            <span>📝</span>
            <span>{entityType === 'post' ? 'Blog Editor' : 'Details & SEO'}</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveMode('builder')}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              padding: '6px 14px',
              borderRadius: '6px',
              fontSize: '0.8rem',
              fontWeight: 700,
              border: 'none',
              cursor: 'pointer',
              backgroundColor: activeMode === 'builder' ? '#01358B' : 'transparent',
              color: activeMode === 'builder' ? '#FFFFFF' : '#94A3B8',
              boxShadow: activeMode === 'builder' ? '0 2px 6px rgba(1, 53, 139, 0.4)' : 'none',
              transition: 'all 0.15s ease',
            }}
          >
            <span>🎨</span>
            <span>Visual Page Builder</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveMode('preview')}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              padding: '6px 14px',
              borderRadius: '6px',
              fontSize: '0.8rem',
              fontWeight: 700,
              border: 'none',
              cursor: 'pointer',
              backgroundColor: activeMode === 'preview' ? '#01358B' : 'transparent',
              color: activeMode === 'preview' ? '#FFFFFF' : '#94A3B8',
              boxShadow: activeMode === 'preview' ? '0 2px 6px rgba(1, 53, 139, 0.4)' : 'none',
              transition: 'all 0.15s ease',
            }}
          >
            <span>🌐</span>
            <span>Full Preview</span>
          </button>
        </div>

        {/* Right: Viewport Controls, Live Site Link & Save Button */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
          {(activeMode === 'split' || activeMode === 'preview') && (
            <div style={{ display: 'flex', alignItems: 'center', backgroundColor: '#1E293B', borderRadius: '6px', border: '1px solid #334155', padding: '2px' }}>
              <button
                type="button"
                onClick={() => setViewport('desktop')}
                title="Desktop Viewport"
                style={{
                  background: viewport === 'desktop' ? '#334155' : 'transparent',
                  color: viewport === 'desktop' ? '#FFFFFF' : '#94A3B8',
                  border: 'none',
                  padding: '4px 8px',
                  borderRadius: 4,
                  cursor: 'pointer',
                  fontSize: '0.82rem',
                }}
              >
                🖥️
              </button>
              <button
                type="button"
                onClick={() => setViewport('tablet')}
                title="Tablet Viewport (768px)"
                style={{
                  background: viewport === 'tablet' ? '#334155' : 'transparent',
                  color: viewport === 'tablet' ? '#FFFFFF' : '#94A3B8',
                  border: 'none',
                  padding: '4px 8px',
                  borderRadius: 4,
                  cursor: 'pointer',
                  fontSize: '0.82rem',
                }}
              >
                📱 Tablet
              </button>
              <button
                type="button"
                onClick={() => setViewport('mobile')}
                title="Mobile Viewport (375px)"
                style={{
                  background: viewport === 'mobile' ? '#334155' : 'transparent',
                  color: viewport === 'mobile' ? '#FFFFFF' : '#94A3B8',
                  border: 'none',
                  padding: '4px 8px',
                  borderRadius: 4,
                  cursor: 'pointer',
                  fontSize: '0.82rem',
                }}
              >
                📲 Mobile
              </button>
            </div>
          )}

          {liveUrl && (
            <a
              href={liveUrl}
              target="_blank"
              rel="noreferrer"
              style={{
                backgroundColor: 'rgba(255, 255, 255, 0.08)',
                color: '#CBD5E1',
                padding: '7px 12px',
                borderRadius: '6px',
                fontSize: '0.8rem',
                fontWeight: 600,
                textDecoration: 'none',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px',
              }}
            >
              <span>Live Site ↗</span>
            </a>
          )}

          <button
            type="button"
            onClick={onSave}
            disabled={saving}
            style={{
              backgroundColor: '#01358B',
              color: '#FFFFFF',
              border: 'none',
              borderRadius: '6px',
              padding: '8px 18px',
              fontSize: '0.85rem',
              fontWeight: 800,
              cursor: saving ? 'not-allowed' : 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              boxShadow: '0 4px 14px rgba(1, 53, 139, 0.35)',
            }}
          >
            <span>{saving ? '⏳' : '💾'}</span>
            <span>{saving ? 'Updating Live...' : 'Save & Publish'}</span>
          </button>
        </div>
      </header>

      {/* Save Message Banner */}
      {saveMessage && (
        <div style={{ backgroundColor: '#10B981', color: '#FFFFFF', padding: '6px 16px', fontSize: '0.8rem', fontWeight: 700, textAlign: 'center', zIndex: 40 }}>
          {saveMessage}
        </div>
      )}

      {/* =========================================================================
          WORKSPACE CONTENT AREA
          ========================================================================= */}
      <div style={{ flex: 1, display: 'flex', minHeight: 0, overflow: 'hidden' }}>
        {/* 1. VISUAL PAGE BUILDER FULL CANVAS MODE */}
        {activeMode === 'builder' && (
          <div style={{ flex: 1, height: '100%', overflow: 'hidden' }}>
            {visualBuilderContent}
          </div>
        )}

        {/* 2. PURE EDITOR / FORM MODE */}
        {activeMode === 'editor' && (
          <div style={{ flex: 1, height: '100%', overflowY: 'auto', backgroundColor: '#FFFFFF', color: '#111827', padding: '2rem' }}>
            <div style={{ maxWidth: '1000px', margin: '0 auto' }}>
              {editorContent}
            </div>
          </div>
        )}

        {/* 3. PURE FULL PREVIEW MODE */}
        {activeMode === 'preview' && (
          <div style={{ flex: 1, height: '100%', overflowY: 'auto', backgroundColor: '#0A0F1D', padding: '24px', display: 'flex', justifyContent: 'center' }}>
            <div
              style={{
                width: getViewportWidth(),
                transition: 'width 0.3s ease',
                backgroundColor: '#FFFFFF',
                borderRadius: viewport !== 'desktop' ? '16px' : '0',
                boxShadow: '0 20px 40px rgba(0,0,0,0.5)',
                overflow: 'hidden',
                minHeight: '100%',
              }}
            >
              {livePreviewContent}
            </div>
          </div>
        )}

        {/* 4. SPLIT STUDIO MODE: (Left: Editor, Right: Realtime Preview) */}
        {activeMode === 'split' && (
          <div style={{ flex: 1, display: 'flex', height: '100%', overflow: 'hidden' }}>
            {/* Left Column: Form & Block Editor (45% Width) */}
            <div
              style={{
                width: '45%',
                height: '100%',
                overflowY: 'auto',
                backgroundColor: '#FFFFFF',
                color: '#111827',
                borderRight: '2px solid #1E293B',
                padding: '24px',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px', borderBottom: '1px solid #E2E8F0', paddingBottom: '12px' }}>
                <div style={{ fontSize: '0.85rem', fontWeight: 800, color: '#01358B', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  Interactive Form &amp; Block Editor
                </div>
                <span style={{ fontSize: '0.72rem', color: '#10B981', fontWeight: 700, background: '#DCFCE7', padding: '2px 8px', borderRadius: 999 }}>
                  ● Realtime Sync Active
                </span>
              </div>

              {editorContent}
            </div>

            {/* Right Column: Real-time Live Preview (55% Width) */}
            <div
              style={{
                width: '55%',
                height: '100%',
                overflowY: 'auto',
                backgroundColor: '#0F172A',
                padding: '20px',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
              }}
            >
              <div style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px', color: '#94A3B8', fontSize: '0.75rem', fontWeight: 600 }}>
                <span>Real-time Live Canvas ({viewport.toUpperCase()})</span>
                <span>Updates synchronously with every edit</span>
              </div>

              <div
                style={{
                  width: getViewportWidth(),
                  transition: 'width 0.3s ease',
                  backgroundColor: '#FFFFFF',
                  borderRadius: viewport !== 'desktop' ? '16px' : '8px',
                  boxShadow: '0 20px 40px rgba(0,0,0,0.5)',
                  overflow: 'hidden',
                  minHeight: '800px',
                }}
              >
                {livePreviewContent}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
