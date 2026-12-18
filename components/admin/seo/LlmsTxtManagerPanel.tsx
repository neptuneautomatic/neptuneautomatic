'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { adminFetch } from '@/lib/adminApi';

export default function LlmsTxtManagerPanel() {
  const [loading, setLoading] = useState(true);
  const [published, setPublished] = useState<any>(null);
  const [versions, setVersions] = useState<any[]>([]);
  const [livePublicUrl, setLivePublicUrl] = useState('/llms.txt');
  const [localRootUrl, setLocalRootUrl] = useState('/llms.txt');
  const [liveCheck, setLiveCheck] = useState<any>(null);

  const [editorText, setEditorText] = useState('');
  const [mode, setMode] = useState<'auto' | 'manual'>('auto');
  const [validation, setValidation] = useState<{ status: string; errors: string[] } | null>(null);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const loadLlmsData = useCallback(async (verifyLive = false) => {
    setLoading(true);
    try {
      const res = await adminFetch(`/api/seo/llms-txt/${verifyLive ? '?verify=1' : ''}`);
      if (res.ok) {
        const d = await res.json();
        setPublished(d.published);
        setVersions(d.versions || []);
        if (d.livePublicUrl) setLivePublicUrl(d.livePublicUrl);
        if (d.localRootUrl) setLocalRootUrl(d.localRootUrl);
        if (d.liveCheck) setLiveCheck(d.liveCheck);
        if (d.draft?.content) {
          setEditorText(d.draft.content);
          setMode(d.draft.mode === 'manual' ? 'manual' : 'auto');
        } else if (d.published?.content) {
          setEditorText(d.published.content);
          setMode(d.published.mode === 'manual' ? 'manual' : 'auto');
        } else if (d.autoPreview) {
          setEditorText(d.autoPreview);
          setMode('auto');
        }
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadLlmsData(true);
  }, [loadLlmsData]);

  const handleGenerate = async (confirmOverwrite = false) => {
    setBusy(true);
    setFeedback(null);
    try {
      const res = await adminFetch('/api/seo/llms-txt/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'generate', confirmOverwrite }),
      });
      const d = await res.json();
      if (res.status === 409 && d.requiresConfirmation) {
        if (confirm(d.warning + ' Proceed?')) {
          await handleGenerate(true);
        }
        return;
      }
      if (!res.ok) {
        setFeedback({ type: 'error', text: d.error || 'Generation failed' });
      } else {
        setEditorText(d.generatedContent || '');
        setMode('auto');
        setValidation(d.validation || null);
        setFeedback({ type: 'success', text: 'Generated fresh structured Markdown from live published pages, products, blogs & events.' });
      }
    } finally {
      setBusy(false);
    }
  };

  const handleValidate = async () => {
    const res = await adminFetch('/api/seo/llms-txt/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'validate', content: editorText }),
    });
    const d = await res.json();
    if (d.validation) setValidation(d.validation);
  };

  const handleSaveOrPublish = async (action: 'save_draft' | 'publish') => {
    setBusy(true);
    setFeedback(null);
    try {
      const res = await adminFetch('/api/seo/llms-txt/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action, content: editorText, mode }),
      });
      const d = await res.json();
      if (!res.ok) {
        setFeedback({ type: 'error', text: d.error || 'Save failed' });
        if (d.validation) setValidation(d.validation);
      } else {
        setValidation(d.validation || null);
        setFeedback({
          type: 'success',
          text:
            action === 'publish'
              ? `Published v${d.version?.versionNumber} to root /llms.txt (Live HTTP ${d.version?.liveHttpStatus || 200}).`
              : `Saved draft v${d.version?.versionNumber} cleanly without changing live /llms.txt.`,
        });
        await loadLlmsData(action === 'publish');
      }
    } finally {
      setBusy(false);
    }
  };

  const handleUploadFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setBusy(true);
    setFeedback(null);
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('publish', 'true');
      const res = await adminFetch('/api/seo/llms-txt/', { method: 'POST', body: fd });
      const d = await res.json();
      if (!res.ok) {
        setFeedback({ type: 'error', text: d.error || 'Upload failed' });
      } else {
        setFeedback({ type: 'success', text: `Uploaded ${file.name} and published v${d.version?.versionNumber} live.` });
        await loadLlmsData(true);
      }
    } finally {
      setBusy(false);
    }
  };

  const handleRestore = async (versionId: string) => {
    if (!confirm('Restore this previous version and publish it live to /llms.txt?')) return;
    setBusy(true);
    try {
      const res = await adminFetch('/api/seo/llms-txt/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'restore', versionId }),
      });
      if (res.ok) {
        setFeedback({ type: 'success', text: 'Restored and published version cleanly.' });
        await loadLlmsData(true);
      }
    } finally {
      setBusy(false);
    }
  };

  const handleDownload = () => {
    const blob = new Blob([editorText], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'llms.txt';
    a.click();
    URL.revokeObjectURL(url);
  };

  const byteSize = typeof Blob !== 'undefined' ? new Blob([editorText]).size : editorText.length;

  return (
    <div>
      {/* Status Summary Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(185px, 1fr))', gap: '0.85rem', marginBottom: '1.25rem' }}>
        <div className="admin-card" style={{ padding: '1rem' }}>
          <div style={{ fontSize: '0.72rem', fontWeight: 700, color: '#64748B', textTransform: 'uppercase' }}>Live File Status</div>
          <div style={{ fontSize: '1.15rem', fontWeight: 800, color: liveCheck?.ok ? '#15803D' : '#D97706', marginTop: '0.2rem' }}>
            {liveCheck?.ok ? `LIVE · HTTP ${liveCheck.status}` : published ? 'Published (Verify Pending)' : 'Not Published'}
          </div>
          <a href="/llms.txt" target="_blank" rel="noopener noreferrer" style={{ fontSize: '0.75rem', color: '#01358b', fontWeight: 700 }}>
            {livePublicUrl} ↗
          </a>
        </div>
        <div className="admin-card" style={{ padding: '1rem' }}>
          <div style={{ fontSize: '0.72rem', fontWeight: 700, color: '#64748B', textTransform: 'uppercase' }}>Management Mode</div>
          <div style={{ fontSize: '1.15rem', fontWeight: 800, color: '#01358b', marginTop: '0.2rem', textTransform: 'uppercase' }}>
            {mode === 'auto' ? 'Auto-Synchronized' : 'Manual Override'}
          </div>
          <div style={{ fontSize: '0.74rem', color: '#64748B' }}>
            {published ? `Version v${published.versionNumber}` : 'Draft stage'}
          </div>
        </div>
        <div className="admin-card" style={{ padding: '1rem' }}>
          <div style={{ fontSize: '0.72rem', fontWeight: 700, color: '#64748B', textTransform: 'uppercase' }}>Payload Size</div>
          <div style={{ fontSize: '1.15rem', fontWeight: 800, color: '#0F172A', marginTop: '0.2rem' }}>
            {(byteSize / 1024).toFixed(2)} KB
          </div>
          <div style={{ fontSize: '0.74rem', color: '#64748B' }}>{byteSize} UTF-8 bytes</div>
        </div>
        <div className="admin-card" style={{ padding: '1rem' }}>
          <div style={{ fontSize: '0.72rem', fontWeight: 700, color: '#64748B', textTransform: 'uppercase' }}>Last Published</div>
          <div style={{ fontSize: '0.95rem', fontWeight: 800, color: '#0F172A', marginTop: '0.25rem' }}>
            {published?.publishedAt ? new Date(published.publishedAt).toLocaleString() : 'Never'}
          </div>
          <div style={{ fontSize: '0.73rem', color: '#64748B' }}>Validation: {published?.validationStatus || 'Pending'}</div>
        </div>
      </div>

      {feedback && (
        <div style={{ padding: '0.8rem 1rem', borderRadius: 8, marginBottom: '1rem', fontSize: '0.84rem', fontWeight: 600, backgroundColor: feedback.type === 'success' ? '#DCFCE7' : '#FEE2E2', color: feedback.type === 'success' ? '#15803D' : '#B91C1C' }}>
          {feedback.text}
        </div>
      )}

      {validation && (
        <div style={{ padding: '0.7rem 1rem', borderRadius: 8, marginBottom: '1rem', fontSize: '0.8rem', backgroundColor: validation.status === 'valid' ? '#F0FDF4' : '#FFFBEB', border: '1px solid #CBD5E1' }}>
          <strong>Markdown Validation ({validation.status.toUpperCase()}):</strong>{' '}
          {validation.errors?.length ? validation.errors.join(' | ') : 'Valid llms.txt specification, clean UTF-8, and zero private admin/API leaks.'}
        </div>
      )}

      {/* Action Toolbar */}
      <div className="admin-card" style={{ padding: '1rem 1.25rem', marginBottom: '1.25rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.65rem' }}>
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', alignItems: 'center' }}>
            <button type="button" disabled={busy || loading} onClick={() => handleGenerate(false)} className="admin-btn admin-btn-secondary admin-btn-sm">
              ↻ Auto-Generate from Live Site
            </button>
            <button type="button" disabled={busy} onClick={handleValidate} className="admin-btn admin-btn-secondary admin-btn-sm">
              Validate Syntax
            </button>
            <label className="admin-btn admin-btn-secondary admin-btn-sm" style={{ cursor: 'pointer' }}>
              Upload .txt / .md
              <input type="file" accept=".txt,.md,text/plain,text/markdown" style={{ display: 'none' }} onChange={handleUploadFile} />
            </label>
            <button type="button" onClick={handleDownload} className="admin-btn admin-btn-secondary admin-btn-sm">
              Download .txt
            </button>
            <a href={localRootUrl} target="_blank" rel="noopener noreferrer" className="admin-btn admin-btn-secondary admin-btn-sm" style={{ textDecoration: 'none' }}>
              Verify /llms.txt ↗
            </a>
          </div>

          <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
            <select value={mode} onChange={(e) => setMode(e.target.value as 'auto' | 'manual')} className="admin-select" style={{ width: 170 }}>
              <option value="auto">Auto Sync Mode</option>
              <option value="manual">Manual Lock Mode</option>
            </select>
            <button type="button" disabled={busy} onClick={() => handleSaveOrPublish('save_draft')} className="admin-btn admin-btn-secondary">
              Save Draft
            </button>
            <button type="button" disabled={busy} onClick={() => handleSaveOrPublish('publish')} className="admin-btn admin-btn-primary">
              {busy ? 'Publishing...' : 'Publish Live to /llms.txt'}
            </button>
          </div>
        </div>
      </div>

      {/* Split Editor & Live Preview */}
      <div style={{ display: 'grid', gridTemplateColumns: '1.15fr 0.85fr', gap: '1.25rem', marginBottom: '1.5rem' }}>
        <div className="admin-card" style={{ padding: '1rem' }}>
          <h4 style={{ margin: '0 0 0.6rem 0', fontSize: '0.92rem', fontWeight: 800 }}>Markdown Source Editor</h4>
          <textarea
            rows={22}
            value={editorText}
            onChange={(e) => {
              setEditorText(e.target.value);
              setMode('manual');
            }}
            spellCheck={false}
            style={{
              width: '100%',
              padding: '0.85rem',
              borderRadius: 8,
              border: '1px solid #334155',
              backgroundColor: '#0F172A',
              color: '#E2E8F0',
              fontFamily: 'monospace',
              fontSize: '0.78rem',
              lineHeight: 1.5,
            }}
          />
        </div>

        <div className="admin-card" style={{ padding: '1rem', overflowY: 'auto', maxHeight: 560 }}>
          <h4 style={{ margin: '0 0 0.6rem 0', fontSize: '0.92rem', fontWeight: 800 }}>Live Rendered Preview</h4>
          <div style={{ fontSize: '0.84rem', lineHeight: 1.65, color: '#1E293B' }}>
            {editorText.split('\n').map((line, i) => {
              if (line.startsWith('# ')) return <h2 key={i} style={{ fontSize: '1.2rem', fontWeight: 800, color: '#01358b', margin: '0.5rem 0' }}>{line.slice(2)}</h2>;
              if (line.startsWith('## ')) return <h3 key={i} style={{ fontSize: '0.98rem', fontWeight: 800, color: '#0F172A', borderBottom: '1px solid #E2E8F0', paddingBottom: '0.2rem', margin: '0.85rem 0 0.35rem' }}>{line.slice(3)}</h3>;
              if (line.startsWith('> ')) return <blockquote key={i} style={{ borderLeft: '3px solid #01358b', paddingLeft: '0.65rem', color: '#475569', margin: '0.4rem 0' }}>{line.slice(2)}</blockquote>;
              if (line.startsWith('- ')) return <div key={i} style={{ paddingLeft: '0.75rem', marginBottom: '0.2rem' }}>• {line.slice(2)}</div>;
              if (!line.trim()) return <div key={i} style={{ height: 6 }} />;
              return <div key={i}>{line}</div>;
            })}
          </div>
        </div>
      </div>

      {/* Version History */}
      <div className="admin-card">
        <div className="admin-card-header">
          <h3 className="admin-card-title">llms.txt Version History &amp; Rollback</h3>
        </div>
        <div className="admin-table-container">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Version</th>
                <th>Mode</th>
                <th>Status</th>
                <th>Size</th>
                <th>Validation</th>
                <th>Author</th>
                <th>Created</th>
                <th style={{ textAlign: 'right' }}>Action</th>
              </tr>
            </thead>
            <tbody>
              {versions.length === 0 ? (
                <tr><td colSpan={8} style={{ textAlign: 'center', color: '#94A3B8', padding: '1.5rem' }}>No saved llms.txt versions yet.</td></tr>
              ) : (
                versions.map((v) => (
                  <tr key={v.id}>
                    <td style={{ fontWeight: 800 }}>v{v.versionNumber}</td>
                    <td>{v.mode}</td>
                    <td><span className={`admin-badge ${v.status === 'published' ? 'admin-badge-success' : 'admin-badge-secondary'}`}>{v.status}</span></td>
                    <td>{v.sizeBytes} B</td>
                    <td>{v.validationStatus}</td>
                    <td>{v.createdByName || 'System'}</td>
                    <td style={{ fontSize: '0.76rem', color: '#64748B' }}>{new Date(v.createdAt).toLocaleString()}</td>
                    <td style={{ textAlign: 'right' }}>
                      <button type="button" onClick={() => setEditorText(v.content)} className="admin-btn admin-btn-secondary admin-btn-sm" style={{ marginRight: '0.35rem' }}>
                        Load in Editor
                      </button>
                      <button type="button" disabled={busy} onClick={() => handleRestore(v.id)} className="admin-btn admin-btn-primary admin-btn-sm">
                        Restore &amp; Publish
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
