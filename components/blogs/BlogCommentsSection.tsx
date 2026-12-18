'use client';

import React, { useEffect, useState } from 'react';

interface ApprovedComment {
  id: string;
  postSlug: string;
  parentId: string | null;
  authorName: string;
  authorWebsite?: string | null;
  content: string;
  isAdminReply: boolean;
  adminAuthorName?: string | null;
  createdAt: string;
}

export default function BlogCommentsSection({ postSlug }: { postSlug: string }) {
  const [comments, setComments] = useState<ApprovedComment[]>([]);
  const [approvedCount, setApprovedCount] = useState(0);
  const [maxDepth, setMaxDepth] = useState(3);
  const [loading, setLoading] = useState(true);

  const [replyToId, setReplyToId] = useState<string | null>(null);
  const [replyToName, setReplyToName] = useState<string>('');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [website, setWebsite] = useState('');
  const [commentText, setCommentText] = useState('');
  const [honeypot, setHoneypot] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [submitStatus, setSubmitStatus] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const loadComments = async () => {
    try {
      setLoading(true);
      const res = await fetch(`/api/comments/?postSlug=${encodeURIComponent(postSlug)}`);
      if (res.ok) {
        const d = await res.json();
        setComments(d.comments || []);
        setApprovedCount(d.approvedCount || 0);
        setMaxDepth(d.maxDepth || 3);
      }
    } catch {} finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadComments();
  }, [postSlug]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setSubmitStatus(null);

    try {
      const res = await fetch('/api/comments/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          postSlug,
          parentId: replyToId,
          authorName: name.trim(),
          authorEmail: email.trim(),
          authorWebsite: website.trim(),
          content: commentText.trim(),
          website_hp: honeypot,
        }),
      });
      const d = await res.json();
      if (res.ok) {
        setSubmitStatus({
          type: 'success',
          text:
            d.message ||
            'Your comment has been submitted successfully and is awaiting administrator approval.',
        });
        setCommentText('');
        setReplyToId(null);
        setReplyToName('');
      } else {
        setSubmitStatus({ type: 'error', text: d.error || 'Could not submit comment.' });
      }
    } catch {
      setSubmitStatus({ type: 'error', text: 'Network error while submitting comment.' });
    } finally {
      setSubmitting(false);
    }
  };

  const renderThread = (parentId: string | null = null, depth = 0): React.ReactNode => {
    const children = comments.filter((c) => (c.parentId || null) === parentId);
    if (children.length === 0) return null;

    return children.map((c) => (
      <div
        key={c.id}
        style={{
          marginLeft: depth > 0 ? `${Math.min(depth, maxDepth - 1) * 24}px` : 0,
          borderLeft: depth > 0 ? '3px solid #E2E8F0' : 'none',
          paddingLeft: depth > 0 ? '1rem' : 0,
          marginBottom: '1rem',
        }}
      >
        <div
          style={{
            backgroundColor: c.isAdminReply ? '#F0F9FF' : '#FFFFFF',
            border: `1px solid ${c.isAdminReply ? '#BAE6FD' : '#E2E8F0'}`,
            borderRadius: 10,
            padding: '1rem 1.15rem',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.4rem', flexWrap: 'wrap', gap: 6 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span style={{ fontWeight: 800, color: '#0F172A', fontSize: '0.94rem' }}>
                {c.authorWebsite ? (
                  <a href={c.authorWebsite} target="_blank" rel="nofollow noopener noreferrer" style={{ color: '#01358b', textDecoration: 'none' }}>
                    {c.authorName}
                  </a>
                ) : (
                  c.authorName
                )}
              </span>
              {c.isAdminReply && (
                <span style={{ fontSize: '0.68rem', fontWeight: 800, backgroundColor: '#01358b', color: '#fff', padding: '2px 7px', borderRadius: 999 }}>
                  Official Team Reply
                </span>
              )}
            </div>
            <span style={{ fontSize: '0.76rem', color: '#64748B' }}>
              {new Date(c.createdAt).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })}
            </span>
          </div>

          <p style={{ margin: '0 0 0.5rem 0', fontSize: '0.92rem', color: '#000000', letterSpacing: 'var(--cds-body-02-letter-spacing, 0)', lineHeight: 'var(--cds-body-02-line-height, 1.5)', whiteSpace: 'pre-line' }}>
            {c.content}
          </p>

          {depth + 1 < maxDepth && (
            <button
              type="button"
              onClick={() => {
                setReplyToId(c.id);
                setReplyToName(c.authorName);
              }}
              style={{
                background: 'none',
                border: 'none',
                color: '#01358b',
                fontWeight: 700,
                fontSize: '0.78rem',
                cursor: 'pointer',
                padding: 0,
              }}
            >
              ↩ Reply
            </button>
          )}
        </div>

        <div style={{ marginTop: '0.65rem' }}>{renderThread(c.id, depth + 1)}</div>
      </div>
    ));
  };

  return (
    <section
      id="article-comments"
      style={{
        marginTop: '3rem',
        padding: '2rem',
        backgroundColor: '#F8FAFC',
        border: '1px solid #E2E8F0',
        borderRadius: 16,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '0.5rem' }}>
        <h3 style={{ margin: 0, fontFamily: "'IBM Plex Sans', sans-serif", fontSize: '1.35rem', fontWeight: 800, color: '#0A1128' }}>
          Engineering Discussion &amp; Comments ({approvedCount})
        </h3>
        <span style={{ fontSize: '0.78rem', color: '#64748B' }}>
          All submissions are moderated before appearing publicly
        </span>
      </div>

      {/* Approved Comments Thread */}
      <div style={{ marginBottom: '2.25rem' }}>
        {loading ? (
          <p style={{ fontSize: '0.88rem', color: '#000000' }}>Loading approved comments...</p>
        ) : comments.length === 0 ? (
          <p style={{ fontSize: '0.9rem', color: '#000000', fontStyle: 'italic' }}>
            No approved comments yet. Be the first to ask a technical question or share feedback below.
          </p>
        ) : (
          renderThread(null, 0)
        )}
      </div>

      {/* Public Comment Submission Form */}
      <div style={{ backgroundColor: '#FFFFFF', border: '1px solid #CBD5E1', borderRadius: 12, padding: '1.5rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
          <h4 style={{ margin: 0, fontSize: '1.08rem', fontWeight: 800, color: '#0A1128' }}>
            {replyToId ? `Replying to ${replyToName}` : 'Leave a Technical Comment'}
          </h4>
          {replyToId && (
            <button
              type="button"
              onClick={() => {
                setReplyToId(null);
                setReplyToName('');
              }}
              style={{ fontSize: '0.78rem', border: '1px solid #CBD5E1', borderRadius: 6, background: '#F8FAFC', padding: '3px 8px', cursor: 'pointer' }}
            >
              Cancel Reply
            </button>
          )}
        </div>

        {submitStatus && (
          <div
            role="status"
            style={{
              padding: '0.85rem 1rem',
              borderRadius: 8,
              marginBottom: '1rem',
              fontSize: '0.88rem',
              fontWeight: 600,
              backgroundColor: submitStatus.type === 'success' ? '#DCFCE7' : '#FEE2E2',
              color: submitStatus.type === 'success' ? '#166534' : '#991B1B',
              border: `1px solid ${submitStatus.type === 'success' ? '#BBF7D0' : '#FECACA'}`,
            }}
          >
            {submitStatus.text}
          </div>
        )}

        <form onSubmit={handleSubmit} data-form="blog-comment-form" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.85rem' }}>
          <input
            type="text"
            tabIndex={-1}
            autoComplete="off"
            value={honeypot}
            onChange={(e) => setHoneypot(e.target.value)}
            style={{ position: 'absolute', left: '-9999px', width: 0, height: 0, opacity: 0 }}
            aria-hidden="true"
          />

          <div>
            <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#334155', marginBottom: 4 }}>
              Name <span style={{ color: '#D32628' }}>*</span>
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Your Name"
              style={{ width: '100%', padding: '0.6rem 0.75rem', borderRadius: 8, border: '1px solid #CBD5E1', fontSize: '0.9rem' }}
            />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#334155', marginBottom: 4 }}>
              Email <span style={{ color: '#D32628' }}>*</span> (Not published)
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@company.com"
              style={{ width: '100%', padding: '0.6rem 0.75rem', borderRadius: 8, border: '1px solid #CBD5E1', fontSize: '0.9rem' }}
            />
          </div>

          <div style={{ gridColumn: '1 / -1' }}>
            <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#334155', marginBottom: 4 }}>
              Website (Optional)
            </label>
            <input
              type="url"
              value={website}
              onChange={(e) => setWebsite(e.target.value)}
              placeholder="https://example.com"
              style={{ width: '100%', padding: '0.6rem 0.75rem', borderRadius: 8, border: '1px solid #CBD5E1', fontSize: '0.9rem' }}
            />
          </div>

          <div style={{ gridColumn: '1 / -1' }}>
            <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#334155', marginBottom: 4 }}>
              Comment <span style={{ color: '#D32628' }}>*</span>
            </label>
            <textarea
              rows={4}
              required
              value={commentText}
              onChange={(e) => setCommentText(e.target.value)}
              placeholder="Share your technical question, engineering feedback, or deployment inquiry..."
              style={{ width: '100%', padding: '0.65rem 0.75rem', borderRadius: 8, border: '1px solid #CBD5E1', fontSize: '0.9rem' }}
            />
          </div>

          <div style={{ gridColumn: '1 / -1' }}>
            <button
              type="submit"
              disabled={submitting}
              className="btn btn-primary"
              style={{ padding: '0.75rem 1.5rem', fontWeight: 700 }}
            >
              {submitting ? 'Submitting Comment...' : 'Submit Comment'}
            </button>
          </div>
        </form>
      </div>
    </section>
  );
}
