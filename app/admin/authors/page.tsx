'use client';

import React, { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { adminFetch } from '@/lib/adminApi';

interface AuthorRow {
  id: string;
  fullName: string;
  displayName: string;
  slug: string;
  photoUrl?: string | null;
  designation?: string | null;
  shortBio?: string | null;
  detailedBio?: string | null;
  email?: string | null;
  website?: string | null;
  linkedin?: string | null;
  facebook?: string | null;
  instagram?: string | null;
  twitter?: string | null;
  otherSocialsJson?: string | null;
  seoTitle?: string | null;
  metaDescription?: string | null;
  canonicalUrl?: string | null;
  userId?: string | null;
  isActive: boolean;
  updatedAt: string;
  _count?: { posts: number };
}

export default function AdminAuthorsPage() {
  const [authors, setAuthors] = useState<AuthorRow[]>([]);
  const [stats, setStats] = useState({ total: 0, active: 0, inactive: 0, totalArticles: 0 });
  const [users, setUsers] = useState<{ id: string; name: string; email: string; role: string }[]>([]);
  const [mediaList, setMediaList] = useState<{ id: string; url: string; fileName: string }[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');

  // Editor modal
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showMediaPicker, setShowMediaPicker] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Form fields
  const [fullName, setFullName] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [slug, setSlug] = useState('');
  const [photoUrl, setPhotoUrl] = useState('');
  const [designation, setDesignation] = useState('');
  const [shortBio, setShortBio] = useState('');
  const [detailedBio, setDetailedBio] = useState('');
  const [email, setEmail] = useState('');
  const [website, setWebsite] = useState('');
  const [linkedinUrl, setLinkedinUrl] = useState('');
  const [facebookUrl, setFacebookUrl] = useState('');
  const [instagramUrl, setInstagramUrl] = useState('');
  const [twitterUrl, setTwitterUrl] = useState('');
  const [otherSocialsJson, setOtherSocialsJson] = useState('');
  const [seoTitle, setSeoTitle] = useState('');
  const [metaDescription, setMetaDescription] = useState('');
  const [canonicalUrl, setCanonicalUrl] = useState('');
  const [userId, setUserId] = useState('');
  const [isActive, setIsActive] = useState(true);

  // Mandatory Reassign-before-delete Modal
  const [deleteTarget, setDeleteTarget] = useState<AuthorRow | null>(null);
  const [reassignToId, setReassignToId] = useState('');

  const loadAuthors = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (search.trim()) qs.set('search', search.trim());
      if (statusFilter !== 'all') qs.set('status', statusFilter);
      const res = await adminFetch(`/api/authors/?${qs.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setAuthors(data.authors || []);
        if (data.stats) setStats(data.stats);
      }
    } catch (e) {
      console.error('Error loading authors', e);
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter]);

  useEffect(() => {
    loadAuthors();
  }, [loadAuthors]);

  useEffect(() => {
    adminFetch('/api/users/')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.users) setUsers(d.users);
      })
      .catch(() => {});

    adminFetch('/api/media/')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.media) {
          setMediaList(d.media.filter((m: any) => String(m.mimeType || '').startsWith('image/')));
        }
      })
      .catch(() => {});
  }, []);

  const openCreate = () => {
    setEditingId(null);
    setFullName('');
    setDisplayName('');
    setSlug('');
    setPhotoUrl('');
    setDesignation('');
    setShortBio('');
    setDetailedBio('');
    setEmail('');
    setWebsite('');
    setLinkedinUrl('');
    setFacebookUrl('');
    setInstagramUrl('');
    setTwitterUrl('');
    setOtherSocialsJson('');
    setSeoTitle('');
    setMetaDescription('');
    setCanonicalUrl('');
    setUserId('');
    setIsActive(true);
    setErrorMsg('');
    setIsModalOpen(true);
  };

  const openEdit = (a: AuthorRow) => {
    setEditingId(a.id);
    setFullName(a.fullName);
    setDisplayName(a.displayName);
    setSlug(a.slug);
    setPhotoUrl(a.photoUrl || '');
    setDesignation(a.designation || '');
    setShortBio(a.shortBio || '');
    setDetailedBio(a.detailedBio || '');
    setEmail(a.email || '');
    setWebsite(a.website || '');
    setLinkedinUrl(a.linkedin || '');
    setFacebookUrl(a.facebook || '');
    setInstagramUrl(a.instagram || '');
    setTwitterUrl(a.twitter || '');
    setOtherSocialsJson(a.otherSocialsJson || '');
    setSeoTitle(a.seoTitle || '');
    setMetaDescription(a.metaDescription || '');
    setCanonicalUrl(a.canonicalUrl || '');
    setUserId(a.userId || '');
    setIsActive(a.isActive);
    setErrorMsg('');
    setIsModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setErrorMsg('');
    try {
      const payload = {
        id: editingId,
        fullName,
        displayName: displayName || fullName,
        slug,
        photoUrl: photoUrl || null,
        designation: designation || null,
        shortBio: shortBio || null,
        detailedBio: detailedBio || null,
        email: email || null,
        website: website || null,
        linkedin: linkedinUrl || null,
        facebook: facebookUrl || null,
        instagram: instagramUrl || null,
        twitter: twitterUrl || null,
        otherSocialsJson: otherSocialsJson || null,
        seoTitle: seoTitle || null,
        metaDescription: metaDescription || null,
        canonicalUrl: canonicalUrl || null,
        userId: userId || null,
        isActive,
      };
      const res = await adminFetch('/api/authors/', {
        method: editingId ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'Failed to save author');
        return;
      }
      setIsModalOpen(false);
      await loadAuthors();
    } catch {
      setErrorMsg('Network error saving author');
    } finally {
      setSaving(false);
    }
  };

  const handleAction = async (a: AuthorRow, action: 'activate' | 'deactivate' | 'duplicate') => {
    try {
      const res = await adminFetch('/api/authors/', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: a.id, action }),
      });
      if (res.ok) {
        await loadAuthors();
      } else {
        const d = await res.json();
        alert(d.error || 'Action failed');
      }
    } catch {
      alert('Network error');
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      const qs = new URLSearchParams({ id: deleteTarget.id });
      if (reassignToId) qs.set('reassignToId', reassignToId);
      const res = await adminFetch(`/api/authors/?${qs.toString()}`, { method: 'DELETE' });
      const data = await res.json();
      if (!res.ok) {
        alert(data.error || 'Cannot delete author');
        return;
      }
      setDeleteTarget(null);
      setReassignToId('');
      await loadAuthors();
    } catch {
      alert('Network error deleting author');
    }
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const fd = new FormData();
    fd.append('file', file);
    const res = await adminFetch('/api/media/', { method: 'POST', body: fd });
    if (res.ok) {
      const data = await res.json();
      const uploaded = data.uploaded?.[0] || data.media;
      if (uploaded?.url) {
        setPhotoUrl(uploaded.url);
        setMediaList((prev) => [uploaded, ...prev]);
      }
    } else {
      alert('Image upload failed');
    }
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h2 style={{ fontSize: '1.45rem', fontWeight: 800, color: '#111827', margin: '0 0 0.25rem 0' }}>
            Author Profiles &amp; Editorial Directory
          </h2>
          <p style={{ fontSize: '0.88rem', color: '#6B7280', margin: 0 }}>
            Manage public engineering authors, biographies, social links, Person schema metadata, and optional backend user account mapping.
          </p>
        </div>
        <button onClick={openCreate} className="admin-btn admin-btn-primary">
          + Add New Author
        </button>
      </div>

      {/* Dashboard Metric Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '0.9rem', marginBottom: '1.25rem' }}>
        <div className="admin-card" style={{ padding: '1rem' }}>
          <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#64748B', textTransform: 'uppercase' }}>Total Authors</div>
          <div style={{ fontSize: '1.65rem', fontWeight: 800, color: '#01358b', marginTop: '0.2rem' }}>{stats.total}</div>
        </div>
        <div className="admin-card" style={{ padding: '1rem' }}>
          <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#64748B', textTransform: 'uppercase' }}>Active Authors</div>
          <div style={{ fontSize: '1.65rem', fontWeight: 800, color: '#15803D', marginTop: '0.2rem' }}>{stats.active}</div>
        </div>
        <div className="admin-card" style={{ padding: '1rem' }}>
          <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#64748B', textTransform: 'uppercase' }}>Inactive Authors</div>
          <div style={{ fontSize: '1.65rem', fontWeight: 800, color: '#D97706', marginTop: '0.2rem' }}>{stats.inactive}</div>
        </div>
        <div className="admin-card" style={{ padding: '1rem' }}>
          <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#64748B', textTransform: 'uppercase' }}>Assigned Articles</div>
          <div style={{ fontSize: '1.65rem', fontWeight: 800, color: '#0F172A', marginTop: '0.2rem' }}>{stats.totalArticles}</div>
        </div>
      </div>

      {/* Filters */}
      <div className="admin-card" style={{ marginBottom: '1.25rem', padding: '1rem 1.25rem' }}>
        <div style={{ display: 'flex', gap: '0.85rem', flexWrap: 'wrap', alignItems: 'center' }}>
          <input
            type="text"
            className="admin-input"
            placeholder="Search author name, designation, email..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ flex: 1, minWidth: 240 }}
          />
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as any)} className="admin-select" style={{ width: 170 }}>
            <option value="all">All Statuses</option>
            <option value="active">Active Only</option>
            <option value="inactive">Inactive Only</option>
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="admin-table-container">
        <table className="admin-table">
          <thead>
            <tr>
              <th>Author</th>
              <th>Designation</th>
              <th>Email</th>
              <th>Articles</th>
              <th>Status</th>
              <th>Updated</th>
              <th style={{ textAlign: 'right' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={7} style={{ textAlign: 'center', padding: '2.5rem', color: '#64748B' }}>Loading authors...</td>
              </tr>
            ) : authors.length === 0 ? (
              <tr>
                <td colSpan={7} style={{ textAlign: 'center', padding: '2.5rem', color: '#94A3B8' }}>
                  No authors yet. Click &quot;Add New Author&quot; to create your first editorial profile.
                </td>
              </tr>
            ) : (
              authors.map((a) => (
                <tr key={a.id}>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                      {a.photoUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={a.photoUrl} alt={a.displayName} style={{ width: 42, height: 42, borderRadius: '50%', objectFit: 'cover', border: '1px solid #E2E8F0' }} />
                      ) : (
                        <div style={{ width: 42, height: 42, borderRadius: '50%', background: '#01358b', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: '0.85rem' }}>
                          {a.displayName.slice(0, 2).toUpperCase()}
                        </div>
                      )}
                      <div>
                        <div style={{ fontWeight: 700, color: '#0F172A' }}>{a.displayName}</div>
                        <div style={{ fontSize: '0.75rem', color: '#64748B' }}>/author/{a.slug}/</div>
                      </div>
                    </div>
                  </td>
                  <td style={{ fontSize: '0.84rem', color: '#334155' }}>{a.designation || '—'}</td>
                  <td style={{ fontSize: '0.82rem', color: '#475569' }}>{a.email || '—'}</td>
                  <td>
                    <span className="admin-badge admin-badge-primary">{a._count?.posts || 0}</span>
                  </td>
                  <td>
                    <span
                      style={{
                        padding: '0.2rem 0.6rem',
                        borderRadius: 9999,
                        fontSize: '0.74rem',
                        fontWeight: 700,
                        backgroundColor: a.isActive ? '#DCFCE7' : '#FEF3C7',
                        color: a.isActive ? '#15803D' : '#B45309',
                      }}
                    >
                      {a.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td style={{ fontSize: '0.78rem', color: '#64748B' }}>{new Date(a.updatedAt).toLocaleDateString()}</td>
                  <td style={{ textAlign: 'right' }}>
                    <div style={{ display: 'inline-flex', gap: '0.35rem', flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                      <button onClick={() => openEdit(a)} className="admin-btn admin-btn-secondary admin-btn-sm">Edit</button>
                      {a.isActive && (
                        <Link href={`/author/${a.slug}/`} target="_blank" className="admin-btn admin-btn-secondary admin-btn-sm">
                          View ↗
                        </Link>
                      )}
                      <button onClick={() => handleAction(a, a.isActive ? 'deactivate' : 'activate')} className="admin-btn admin-btn-secondary admin-btn-sm">
                        {a.isActive ? 'Deactivate' : 'Activate'}
                      </button>
                      <button onClick={() => handleAction(a, 'duplicate')} className="admin-btn admin-btn-secondary admin-btn-sm">
                        Duplicate
                      </button>
                      <button
                        onClick={() => {
                          setDeleteTarget(a);
                          const fallback = authors.find((other) => other.id !== a.id);
                          setReassignToId(fallback?.id || '');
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

      {/* Create / Edit Modal */}
      {isModalOpen && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(15, 23, 42, 0.55)', zIndex: 1000, overflowY: 'auto', padding: '2rem 1rem' }}>
          <div style={{ maxWidth: 820, margin: '0 auto', backgroundColor: '#fff', borderRadius: 12, padding: '1.5rem', boxShadow: '0 24px 60px rgba(0,0,0,0.25)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #E2E8F0', paddingBottom: '0.75rem', marginBottom: '1.25rem' }}>
              <h3 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 800 }}>
                {editingId ? 'Edit Author Profile' : 'Add New Author Profile'}
              </h3>
              <button onClick={() => setIsModalOpen(false)} className="admin-btn admin-btn-secondary admin-btn-sm">Close</button>
            </div>

            {errorMsg && <div style={{ padding: '0.75rem', backgroundColor: '#FEE2E2', color: '#B91C1C', borderRadius: 8, marginBottom: '1rem', fontSize: '0.86rem' }}>{errorMsg}</div>}

            <form onSubmit={handleSave}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
                <div>
                  <label className="admin-label">Full Name *</label>
                  <input required type="text" className="admin-input" value={fullName} onChange={(e) => {
                    setFullName(e.target.value);
                    if (!editingId && !displayName) setDisplayName(e.target.value);
                  }} />
                </div>
                <div>
                  <label className="admin-label">Display Name *</label>
                  <input required type="text" className="admin-input" value={displayName} onChange={(e) => setDisplayName(e.target.value)} />
                </div>
                <div>
                  <label className="admin-label">Author URL Slug</label>
                  <input type="text" className="admin-input" value={slug} onChange={(e) => setSlug(e.target.value)} placeholder="auto-generated if blank" />
                </div>
                <div>
                  <label className="admin-label">Designation / Title</label>
                  <input type="text" className="admin-input" value={designation} onChange={(e) => setDesignation(e.target.value)} placeholder="Principal Access Automation Architect" />
                </div>
                <div>
                  <label className="admin-label">Email Address</label>
                  <input type="email" className="admin-input" value={email} onChange={(e) => setEmail(e.target.value)} />
                </div>
                <div>
                  <label className="admin-label">Personal Website</label>
                  <input type="url" className="admin-input" value={website} onChange={(e) => setWebsite(e.target.value)} placeholder="https://..." />
                </div>
              </div>

              {/* Photo URL & Media Upload */}
              <div style={{ marginBottom: '1rem', padding: '0.85rem', background: '#F8FAFC', borderRadius: 8, border: '1px solid #E2E8F0' }}>
                <label className="admin-label">Profile Photograph</label>
                <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center', flexWrap: 'wrap' }}>
                  {photoUrl && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={photoUrl} alt="Preview" style={{ width: 48, height: 48, borderRadius: '50%', objectFit: 'cover' }} />
                  )}
                  <input type="text" className="admin-input" value={photoUrl} onChange={(e) => setPhotoUrl(e.target.value)} placeholder="/uploads/... or URL" style={{ flex: 1 }} />
                  <label className="admin-btn admin-btn-secondary admin-btn-sm" style={{ cursor: 'pointer' }}>
                    Upload Image
                    <input type="file" accept="image/*" style={{ display: 'none' }} onChange={handlePhotoUpload} />
                  </label>
                  <button type="button" onClick={() => setShowMediaPicker(!showMediaPicker)} className="admin-btn admin-btn-secondary admin-btn-sm">
                    {showMediaPicker ? 'Hide Library' : 'Pick from Media'}
                  </button>
                </div>
                {showMediaPicker && mediaList.length > 0 && (
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(72px, 1fr))', gap: '0.5rem', marginTop: '0.75rem', maxHeight: 150, overflowY: 'auto' }}>
                    {mediaList.slice(0, 24).map((m) => (
                      <button
                        type="button"
                        key={m.id}
                        onClick={() => {
                          setPhotoUrl(m.url);
                          setShowMediaPicker(false);
                        }}
                        style={{ padding: 2, border: photoUrl === m.url ? '2px solid #01358b' : '1px solid #CBD5E1', borderRadius: 6, cursor: 'pointer', background: '#fff' }}
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={m.url} alt={m.fileName} style={{ width: '100%', height: 56, objectFit: 'cover', borderRadius: 4 }} />
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div style={{ marginBottom: '1rem' }}>
                <label className="admin-label">Short Biography</label>
                <textarea rows={2} className="admin-textarea" value={shortBio} onChange={(e) => setShortBio(e.target.value)} placeholder="Displayed in article author cards..." />
              </div>
              <div style={{ marginBottom: '1rem' }}>
                <label className="admin-label">Detailed Biography</label>
                <textarea rows={4} className="admin-textarea" value={detailedBio} onChange={(e) => setDetailedBio(e.target.value)} placeholder="Full engineering background shown on public /author/[slug]/ profile..." />
              </div>

              {/* Social Profiles */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.85rem', marginBottom: '1rem' }}>
                <div>
                  <label className="admin-label">LinkedIn URL</label>
                  <input type="url" className="admin-input" value={linkedinUrl} onChange={(e) => setLinkedinUrl(e.target.value)} />
                </div>
                <div>
                  <label className="admin-label">X / Twitter URL</label>
                  <input type="url" className="admin-input" value={twitterUrl} onChange={(e) => setTwitterUrl(e.target.value)} />
                </div>
                <div>
                  <label className="admin-label">Facebook URL</label>
                  <input type="url" className="admin-input" value={facebookUrl} onChange={(e) => setFacebookUrl(e.target.value)} />
                </div>
                <div>
                  <label className="admin-label">Instagram URL</label>
                  <input type="url" className="admin-input" value={instagramUrl} onChange={(e) => setInstagramUrl(e.target.value)} />
                </div>
              </div>

              {/* SEO & Linked Backend User */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.85rem', marginBottom: '1rem', padding: '0.85rem', background: '#F8FAFC', borderRadius: 8 }}>
                <div>
                  <label className="admin-label">Associated Backend Account (Optional)</label>
                  <select className="admin-select" value={userId} onChange={(e) => setUserId(e.target.value)}>
                    <option value="">Not linked to login account</option>
                    {users.map((u) => (
                      <option key={u.id} value={u.id}>{u.name} ({u.email} — {u.role})</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="admin-label">Profile Status</label>
                  <select className="admin-select" value={isActive ? 'active' : 'inactive'} onChange={(e) => setIsActive(e.target.value === 'active')}>
                    <option value="active">Active (Publicly visible)</option>
                    <option value="inactive">Inactive (Hidden)</option>
                  </select>
                </div>
                <div>
                  <label className="admin-label">SEO Title</label>
                  <input type="text" className="admin-input" value={seoTitle} onChange={(e) => setSeoTitle(e.target.value)} />
                </div>
                <div>
                  <label className="admin-label">Canonical URL</label>
                  <input type="text" className="admin-input" value={canonicalUrl} onChange={(e) => setCanonicalUrl(e.target.value)} placeholder="https://www.neptuneautomatic.com/author/..." />
                </div>
                <div style={{ gridColumn: '1 / -1' }}>
                  <label className="admin-label">Meta Description</label>
                  <textarea rows={2} className="admin-textarea" value={metaDescription} onChange={(e) => setMetaDescription(e.target.value)} />
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem' }}>
                <button type="button" onClick={() => setIsModalOpen(false)} className="admin-btn admin-btn-secondary">Cancel</button>
                <button type="submit" disabled={saving} className="admin-btn admin-btn-primary">
                  {saving ? 'Saving...' : editingId ? 'Update Author' : 'Create Author'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Mandatory Reassignment Delete Modal */}
      {deleteTarget && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(15, 23, 42, 0.55)', zIndex: 1100, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
          <div style={{ maxWidth: 480, width: '100%', backgroundColor: '#fff', borderRadius: 12, padding: '1.5rem' }}>
            <h3 style={{ margin: '0 0 0.5rem 0', fontSize: '1.1rem', fontWeight: 800, color: '#991B1B' }}>
              Delete Author: {deleteTarget.displayName}
            </h3>
            <p style={{ fontSize: '0.88rem', color: '#475569', lineHeight: 1.5 }}>
              {(deleteTarget._count?.posts || 0) > 0
                ? `This author has ${deleteTarget._count?.posts} assigned article(s). Deleting an author never deletes their articles — please choose another author to reassign them to first.`
                : 'Are you sure you want to permanently remove this author profile?'}
            </p>
            {(deleteTarget._count?.posts || 0) > 0 && (
              <div style={{ marginBottom: '1rem' }}>
                <label className="admin-label">Reassign Articles To *</label>
                <select className="admin-select" value={reassignToId} onChange={(e) => setReassignToId(e.target.value)}>
                  <option value="">Select another author...</option>
                  {authors
                    .filter((other) => other.id !== deleteTarget.id)
                    .map((other) => (
                      <option key={other.id} value={other.id}>
                        {other.displayName} ({other.designation || 'Author'})
                      </option>
                    ))}
                </select>
              </div>
            )}
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.6rem' }}>
              <button onClick={() => setDeleteTarget(null)} className="admin-btn admin-btn-secondary">Cancel</button>
              <button
                disabled={(deleteTarget._count?.posts || 0) > 0 && !reassignToId}
                onClick={handleConfirmDelete}
                className="admin-btn admin-btn-danger"
              >
                Confirm Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
