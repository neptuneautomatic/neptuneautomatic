'use client';

import React, { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { adminFetch } from '@/lib/adminApi';
import { useAdmin } from '@/app/admin/components/AdminContext';
import ElementorWorkspace, { BuilderPageSettings } from '@/components/admin/visual-builder/ElementorWorkspace';
import { getDefaultStarterSections, PageSection } from '@/components/admin/visual-builder/builderTypes';

export default function VisualBuilderRoutePage() {
  const params = useParams();
  const entityType = String(params?.entityType || 'page');
  const id = String(params?.id || '');
  const { user } = useAdmin();

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [sections, setSections] = useState<PageSection[]>([]);
  const [settings, setSettings] = useState<BuilderPageSettings | null>(null);
  const [revisions, setRevisions] = useState<any[]>([]);
  const [liveUrl, setLiveUrl] = useState('/');
  const [conflictBanner, setConflictBanner] = useState<string>('');

  const loadEntity = async () => {
    try {
      setLoading(true);
      setError('');

      if (entityType === 'page') {
        const res = await adminFetch(`/api/pages/${id}/`);
        if (!res.ok) throw new Error('Page not found.');
        const data = await res.json();
        const p = data.page;

        if (data.conflictLock) {
          setConflictBanner(`Heads up: Currently locked by ${data.conflictLock.lockedByName}. Saving will create a new revision.`);
        } else {
          adminFetch(`/api/pages/${id}/`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ action: 'acquire_lock' }),
          }).catch(() => {});
        }

        let parsed: PageSection[] = [];
        try {
          if (p.contentJson) {
            const raw = JSON.parse(p.contentJson);
            parsed = Array.isArray(raw) ? raw : raw.sections || [];
          }
        } catch {}
        if (parsed.length === 0) parsed = getDefaultStarterSections();

        const coreRoots = new Set(['home', 'why-neptune', 'contact', 'leadership', 'careers', 'privacy-policy', 'terms-and-conditions']);
        setLiveUrl(p.slug === 'home' ? '/' : coreRoots.has(p.slug) ? `/${p.slug}/` : `/p/${p.slug}/`);
        setSections(parsed);
        setRevisions(p.revisions || []);
        setSettings({
          title: p.title,
          slug: p.slug,
          status: p.status,
          headerVisible: p.headerVisible !== false,
          footerVisible: p.footerVisible !== false,
          sidebarVisible: Boolean(p.sidebarVisible),
          contentWidth: p.contentWidth || 'boxed',
          fullWidth: Boolean(p.fullWidth),
          customCss: p.customCss || '',
          customJs: p.customJs || '',
          cssClass: p.cssClass || '',
        });
      } else if (entityType === 'template') {
        const res = await adminFetch(`/api/templates/?id=${id}`);
        if (!res.ok) throw new Error('Template not found.');
        const data = await res.json();
        const t = data.template;
        let parsed: PageSection[] = [];
        try {
          parsed = JSON.parse(t.contentJson || '[]');
        } catch {}
        setLiveUrl('/');
        setSections(Array.isArray(parsed) && parsed.length > 0 ? parsed : getDefaultStarterSections());
        setRevisions(t.revisions || []);
        setSettings({
          title: t.name,
          slug: t.slug,
          status: t.status,
          headerVisible: true,
          footerVisible: true,
          sidebarVisible: false,
          contentWidth: 'boxed',
          fullWidth: false,
          customCss: t.cssContent || '',
          customJs: '',
          cssClass: '',
        });
      } else if (entityType === 'product') {
        const res = await adminFetch(`/api/products/${id}/`);
        if (!res.ok) throw new Error('Product not found.');
        const data = await res.json();
        const pr = data.product;
        let parsed: PageSection[] = [];
        try {
          if (pr.contentJson) parsed = JSON.parse(pr.contentJson);
        } catch {}
        setLiveUrl(`/products/${pr.categorySlug}/${pr.slug}/`);
        setSections(Array.isArray(parsed) && parsed.length > 0 ? parsed : getDefaultStarterSections());
        setRevisions(data.revisions || []);
        setSettings({
          title: pr.name,
          slug: pr.slug,
          status: pr.status,
          headerVisible: true,
          footerVisible: true,
          sidebarVisible: false,
          contentWidth: 'boxed',
          fullWidth: false,
          customCss: '',
          customJs: '',
          cssClass: '',
        });
      } else {
        throw new Error(`Unsupported Visual Builder target: ${entityType}`);
      }
    } catch (err: any) {
      setError(err.message || 'Failed to load visual builder.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadEntity();
    return () => {
      if (entityType === 'page' && id) {
        adminFetch(`/api/pages/${id}/`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'release_lock' }),
        }).catch(() => {});
      }
    };
  }, [entityType, id]);

  if (loading) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', backgroundColor: '#0F172A', color: '#F8FAFC', fontFamily: "'IBM Plex Sans', -apple-system, BlinkMacSystemFont, sans-serif" }}>
        <div style={{ width: 42, height: 42, borderRadius: '50%', border: '3px solid #334155', borderTopColor: '#38BDF8', animation: 'spin 0.9s linear infinite', marginBottom: '1rem' }} />
        <div style={{ fontWeight: 700, fontSize: '0.95rem' }}>Loading Live Visual Studio...</div>
        <style dangerouslySetInnerHTML={{ __html: `@keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }` }} />
      </div>
    );
  }

  if (error || !settings) {
    return (
      <div style={{ padding: '3rem', textAlign: 'center' }}>
        <p style={{ color: '#DC2626', fontWeight: 700 }}>{error || 'Unable to load canvas'}</p>
        <Link href="/admin/content" className="admin-btn admin-btn-secondary">← Back to Content</Link>
      </div>
    );
  }

  const canEditJs = ['super_admin', 'admin'].includes(user?.role?.slug || '');
  const backHref = entityType === 'template' ? '/admin/templates' : entityType === 'product' ? '/admin/products' : '/admin/pages';

  const handleSave = async ({
    sections: nextSections,
    settings: nextSettings,
    targetStatus,
  }: {
    sections: PageSection[];
    settings: BuilderPageSettings;
    targetStatus?: string;
  }) => {
    if (entityType === 'page') {
      const res = await adminFetch(`/api/pages/${id}/`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: nextSettings.title,
          slug: nextSettings.slug,
          status: targetStatus || nextSettings.status,
          headerVisible: nextSettings.headerVisible,
          footerVisible: nextSettings.footerVisible,
          sidebarVisible: nextSettings.sidebarVisible,
          contentWidth: nextSettings.contentWidth,
          fullWidth: nextSettings.fullWidth,
          customCss: nextSettings.customCss,
          customJs: nextSettings.customJs,
          contentJson: nextSections,
          forceOverwrite: true,
        }),
      });
      const d = await res.json();
      if (res.ok && d.page) {
        return { ok: true, message: d.verification?.message || 'Page saved and synchronized live.' };
      }
      return { ok: false, message: d.error || 'Failed to save page.' };
    }

    if (entityType === 'template') {
      const res = await adminFetch('/api/templates/', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id,
          name: nextSettings.title,
          status: targetStatus || nextSettings.status,
          contentJson: nextSections,
          cssContent: nextSettings.customCss,
        }),
      });
      const d = await res.json();
      return { ok: res.ok, message: d.error || 'Template saved cleanly.' };
    }

    if (entityType === 'product') {
      const res = await adminFetch(`/api/products/${id}/`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: nextSettings.title,
          status: targetStatus || nextSettings.status,
          contentJson: nextSections,
        }),
      });
      const d = await res.json();
      return { ok: res.ok, message: d.error || 'Product layout updated cleanly.' };
    }

    return { ok: false, message: 'Unsupported type' };
  };

  const handleRestoreRevision = async (revisionId: string) => {
    if (!confirm('Restore this previous revision? Current state will be preserved as a new revision.')) return;
    if (entityType === 'page') {
      const res = await adminFetch(`/api/pages/${id}/`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'restore_revision', revisionId }),
      });
      if (res.ok) await loadEntity();
    } else if (entityType === 'template') {
      const res = await adminFetch('/api/templates/', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, action: 'restore_revision', revisionId }),
      });
      if (res.ok) await loadEntity();
    }
  };

  return (
    <>
      {conflictBanner && (
        <div style={{ position: 'fixed', top: 56, left: '50%', transform: 'translateX(-50%)', zIndex: 120, backgroundColor: '#FEF3C7', color: '#92400E', padding: '4px 12px', borderRadius: 6, fontSize: '0.76rem', fontWeight: 700, border: '1px solid #F59E0B' }}>
          {conflictBanner}
        </div>
      )}
      <ElementorWorkspace
        entityType={entityType}
        entityId={id}
        initialSections={sections}
        initialSettings={settings}
        liveUrl={liveUrl}
        backHref={backHref}
        revisions={revisions}
        canEditJs={canEditJs}
        onSavePayload={handleSave}
        onRestoreRevision={handleRestoreRevision}
      />
    </>
  );
}
