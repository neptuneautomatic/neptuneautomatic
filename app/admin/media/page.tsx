'use client';

import React, { useEffect, useState, useRef, useCallback } from 'react';
import { adminFetch } from '@/lib/adminApi';

interface MediaItem {
  id: string;
  filename: string;
  originalName: string;
  mimeType: string;
  extension: string;
  size: number;
  width?: number | null;
  height?: number | null;
  url: string;
  optimizedWebpUrl?: string | null;
  altText?: string | null;
  title?: string | null;
  caption?: string | null;
  description?: string | null;
  folder: string;
  createdAt: string;
  _count?: { usages: number };
}

interface MediaStats {
  totalFiles: number;
  imagesCount: number;
  videosCount: number;
  pdfsCount: number;
  docsCount: number;
  totalBytes: number;
}

interface FolderItem {
  name: string;
  slug: string;
  count: number;
}

export default function AdminMediaPage() {
  const [mediaList, setMediaList] = useState<MediaItem[]>([]);
  const [stats, setStats] = useState<MediaStats>({
    totalFiles: 0,
    imagesCount: 0,
    videosCount: 0,
    pdfsCount: 0,
    docsCount: 0,
    totalBytes: 0,
  });
  const [folders, setFolders] = useState<FolderItem[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters & Sorting
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [folderFilter, setFolderFilter] = useState('all');
  const [sortBy, setSortBy] = useState('date_desc');

  // Multi-select
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [selectedItem, setSelectedItem] = useState<MediaItem | null>(null);
  const [copySuccess, setCopySuccess] = useState(false);

  // Upload & Progress
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const xhrRef = useRef<XMLHttpRequest | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const replaceInputRef = useRef<HTMLInputElement>(null);

  // Folders creation & bulk move
  const [newFolderName, setNewFolderName] = useState('');
  const [creatingFolder, setCreatingFolder] = useState(false);
  const [moveTargetFolder, setMoveTargetFolder] = useState('general');

  // Detail Editor State
  const [editFilename, setEditFilename] = useState('');
  const [editTitle, setEditTitle] = useState('');
  const [editAltText, setEditAltText] = useState('');
  const [editCaption, setEditCaption] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editFolder, setEditFolder] = useState('general');
  const [savingDetails, setSavingDetails] = useState(false);
  const [convertingWebp, setConvertingWebp] = useState(false);
  const [usageReferences, setUsageReferences] = useState<string[] | null>(null);

  const fetchMedia = useCallback(async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams({
        limit: '100',
        sort: sortBy,
      });
      if (search.trim()) params.set('search', search.trim());
      if (typeFilter !== 'all') params.set('type', typeFilter);
      if (folderFilter !== 'all') params.set('folder', folderFilter);

      const res = await adminFetch(`/api/media/?${params.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setMediaList(data.media || []);
        if (data.stats) setStats(data.stats);
        if (data.folders) setFolders(data.folders);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, [search, typeFilter, folderFilter, sortBy]);

  useEffect(() => {
    fetchMedia();
  }, [fetchMedia]);

  useEffect(() => {
    if (selectedItem) {
      setEditFilename(selectedItem.filename);
      setEditTitle(selectedItem.title || '');
      setEditAltText(selectedItem.altText || '');
      setEditCaption(selectedItem.caption || '');
      setEditDescription(selectedItem.description || '');
      setEditFolder(selectedItem.folder || 'general');
      setUsageReferences(null);
    }
  }, [selectedItem]);

  const performUpload = (files: FileList | File[], allowDuplicate = false) => {
    const fileArr = Array.from(files);
    if (fileArr.length === 0) return;

    setUploading(true);
    setUploadProgress(5);
    setFeedback(null);

    const formData = new FormData();
    fileArr.forEach((f) => formData.append('files', f));
    formData.append('folder', folderFilter !== 'all' ? folderFilter : 'general');
    if (allowDuplicate) formData.append('allowDuplicate', 'true');

    const xhr = new XMLHttpRequest();
    xhrRef.current = xhr;
    xhr.open('POST', '/api/media/');
    xhr.withCredentials = true;

    xhr.upload.onprogress = (ev) => {
      if (ev.lengthComputable) {
        setUploadProgress(Math.round((ev.loaded / ev.total) * 100));
      }
    };

    xhr.onload = async () => {
      setUploading(false);
      setUploadProgress(0);
      xhrRef.current = null;

      try {
        const json = JSON.parse(xhr.responseText || '{}');
        if (xhr.status >= 200 && xhr.status < 300) {
          const uploadedCount = (json.items || []).length || 1;
          setFeedback({
            type: 'success',
            text: `Uploaded ${uploadedCount} file(s) successfully.${
              json.duplicatesDetected?.length ? ` (${json.duplicatesDetected.length} matched existing checksum)` : ''
            }`,
          });
          await fetchMedia();
          if (json.media) setSelectedItem(json.media);
        } else if (xhr.status === 409 && json.duplicate) {
          if (confirm(`${json.error}\n\nClick OK to upload a separate copy anyway.`)) {
            performUpload(fileArr, true);
          }
        } else {
          setFeedback({ type: 'error', text: json.error || 'Upload failed' });
        }
      } catch {
        setFeedback({ type: 'error', text: 'Failed to parse upload server response.' });
      }
    };

    xhr.onabort = () => {
      setUploading(false);
      setUploadProgress(0);
      xhrRef.current = null;
      setFeedback({ type: 'error', text: 'Upload cancelled by user.' });
    };

    xhr.onerror = () => {
      setUploading(false);
      setUploadProgress(0);
      xhrRef.current = null;
      setFeedback({ type: 'error', text: 'Network error while uploading media.' });
    };

    xhr.send(formData);
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      performUpload(e.target.files);
    }
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleReplaceFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !selectedItem) return;
    setUploading(true);
    setFeedback(null);
    try {
      const fd = new FormData();
      fd.append('files', file);
      fd.append('replaceId', selectedItem.id);
      const res = await adminFetch('/api/media/', { method: 'POST', body: fd });
      const data = await res.json();
      if (res.ok) {
        setFeedback({ type: 'success', text: `Replaced asset "${selectedItem.originalName}" successfully.` });
        setSelectedItem(data.media);
        await fetchMedia();
      } else {
        setFeedback({ type: 'error', text: data.error || 'Replacement failed.' });
      }
    } catch {
      setFeedback({ type: 'error', text: 'Network error replacing asset.' });
    } finally {
      setUploading(false);
      if (replaceInputRef.current) replaceInputRef.current.value = '';
    }
  };

  const handleGenerateWebP = async () => {
    if (!selectedItem || !selectedItem.mimeType.startsWith('image/')) return;
    setConvertingWebp(true);
    setFeedback(null);

    try {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.src = selectedItem.url;

      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error('Could not decode image for WebP conversion.'));
      });

      const canvas = document.createElement('canvas');
      canvas.width = img.naturalWidth || img.width;
      canvas.height = img.naturalHeight || img.height;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Canvas context unavailable');
      ctx.drawImage(img, 0, 0);

      const webpBlob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob((blob) => resolve(blob), 'image/webp', 0.85)
      );
      if (!webpBlob) throw new Error('Browser failed WebP encoding');

      const fd = new FormData();
      const webpFile = new File([webpBlob], `${selectedItem.filename.replace(/\.[^.]+$/, '')}.webp`, {
        type: 'image/webp',
      });
      fd.append('files', webpFile);
      fd.append('webpForId', selectedItem.id);

      const res = await adminFetch('/api/media/', { method: 'POST', body: fd });
      const data = await res.json();
      if (res.ok) {
        setFeedback({
          type: 'success',
          text: `Generated WebP version (${formatBytes(webpBlob.size)}) at ${data.webpUrl}. Original file preserved.`,
        });
        setSelectedItem(data.media);
        await fetchMedia();
      } else {
        setFeedback({ type: 'error', text: data.error || 'Failed to save WebP asset.' });
      }
    } catch (err: any) {
      setFeedback({ type: 'error', text: err.message || 'WebP conversion error.' });
    } finally {
      setConvertingWebp(false);
    }
  };

  const handleSaveDetails = async () => {
    if (!selectedItem) return;
    setSavingDetails(true);
    setFeedback(null);
    try {
      const res = await adminFetch('/api/media/', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: selectedItem.id,
          newFilename: editFilename !== selectedItem.filename ? editFilename : undefined,
          title: editTitle,
          altText: editAltText,
          caption: editCaption,
          description: editDescription,
          folder: editFolder,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setSelectedItem(data.media);
        setFeedback({ type: 'success', text: 'Image SEO details and filename saved.' });
        await fetchMedia();
      } else {
        setFeedback({ type: 'error', text: data.error || 'Failed to update media details.' });
      }
    } catch {
      setFeedback({ type: 'error', text: 'Failed to save media details.' });
    } finally {
      setSavingDetails(false);
    }
  };

  const handleCheckUsage = async (id: string) => {
    try {
      const res = await adminFetch('/api/media/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'check_usage', id }),
      });
      const data = await res.json();
      if (res.ok) {
        setUsageReferences(data.references || []);
      }
    } catch {}
  };

  const handleDelete = async (id: string, name: string, force = false) => {
    if (!force && !confirm(`Delete "${name}"? Live references will be checked first.`)) return;

    try {
      const res = await adminFetch(`/api/media/?id=${id}${force ? '&force=true' : ''}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (res.ok) {
        setSelectedItem(null);
        setSelectedIds((prev) => prev.filter((x) => x !== id));
        setFeedback({ type: 'success', text: `Deleted "${name}".` });
        fetchMedia();
      } else if (res.status === 409 && data.inUse) {
        if (confirm(`${data.error}\n\nAre you sure you want to FORCE delete this referenced file?`)) {
          handleDelete(id, name, true);
        }
      } else {
        setFeedback({ type: 'error', text: data.error || 'Could not delete file.' });
      }
    } catch {
      setFeedback({ type: 'error', text: 'Error communicating with server.' });
    }
  };

  const handleBulkDelete = async (force = false) => {
    if (selectedIds.length === 0) return;
    if (!force && !confirm(`Delete ${selectedIds.length} selected media file(s)?`)) return;

    try {
      const res = await adminFetch('/api/media/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'bulk_delete', ids: selectedIds, force }),
      });
      const data = await res.json();
      if (res.ok) {
        setSelectedIds([]);
        if (selectedItem && selectedIds.includes(selectedItem.id)) setSelectedItem(null);
        setFeedback({ type: 'success', text: `Deleted ${data.deletedCount} file(s).` });
        fetchMedia();
      } else if (res.status === 409 && data.inUse) {
        if (confirm(`${data.error}\n\nProceed with force deletion?`)) {
          handleBulkDelete(true);
        }
      } else {
        setFeedback({ type: 'error', text: data.error || 'Bulk delete failed.' });
      }
    } catch {
      setFeedback({ type: 'error', text: 'Bulk delete request failed.' });
    }
  };

  const handleBulkMove = async () => {
    if (selectedIds.length === 0) return;
    try {
      const res = await adminFetch('/api/media/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'move_folder', ids: selectedIds, folder: moveTargetFolder }),
      });
      const data = await res.json();
      if (res.ok) {
        setFeedback({ type: 'success', text: `Moved ${data.movedCount} item(s) to folder "${moveTargetFolder}".` });
        setSelectedIds([]);
        fetchMedia();
      }
    } catch {}
  };

  const handleCreateFolder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFolderName.trim()) return;
    setCreatingFolder(true);
    try {
      const res = await adminFetch('/api/media/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'create_folder', name: newFolderName.trim() }),
      });
      const data = await res.json();
      if (res.ok) {
        setNewFolderName('');
        setFeedback({ type: 'success', text: `Created folder "${data.folder.name}".` });
        await fetchMedia();
      } else {
        setFeedback({ type: 'error', text: data.error || 'Failed to create folder.' });
      }
    } finally {
      setCreatingFolder(false);
    }
  };

  const formatBytes = (bytes: number) => {
    if (!bytes) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
  };

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  return (
    <div>
      {/* Header Bar */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.25rem', flexWrap: 'wrap', gap: '0.75rem' }}>
        <div>
          <h2 style={{ fontSize: '1.3rem', fontWeight: 800, color: '#0F172A', margin: 0 }}>
            Media Library & Asset Optimization
          </h2>
          <p style={{ fontSize: '0.82rem', color: '#64748B', margin: '2px 0 0 0' }}>
            Upload, organize folders, edit Image SEO metadata, generate WebP variants, and inspect live usage links
          </p>
        </div>

        <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileInputChange}
            multiple
            style={{ display: 'none' }}
            accept="image/*,application/pdf,video/mp4,video/webm,.doc,.docx,.xls,.xlsx,.ppt,.pptx"
          />
          {uploading && (
            <button
              type="button"
              onClick={() => xhrRef.current?.abort()}
              className="admin-btn admin-btn-danger admin-btn-sm"
            >
              Cancel Upload ({uploadProgress}%)
            </button>
          )}
          <button
            onClick={() => fileInputRef.current?.click()}
            disabled={uploading}
            className="admin-btn admin-btn-primary"
          >
            {uploading ? `Uploading ${uploadProgress}%...` : '+ Upload Files'}
          </button>
        </div>
      </div>

      {/* Dashboard Stats Cards (Module 11.1) */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '0.75rem', marginBottom: '1.25rem' }}>
        {[
          { label: 'Total Media', val: stats.totalFiles, color: '#01358b' },
          { label: 'Images', val: stats.imagesCount, color: '#0284C7' },
          { label: 'Videos', val: stats.videosCount, color: '#7C3AED' },
          { label: 'PDFs', val: stats.pdfsCount, color: '#D32628' },
          { label: 'Documents', val: stats.docsCount, color: '#EA580C' },
          { label: 'Storage Used', val: formatBytes(stats.totalBytes), color: '#15803D' },
        ].map((card) => (
          <div key={card.label} className="admin-card" style={{ padding: '0.85rem 1rem' }}>
            <div style={{ fontSize: '0.72rem', fontWeight: 700, color: '#64748B', textTransform: 'uppercase' }}>
              {card.label}
            </div>
            <div style={{ fontSize: '1.35rem', fontWeight: 800, color: card.color, marginTop: '0.2rem' }}>
              {card.val}
            </div>
          </div>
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
            border: `1px solid ${feedback.type === 'success' ? '#BBF7D0' : '#FECACA'}`,
          }}
        >
          {feedback.text}
        </div>
      )}

      {/* Drag & Drop Multi-File Zone */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setIsDragging(false);
          if (e.dataTransfer.files?.length) performUpload(e.dataTransfer.files);
        }}
        onClick={() => !uploading && fileInputRef.current?.click()}
        style={{
          border: `2px dashed ${isDragging ? '#01358b' : '#CBD5E1'}`,
          backgroundColor: isDragging ? '#EFF6FF' : '#F8FAFC',
          borderRadius: 10,
          padding: '1rem 1.25rem',
          marginBottom: '1.25rem',
          cursor: 'pointer',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '1rem',
          transition: 'all 0.15s ease',
        }}
      >
        <div>
          <div style={{ fontWeight: 700, color: '#1E293B', fontSize: '0.9rem' }}>
            {isDragging ? 'Drop files here to upload immediately' : 'Drag & drop multiple images, videos, or PDF datasheets here'}
          </div>
          <div style={{ fontSize: '0.76rem', color: '#64748B' }}>
            Max 25 MB per file • SHA-256 duplicate protection active • Target folder:{' '}
            <strong>{folderFilter === 'all' ? 'general' : folderFilter}</strong>
          </div>
        </div>
        {uploading && (
          <div style={{ width: '180px' }}>
            <div style={{ height: 8, borderRadius: 4, backgroundColor: '#E2E8F0', overflow: 'hidden' }}>
              <div style={{ width: `${uploadProgress}%`, height: '100%', backgroundColor: '#01358b', transition: 'width 0.1s' }} />
            </div>
          </div>
        )}
      </div>

      {/* Filters & Bulk Actions Bar */}
      <div className="admin-card" style={{ padding: '0.85rem 1rem', marginBottom: '1.25rem', display: 'flex', flexWrap: 'wrap', gap: '0.75rem', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.6rem', alignItems: 'center', flex: 1 }}>
          <input
            type="text"
            placeholder="Search filename, title, ALT text..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="admin-input"
            style={{ maxWidth: '240px' }}
          />
          <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} className="admin-select" style={{ width: 'auto' }}>
            <option value="all">All File Types</option>
            <option value="image">Images</option>
            <option value="pdf">PDFs</option>
            <option value="document">Documents</option>
            <option value="video">Videos</option>
          </select>
          <select value={folderFilter} onChange={(e) => setFolderFilter(e.target.value)} className="admin-select" style={{ width: 'auto' }}>
            <option value="all">All Folders</option>
            {folders.map((f) => (
              <option key={f.slug} value={f.slug}>
                {f.name} ({f.count})
              </option>
            ))}
          </select>
          <select value={sortBy} onChange={(e) => setSortBy(e.target.value)} className="admin-select" style={{ width: 'auto' }}>
            <option value="date_desc">Newest First</option>
            <option value="date_asc">Oldest First</option>
            <option value="size_desc">Largest Size</option>
            <option value="size_asc">Smallest Size</option>
            <option value="name_asc">Name (A-Z)</option>
          </select>
        </div>

        {/* Create Folder inline */}
        <form onSubmit={handleCreateFolder} style={{ display: 'flex', gap: '0.4rem', alignItems: 'center' }}>
          <input
            type="text"
            placeholder="New folder name..."
            value={newFolderName}
            onChange={(e) => setNewFolderName(e.target.value)}
            className="admin-input"
            style={{ width: '150px', fontSize: '0.8rem' }}
          />
          <button type="submit" disabled={creatingFolder} className="admin-btn admin-btn-secondary admin-btn-sm">
            + Folder
          </button>
        </form>
      </div>

      {/* Bulk Toolbar when items selected */}
      {selectedIds.length > 0 && (
        <div
          style={{
            backgroundColor: '#EFF6FF',
            border: '1px solid #BFDBFE',
            borderRadius: 8,
            padding: '0.65rem 1rem',
            marginBottom: '1rem',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '0.75rem',
          }}
        >
          <span style={{ fontSize: '0.85rem', fontWeight: 700, color: '#1E40AF' }}>
            {selectedIds.length} media item(s) selected
          </span>
          <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
            <select
              value={moveTargetFolder}
              onChange={(e) => setMoveTargetFolder(e.target.value)}
              className="admin-select"
              style={{ width: 'auto', fontSize: '0.8rem' }}
            >
              {folders.map((f) => (
                <option key={f.slug} value={f.slug}>
                  Folder: {f.name}
                </option>
              ))}
            </select>
            <button type="button" onClick={handleBulkMove} className="admin-btn admin-btn-secondary admin-btn-sm">
              Move Here
            </button>
            <button type="button" onClick={() => handleBulkDelete(false)} className="admin-btn admin-btn-danger admin-btn-sm">
              Bulk Delete
            </button>
            <button type="button" onClick={() => setSelectedIds([])} className="admin-btn admin-btn-secondary admin-btn-sm">
              Clear
            </button>
          </div>
        </div>
      )}

      {/* Main Content Layout */}
      <div style={{ display: 'grid', gridTemplateColumns: selectedItem ? '1fr 380px' : '1fr', gap: '1.25rem', alignItems: 'start' }}>
        <div className="admin-card" style={{ padding: '1.15rem' }}>
          {mediaList.length > 0 && (
            <div style={{ marginBottom: '0.75rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <label style={{ fontSize: '0.78rem', fontWeight: 600, color: '#475569', display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={selectedIds.length === mediaList.length && mediaList.length > 0}
                  onChange={(e) =>
                    setSelectedIds(e.target.checked ? mediaList.map((m) => m.id) : [])
                  }
                />
                Select all {mediaList.length} shown files
              </label>
              <span style={{ fontSize: '0.75rem', color: '#64748B' }}>
                Click card to edit Image SEO metadata
              </span>
            </div>
          )}

          {loading ? (
            <p style={{ textAlign: 'center', color: '#6B7280', padding: '2rem' }}>Loading media files...</p>
          ) : mediaList.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '3rem 1rem', color: '#9CA3AF' }}>
              <p style={{ margin: 0, fontWeight: 700 }}>No media files matched your filter</p>
            </div>
          ) : (
            <div className="admin-media-grid">
              {mediaList.map((m) => {
                const isSelected = selectedItem?.id === m.id;
                const isChecked = selectedIds.includes(m.id);
                const isImage = m.mimeType.startsWith('image/');
                return (
                  <div
                    key={m.id}
                    onClick={() => setSelectedItem(m)}
                    className="admin-media-card"
                    style={{
                      position: 'relative',
                      borderColor: isSelected ? '#01358b' : undefined,
                      boxShadow: isSelected ? '0 0 0 2px #01358b' : undefined,
                    }}
                  >
                    <input
                      type="checkbox"
                      checked={isChecked}
                      onClick={(e) => e.stopPropagation()}
                      onChange={() => toggleSelect(m.id)}
                      style={{ position: 'absolute', top: 8, left: 8, zIndex: 5, cursor: 'pointer' }}
                    />
                    {m.optimizedWebpUrl && (
                      <span
                        style={{
                          position: 'absolute',
                          top: 6,
                          right: 6,
                          fontSize: '0.62rem',
                          fontWeight: 800,
                          backgroundColor: '#15803D',
                          color: '#fff',
                          padding: '2px 5px',
                          borderRadius: 4,
                        }}
                      >
                        WebP
                      </span>
                    )}
                    <div className="admin-media-thumb">
                      {isImage ? (
                        <img src={m.url} alt={m.altText || m.originalName} />
                      ) : (
                        <div style={{ color: '#01358b', fontWeight: 700, fontSize: '0.78rem', textAlign: 'center', padding: '0.5rem' }}>
                          {m.extension.toUpperCase()}
                        </div>
                      )}
                    </div>
                    <div style={{ padding: '0.55rem', fontSize: '0.75rem' }}>
                      <div style={{ fontWeight: 600, color: '#111827', lineHeight: 1.3, wordBreak: 'break-word', marginBottom: 3 }}>
                        {m.title || m.originalName}
                      </div>
                      <div style={{ color: '#6B7280', fontSize: '0.7rem', display: 'flex', justifyContent: 'space-between' }}>
                        <span>{formatBytes(m.size)}</span>
                        <span>{m.folder}</span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Selected Media Details + SEO Inspector */}
        {selectedItem && (
          <div className="admin-card" style={{ padding: '1.25rem', position: 'sticky', top: '76px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.85rem', paddingBottom: '0.5rem', borderBottom: '1px solid #E5E7EB' }}>
              <h3 style={{ margin: 0, fontSize: '0.95rem', fontWeight: 800, color: '#0F172A' }}>
                Media Details & SEO
              </h3>
              <button
                onClick={() => setSelectedItem(null)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#9CA3AF', fontSize: '1rem' }}
              >
                ✕
              </button>
            </div>

            <div style={{ width: '100%', height: '150px', backgroundColor: '#F1F5F9', borderRadius: 8, overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '0.85rem' }}>
              {selectedItem.mimeType.startsWith('image/') ? (
                <img src={selectedItem.url} alt={selectedItem.altText || ''} style={{ maxWidth: '100%', maxHeight: '100%', objectFit: 'contain' }} />
              ) : (
                <div style={{ color: '#475569', fontWeight: 700 }}>{selectedItem.extension.toUpperCase()} Document</div>
              )}
            </div>

            <div style={{ fontSize: '0.75rem', color: '#475569', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.35rem', marginBottom: '0.85rem', backgroundColor: '#F8FAFC', padding: '0.55rem', borderRadius: 6 }}>
              <div>Type: <strong>{selectedItem.extension.toUpperCase()}</strong></div>
              <div>Size: <strong>{formatBytes(selectedItem.size)}</strong></div>
              <div>Folder: <strong>{selectedItem.folder}</strong></div>
              <div>Added: <strong>{new Date(selectedItem.createdAt).toLocaleDateString()}</strong></div>
            </div>

            <div style={{ marginBottom: '0.75rem' }}>
              <label className="admin-label">Public File URL</label>
              <div style={{ display: 'flex', gap: '0.4rem' }}>
                <input type="text" readOnly value={selectedItem.url} className="admin-input" style={{ fontSize: '0.75rem' }} />
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard.writeText(selectedItem.url);
                    setCopySuccess(true);
                    setTimeout(() => setCopySuccess(false), 1800);
                  }}
                  className="admin-btn admin-btn-secondary admin-btn-sm"
                >
                  {copySuccess ? 'Copied!' : 'Copy'}
                </button>
              </div>
              {selectedItem.optimizedWebpUrl && (
                <div style={{ fontSize: '0.72rem', color: '#15803D', marginTop: 4 }}>
                  WebP Version: <code>{selectedItem.optimizedWebpUrl}</code>
                </div>
              )}
            </div>

            {/* Editable Metadata & Rename */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem', marginBottom: '0.9rem' }}>
              <div>
                <label className="admin-label">Filename (Rename)</label>
                <input type="text" value={editFilename} onChange={(e) => setEditFilename(e.target.value)} className="admin-input" style={{ fontSize: '0.8rem' }} />
              </div>
              <div>
                <label className="admin-label">ALT Text (Image SEO)</label>
                <input type="text" value={editAltText} onChange={(e) => setEditAltText(e.target.value)} placeholder="Descriptive ALT text..." className="admin-input" style={{ fontSize: '0.8rem' }} />
              </div>
              <div>
                <label className="admin-label">Image Title</label>
                <input type="text" value={editTitle} onChange={(e) => setEditTitle(e.target.value)} className="admin-input" style={{ fontSize: '0.8rem' }} />
              </div>
              <div>
                <label className="admin-label">Caption</label>
                <input type="text" value={editCaption} onChange={(e) => setEditCaption(e.target.value)} className="admin-input" style={{ fontSize: '0.8rem' }} />
              </div>
              <div>
                <label className="admin-label">Description</label>
                <textarea rows={2} value={editDescription} onChange={(e) => setEditDescription(e.target.value)} className="admin-input" style={{ fontSize: '0.8rem' }} />
              </div>
              <div>
                <label className="admin-label">Folder</label>
                <select value={editFolder} onChange={(e) => setEditFolder(e.target.value)} className="admin-select" style={{ fontSize: '0.8rem' }}>
                  {folders.map((f) => (
                    <option key={f.slug} value={f.slug}>
                      {f.name}
                    </option>
                  ))}
                </select>
              </div>
              <button
                type="button"
                disabled={savingDetails}
                onClick={handleSaveDetails}
                className="admin-btn admin-btn-primary admin-btn-sm"
              >
                {savingDetails ? 'Saving...' : 'Save SEO & Metadata'}
              </button>
            </div>

            {/* Optimization, Replace & Usage Check */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem', paddingTop: '0.65rem', borderTop: '1px solid #E5E7EB' }}>
              <input type="file" ref={replaceInputRef} onChange={handleReplaceFile} style={{ display: 'none' }} />
              <div style={{ display: 'flex', gap: '0.4rem' }}>
                <button
                  type="button"
                  onClick={() => replaceInputRef.current?.click()}
                  className="admin-btn admin-btn-secondary admin-btn-sm"
                  style={{ flex: 1 }}
                >
                  Replace Asset
                </button>
                {selectedItem.mimeType.startsWith('image/') && selectedItem.extension !== 'svg' && (
                  <button
                    type="button"
                    disabled={convertingWebp}
                    onClick={handleGenerateWebP}
                    className="admin-btn admin-btn-secondary admin-btn-sm"
                    style={{ flex: 1 }}
                  >
                    {convertingWebp ? 'Encoding WebP...' : 'Generate WebP'}
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={() => handleCheckUsage(selectedItem.id)}
                className="admin-btn admin-btn-secondary admin-btn-sm"
              >
                Check Live Content References
              </button>

              {usageReferences !== null && (
                <div style={{ fontSize: '0.74rem', backgroundColor: '#F8FAFC', padding: '0.5rem', borderRadius: 6, border: '1px solid #E2E8F0' }}>
                  {usageReferences.length === 0 ? (
                    <span style={{ color: '#64748B' }}>Not referenced in saved DB pages/posts/products.</span>
                  ) : (
                    <div>
                      <strong style={{ color: '#B45309' }}>Used in {usageReferences.length} place(s):</strong>
                      <ul style={{ margin: '0.25rem 0 0 1rem', padding: 0 }}>
                        {usageReferences.map((r, i) => (
                          <li key={i}>{r}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}

              <div style={{ display: 'flex', gap: '0.4rem', marginTop: '0.25rem' }}>
                <a href={selectedItem.url} download={selectedItem.originalName} className="admin-btn admin-btn-secondary admin-btn-sm" style={{ flex: 1, textAlign: 'center' }}>
                  Download
                </a>
                <button
                  type="button"
                  onClick={() => handleDelete(selectedItem.id, selectedItem.originalName)}
                  className="admin-btn admin-btn-danger admin-btn-sm"
                >
                  Delete
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
