'use client';

import React, { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { adminFetch } from '@/lib/adminApi';

interface CommentRow {
  id: string;
  postId: string;
  postSlug: string;
  postTitle: string;
  parentId?: string | null;
  authorName: string;
  authorEmail: string;
  authorWebsite?: string | null;
  content: string;
  ipAddress?: string | null;
  status: string;
  adminNote?: string | null;
  createdAt: string;
  updatedAt: string;
  repliesCount?: number;
}

interface CommentStats {
  total: number;
  pending: number;
  approved: number;
  rejected: number;
  spam: number;
  today: number;
  trash?: number;
}

const STATUS_BADGE: Record<string, { bg: string; fg: string; label: string }> = {
  pending: { bg: '#FEF3C7', fg: '#B45309', label: 'Pending' },
  approved: { bg: '#DCFCE7', fg: '#15803D', label: 'Approved' },
  rejected: { bg: '#FEE2E2', fg: '#B91C1C', label: 'Rejected' },
  spam: { bg: '#F3E8FF', fg: '#7E22CE', label: 'Spam' },
  trash: { bg: '#E2E8F0', fg: '#475569', label: 'Trash' },
};

export default function AdminCommentsPage() {
  const [comments, setComments] = useState<CommentRow[]>([]);
  const [stats, setStats] = useState<CommentStats>({
    total: 0,
    pending: 0,
    approved: 0,
    rejected: 0,
    spam: 0,
    today: 0,
  });
  const [postsList, setPostsList] = useState<{ id: string; title: string; slug: string }[]>([]);
  const [loading, setLoading] = useState(true);

  const [statusFilter, setStatusFilter] = useState('all');
  const [postFilter, setPostFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [sortOrder, setSortOrder] = useState<'desc' | 'asc'>('desc');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);

  // Detail / Reply / Edit modal
  const [activeComment, setActiveComment] = useState<CommentRow | null>(null);
  const [editContent, setEditContent] = useState('');
  const [replyContent, setReplyContent] = useState('');
  const [modalMode, setModalMode] = useState<'view' | 'edit' | 'reply'>('view');
  const [feedback, setFeedback] = useState('');

  const loadComments = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (statusFilter && statusFilter !== 'all') qs.set('status', statusFilter);
      if (postFilter && postFilter !== 'all') qs.set('postId', postFilter);
      if (search.trim()) qs.set('search', search.trim());
      qs.set('sort', sortOrder);

      const res = await adminFetch(`/api/comments/?${qs.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setComments(data.comments || []);
        if (data.stats) setStats(data.stats);
      }
    } catch (e) {
      console.error('Failed loading comments', e);
    } finally {
      setLoading(false);
    }
  }, [statusFilter, postFilter, search, sortOrder]);

  useEffect(() => {
    loadComments();
  }, [loadComments]);

  useEffect(() => {
    adminFetch('/api/posts/')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.posts) {
          setPostsList(d.posts.map((p: any) => ({ id: p.id, title: p.title, slug: p.slug })));
        }
      })
      .catch(() => {});
  }, []);

  const performAction = async (
    action: string,
    ids: string[],
    extra?: { content?: string; replyContent?: string; permanent?: boolean }
  ) => {
    if (ids.length === 0) return;
    setBusy(true);
    setFeedback('');
    try {
      if (action === 'delete_permanent') {
        const res = await adminFetch('/api/comments/', {
          method: 'DELETE',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ids }),
        });
        if (!res.ok) {
          const err = await res.json();
          alert(err.error || 'Delete failed');
        }
      } else {
        const res = await adminFetch('/api/comments/', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            id: ids.length === 1 ? ids[0] : undefined,
            ids: ids.length > 1 ? ids : undefined,
            action,
            content: extra?.content,
            replyContent: extra?.replyContent,
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          alert(data.error || 'Action failed');
        } else {
          setFeedback(`Action "${action}" completed.`);
        }
      }
      setSelectedIds([]);
      await loadComments();
      if (action === 'reply' || action === 'edit') {
        setActiveComment(null);
      }
    } catch (err) {
      console.error(err);
      alert('Network error processing comment action.');
    } finally {
      setBusy(false);
    }
  };

  const openModal = (c: CommentRow, mode: 'view' | 'edit' | 'reply') => {
    setActiveComment(c);
    setModalMode(mode);
    setEditContent(c.content);
    setReplyContent('');
    setFeedback('');
  };

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const toggleAll = () => {
    if (selectedIds.length === comments.length && comments.length > 0) {
      setSelectedIds([]);
    } else {
      setSelectedIds(comments.map((c) => c.id));
    }
  };

  const statCards = [
    { key: 'all', label: 'Total Comments', value: stats.total, color: '#01358b', bg: '#EFF6FF' },
    { key: 'pending', label: 'Pending Approval', value: stats.pending, color: '#B45309', bg: '#FEF3C7' },
    { key: 'approved', label: 'Approved', value: stats.approved, color: '#15803D', bg: '#DCFCE7' },
    { key: 'rejected', label: 'Rejected', value: stats.rejected, color: '#B91C1C', bg: '#FEE2E2' },
    { key: 'spam', label: 'Spam', value: stats.spam, color: '#7E22CE', bg: '#F3E8FF' },
    { key: 'today', label: 'Comments Today', value: stats.today, color: '#0369A1', bg: '#E0F2FE', nonFilter: true },
  ];

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h2 style={{ fontSize: '1.45rem', fontWeight: 800, color: '#111827', margin: '0 0 0.25rem 0' }}>
            Blog Comments Moderation
          </h2>
          <p style={{ fontSize: '0.88rem', color: '#6B7280', margin: 0 }}>
            Review, approve, reply, and moderate visitor discussions across all published articles. Pending comments remain hidden until approved.
          </p>
        </div>
        <button onClick={loadComments} className="admin-btn admin-btn-secondary">
          Refresh Queue
        </button>
      </div>

      {/* Dashboard Metric Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '0.85rem', marginBottom: '1.25rem' }}>
        {statCards.map((card) => {
          const isActive = !card.nonFilter && statusFilter === card.key;
          return (
            <button
              key={card.key}
              type="button"
              onClick={() => {
                if (!card.nonFilter) setStatusFilter(card.key);
              }}
              style={{
                textAlign: 'left',
                padding: '0.95rem 1rem',
                borderRadius: 10,
                backgroundColor: isActive ? card.bg : '#FFFFFF',
                border: isActive ? `2px solid ${card.color}` : '1px solid #E2E8F0',
                cursor: card.nonFilter ? 'default' : 'pointer',
              }}
            >
              <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#64748B', textTransform: 'uppercase' }}>{card.label}</div>
              <div style={{ fontSize: '1.6rem', fontWeight: 800, color: card.color, marginTop: '0.2rem' }}>{card.value}</div>
            </button>
          );
        })}
      </div>

      {/* Filters & Search */}
      <div className="admin-card" style={{ marginBottom: '1.25rem', padding: '1rem 1.25rem' }}>
        <div style={{ display: 'flex', gap: '0.85rem', flexWrap: 'wrap', alignItems: 'center' }}>
          <input
            type="text"
            className="admin-input"
            placeholder="Search comment text, visitor name, email, or article..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ flex: 1, minWidth: 240 }}
          />
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="admin-select" style={{ width: 170 }}>
            <option value="all">All Active Statuses</option>
            <option value="pending">Pending ({stats.pending})</option>
            <option value="approved">Approved ({stats.approved})</option>
            <option value="rejected">Rejected ({stats.rejected})</option>
            <option value="spam">Spam ({stats.spam})</option>
            <option value="trash">Trash</option>
          </select>
          <select value={postFilter} onChange={(e) => setPostFilter(e.target.value)} className="admin-select" style={{ width: 220 }}>
            <option value="all">All Articles</option>
            {postsList.map((p) => (
              <option key={p.id} value={p.id}>
                {p.title}
              </option>
            ))}
          </select>
          <select value={sortOrder} onChange={(e) => setSortOrder(e.target.value as 'desc' | 'asc')} className="admin-select" style={{ width: 150 }}>
            <option value="desc">Newest First</option>
            <option value="asc">Oldest First</option>
          </select>
        </div>
      </div>

      {/* Bulk Action Bar */}
      {selectedIds.length > 0 && (
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            padding: '0.75rem 1.25rem',
            backgroundColor: '#0F172A',
            color: '#F8FAFC',
            borderRadius: 8,
            marginBottom: '1rem',
            flexWrap: 'wrap',
            gap: '0.6rem',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <span style={{ backgroundColor: '#2563EB', padding: '0.2rem 0.65rem', borderRadius: 9999, fontWeight: 700, fontSize: '0.76rem' }}>
              {selectedIds.length} Selected
            </span>
            <button
              type="button"
              onClick={() => setSelectedIds([])}
              style={{ background: 'none', border: '1px solid #334155', color: '#CBD5E1', padding: '0.2rem 0.5rem', borderRadius: 4, fontSize: '0.75rem', cursor: 'pointer' }}
            >
              Clear
            </button>
          </div>
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
            <button disabled={busy} onClick={() => performAction('approve', selectedIds)} className="admin-btn admin-btn-sm" style={{ backgroundColor: '#059669', color: '#fff', border: 'none' }}>
              Approve
            </button>
            <button disabled={busy} onClick={() => performAction('reject', selectedIds)} className="admin-btn admin-btn-sm" style={{ backgroundColor: '#D97706', color: '#fff', border: 'none' }}>
              Reject
            </button>
            <button disabled={busy} onClick={() => performAction('spam', selectedIds)} className="admin-btn admin-btn-sm" style={{ backgroundColor: '#7E22CE', color: '#fff', border: 'none' }}>
              Mark Spam
            </button>
            {statusFilter === 'trash' ? (
              <>
                <button disabled={busy} onClick={() => performAction('restore', selectedIds)} className="admin-btn admin-btn-sm" style={{ backgroundColor: '#2563EB', color: '#fff', border: 'none' }}>
                  Restore
                </button>
                <button
                  disabled={busy}
                  onClick={() => {
                    if (confirm(`Permanently delete ${selectedIds.length} comments? This cannot be undone.`)) {
                      performAction('delete_permanent', selectedIds);
                    }
                  }}
                  className="admin-btn admin-btn-danger admin-btn-sm"
                >
                  Delete Permanently
                </button>
              </>
            ) : (
              <button disabled={busy} onClick={() => performAction('trash', selectedIds)} className="admin-btn admin-btn-danger admin-btn-sm">
                Move to Trash
              </button>
            )}
          </div>
        </div>
      )}

      {/* Table */}
      <div className="admin-table-container">
        <table className="admin-table">
          <thead>
            <tr>
              <th style={{ width: 40, textAlign: 'center' }}>
                <input type="checkbox" checked={comments.length > 0 && selectedIds.length === comments.length} onChange={toggleAll} />
              </th>
              <th style={{ width: '32%' }}>Comment</th>
              <th>Visitor</th>
              <th>Associated Blog</th>
              <th>Submitted</th>
              <th>Status</th>
              <th style={{ textAlign: 'right' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={7} style={{ textAlign: 'center', padding: '2.5rem', color: '#64748B' }}>
                  Loading comments...
                </td>
              </tr>
            ) : comments.length === 0 ? (
              <tr>
                <td colSpan={7} style={{ textAlign: 'center', padding: '2.5rem', color: '#94A3B8' }}>
                  No comments match the selected filters.
                </td>
              </tr>
            ) : (
              comments.map((c) => {
                const st = STATUS_BADGE[c.status] || { bg: '#E2E8F0', fg: '#475569', label: c.status };
                return (
                  <tr key={c.id} style={{ backgroundColor: selectedIds.includes(c.id) ? '#EFF6FF' : undefined }}>
                    <td style={{ textAlign: 'center' }}>
                      <input type="checkbox" checked={selectedIds.includes(c.id)} onChange={() => toggleSelect(c.id)} />
                    </td>
                    <td>
                      {c.parentId && (
                        <div style={{ fontSize: '0.72rem', color: '#01358b', fontWeight: 700, marginBottom: '0.2rem' }}>
                          ↳ Nested Reply
                        </div>
                      )}
                      <div style={{ fontSize: '0.84rem', color: '#1E293B', lineHeight: 1.5 }}>
                        {c.content}
                      </div>
                    </td>
                    <td>
                      <div style={{ fontWeight: 700, fontSize: '0.86rem', color: '#0F172A' }}>{c.authorName}</div>
                      <div style={{ fontSize: '0.76rem', color: '#64748B' }}>{c.authorEmail}</div>
                      {c.authorWebsite && <div style={{ fontSize: '0.72rem', color: '#01358b' }}>{c.authorWebsite}</div>}
                      {c.ipAddress && <div style={{ fontSize: '0.7rem', color: '#94A3B8' }}>IP: {c.ipAddress}</div>}
                    </td>
                    <td>
                      {c.postSlug ? (
                        <Link href={`/blogs/${c.postSlug}/`} target="_blank" style={{ fontSize: '0.82rem', fontWeight: 600, color: '#01358b', textDecoration: 'none' }}>
                          {c.postTitle || c.postSlug} ↗
                        </Link>
                      ) : (
                        <span style={{ fontSize: '0.82rem', color: '#64748B' }}>{c.postTitle}</span>
                      )}
                    </td>
                    <td style={{ fontSize: '0.78rem', color: '#64748B', whiteSpace: 'nowrap' }}>
                      {new Date(c.createdAt).toLocaleString()}
                    </td>
                    <td>
                      <span style={{ padding: '0.22rem 0.6rem', borderRadius: 9999, fontSize: '0.73rem', fontWeight: 700, backgroundColor: st.bg, color: st.fg }}>
                        {st.label}
                      </span>
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <div style={{ display: 'inline-flex', gap: '0.35rem', flexWrap: 'wrap', justifyContent: 'flex-end' }}>
                        <button onClick={() => openModal(c, 'view')} className="admin-btn admin-btn-secondary admin-btn-sm">
                          View
                        </button>
                        {c.status !== 'approved' && c.status !== 'trash' && (
                          <button disabled={busy} onClick={() => performAction('approve', [c.id])} className="admin-btn admin-btn-sm" style={{ backgroundColor: '#DCFCE7', color: '#15803D', border: '1px solid #86EFAC' }}>
                            Approve
                          </button>
                        )}
                        {c.status !== 'rejected' && c.status !== 'trash' && (
                          <button disabled={busy} onClick={() => performAction('reject', [c.id])} className="admin-btn admin-btn-sm" style={{ backgroundColor: '#FEF3C7', color: '#B45309', border: '1px solid #FDE68A' }}>
                            Reject
                          </button>
                        )}
                        <button onClick={() => openModal(c, 'reply')} className="admin-btn admin-btn-secondary admin-btn-sm">
                          Reply
                        </button>
                        <button onClick={() => openModal(c, 'edit')} className="admin-btn admin-btn-secondary admin-btn-sm">
                          Edit
                        </button>
                        {c.status === 'trash' ? (
                          <>
                            <button disabled={busy} onClick={() => performAction('restore', [c.id])} className="admin-btn admin-btn-secondary admin-btn-sm">
                              Restore
                            </button>
                            <button
                              disabled={busy}
                              onClick={() => {
                                if (confirm('Permanently delete this comment?')) performAction('delete_permanent', [c.id]);
                              }}
                              className="admin-btn admin-btn-danger admin-btn-sm"
                            >
                              Delete
                            </button>
                          </>
                        ) : (
                          <>
                            <button disabled={busy} onClick={() => performAction('spam', [c.id])} className="admin-btn admin-btn-secondary admin-btn-sm">
                              Spam
                            </button>
                            <button disabled={busy} onClick={() => performAction('trash', [c.id])} className="admin-btn admin-btn-danger admin-btn-sm">
                              Trash
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* View / Edit / Reply Modal */}
      {activeComment && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(15, 23, 42, 0.55)',
            zIndex: 1000,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '1rem',
          }}
        >
          <div style={{ backgroundColor: '#fff', borderRadius: 12, maxWidth: 640, width: '100%', padding: '1.5rem', boxShadow: '0 20px 50px rgba(0,0,0,0.2)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', borderBottom: '1px solid #E2E8F0', paddingBottom: '0.75rem' }}>
              <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 800 }}>
                {modalMode === 'edit' ? 'Edit Comment' : modalMode === 'reply' ? 'Reply to Comment' : 'Comment Details'}
              </h3>
              <button onClick={() => setActiveComment(null)} className="admin-btn admin-btn-secondary admin-btn-sm">
                Close
              </button>
            </div>

            <div style={{ fontSize: '0.82rem', color: '#475569', marginBottom: '1rem', background: '#F8FAFC', padding: '0.75rem', borderRadius: 8 }}>
              <div><strong>Visitor:</strong> {activeComment.authorName} ({activeComment.authorEmail})</div>
              {activeComment.authorWebsite && <div><strong>Website:</strong> {activeComment.authorWebsite}</div>}
              <div><strong>Article:</strong> {activeComment.postTitle}</div>
              <div><strong>IP Info:</strong> {activeComment.ipAddress || 'Unavailable'} | <strong>Status:</strong> {activeComment.status}</div>
            </div>

            {modalMode === 'edit' ? (
              <div>
                <label className="admin-label">Comment Text</label>
                <textarea
                  rows={5}
                  className="admin-textarea"
                  value={editContent}
                  onChange={(e) => setEditContent(e.target.value)}
                />
                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.6rem', marginTop: '1rem' }}>
                  <button onClick={() => setActiveComment(null)} className="admin-btn admin-btn-secondary">Cancel</button>
                  <button
                    disabled={busy || !editContent.trim()}
                    onClick={() => performAction('edit', [activeComment.id], { content: editContent })}
                    className="admin-btn admin-btn-primary"
                  >
                    Save Comment Changes
                  </button>
                </div>
              </div>
            ) : modalMode === 'reply' ? (
              <div>
                <div style={{ padding: '0.75rem', borderLeft: '3px solid #01358b', background: '#F1F5F9', marginBottom: '1rem', fontSize: '0.88rem' }}>
                  {activeComment.content}
                </div>
                <label className="admin-label">Official Admin Reply (Published immediately as Approved)</label>
                <textarea
                  rows={4}
                  className="admin-textarea"
                  placeholder="Write your reply..."
                  value={replyContent}
                  onChange={(e) => setReplyContent(e.target.value)}
                />
                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.6rem', marginTop: '1rem' }}>
                  <button onClick={() => setActiveComment(null)} className="admin-btn admin-btn-secondary">Cancel</button>
                  <button
                    disabled={busy || !replyContent.trim()}
                    onClick={() => performAction('reply', [activeComment.id], { replyContent })}
                    className="admin-btn admin-btn-primary"
                  >
                    Post Approved Reply
                  </button>
                </div>
              </div>
            ) : (
              <div>
                <p style={{ fontSize: '0.94rem', lineHeight: 1.65, color: '#0F172A', whiteSpace: 'pre-wrap', padding: '0.75rem', border: '1px solid #E2E8F0', borderRadius: 8 }}>
                  {activeComment.content}
                </p>
                <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginTop: '1rem', justifyContent: 'flex-end' }}>
                  <button onClick={() => performAction('approve', [activeComment.id])} className="admin-btn" style={{ backgroundColor: '#059669', color: '#fff', border: 'none' }}>Approve</button>
                  <button onClick={() => performAction('reject', [activeComment.id])} className="admin-btn" style={{ backgroundColor: '#D97706', color: '#fff', border: 'none' }}>Reject</button>
                  <button onClick={() => setModalMode('reply')} className="admin-btn admin-btn-primary">Reply</button>
                  <button onClick={() => setModalMode('edit')} className="admin-btn admin-btn-secondary">Edit</button>
                </div>
              </div>
            )}
            {feedback && <div style={{ marginTop: '0.75rem', color: '#15803D', fontSize: '0.84rem', fontWeight: 600 }}>{feedback}</div>}
          </div>
        </div>
      )}
    </div>
  );
}
