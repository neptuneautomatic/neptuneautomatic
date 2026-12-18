'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { adminFetch } from '@/lib/adminApi';
import SeoOptimizationPanel, { SeoFormData } from '@/components/seo/SeoOptimizationPanel';
import CustomFieldsRenderer from '@/components/admin/CustomFieldsRenderer';

interface EventRecord {
  id: string;
  slug: string;
  title: string;
  shortName: string;
  edition?: string;
  eventType: string;
  timelineType: 'upcoming' | 'past';
  statusLabel?: string;
  category: string;
  year: string;
  dateLabel: string;
  isoDate?: string;
  endDate?: string;
  startTime?: string;
  venueName?: string;
  location: string;
  city?: string;
  state?: string;
  country: string;
  booth?: string;
  registrationUrl?: string;
  expectedAttendees?: string;
  ctaText?: string;
  featuredImage?: string;
  galleryImages?: string[];
  description: string;
  overviewHtml?: string;
  achievements?: string[];
  boothPerks?: string[];
  recapHighlights?: string[];
  status: string;
  scheduledAt?: string;
  customFields?: Record<string, any>;
  seoScore?: number | null;
  seoStatus?: string;
  updatedAt: string;
}

export default function AdminEventsPage() {
  const [events, setEvents] = useState<EventRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Modal & Form State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<'create' | 'edit'>('create');
  const [modalTab, setModalTab] = useState<'details' | 'custom_fields' | 'seo'>('details');
  const [currentId, setCurrentId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [title, setTitle] = useState('');
  const [shortName, setShortName] = useState('');
  const [slug, setSlug] = useState('');
  const [eventType, setEventType] = useState('exhibition');
  const [timelineType, setTimelineType] = useState<'upcoming' | 'past'>('upcoming');
  const [category, setCategory] = useState('Industrial Automation & Energy');
  const [edition, setEdition] = useState('');
  const [year, setYear] = useState('2026');
  const [dateLabel, setDateLabel] = useState('');
  const [isoDate, setIsoDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [startTime, setStartTime] = useState('10:00');
  const [venueName, setVenueName] = useState('');
  const [location, setLocation] = useState('');
  const [city, setCity] = useState('');
  const [stateName, setStateName] = useState('');
  const [country, setCountry] = useState('India');
  const [booth, setBooth] = useState('');
  const [registrationUrl, setRegistrationUrl] = useState('');
  const [expectedAttendees, setExpectedAttendees] = useState('');
  const [ctaText, setCtaText] = useState('Schedule Stall Meeting');
  const [featuredImage, setFeaturedImage] = useState('/assets/images/logo.png');
  const [galleryText, setGalleryText] = useState('');
  const [description, setDescription] = useState('');
  const [overviewHtml, setOverviewHtml] = useState('');
  const [achievementsText, setAchievementsText] = useState('');
  const [boothPerksText, setBoothPerksText] = useState('');
  const [status, setStatus] = useState('published');
  const [scheduledAt, setScheduledAt] = useState('');
  const [customFields, setCustomFields] = useState<Record<string, any>>({});
  const [seoData, setSeoData] = useState<SeoFormData>({
    schemaType: 'Event',
    robotsIndex: true,
    robotsFollow: true,
  });

  const fetchEvents = useCallback(async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (search.trim()) params.set('search', search.trim());
      if (statusFilter !== 'all') {
        params.set('status', statusFilter);
        if (statusFilter === 'trash') params.set('includeTrash', 'true');
      }
      if (typeFilter !== 'all') params.set('eventType', typeFilter);

      const res = await adminFetch(`/api/events/?${params.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setEvents(data.events || []);
      }
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter, typeFilter]);

  useEffect(() => {
    fetchEvents();
  }, [fetchEvents]);

  const openCreateModal = () => {
    setModalMode('create');
    setModalTab('details');
    setCurrentId(null);
    setTitle('');
    setShortName('');
    setSlug('');
    setEventType('exhibition');
    setTimelineType('upcoming');
    setCategory('Industrial Automation & Energy');
    setEdition('');
    setYear(String(new Date().getFullYear()));
    setDateLabel('');
    setIsoDate(new Date().toISOString().slice(0, 10));
    setEndDate('');
    setStartTime('10:00');
    setVenueName('');
    setLocation('');
    setCity('');
    setStateName('');
    setCountry('India');
    setBooth('');
    setRegistrationUrl('');
    setExpectedAttendees('');
    setCtaText('Schedule Stall Meeting');
    setFeaturedImage('/assets/images/logo.png');
    setGalleryText('');
    setDescription('');
    setOverviewHtml('');
    setAchievementsText('');
    setBoothPerksText('');
    setStatus('published');
    setScheduledAt('');
    setCustomFields({});
    setSeoData({ schemaType: 'Event', robotsIndex: true, robotsFollow: true });
    setIsModalOpen(true);
  };

  const openEditModal = async (ev: EventRecord) => {
    setModalMode('edit');
    setModalTab('details');
    setCurrentId(ev.id);
    setTitle(ev.title);
    setShortName(ev.shortName);
    setSlug(ev.slug);
    setEventType(ev.eventType || 'exhibition');
    setTimelineType(ev.timelineType || 'upcoming');
    setCategory(ev.category || 'Industrial Automation & Energy');
    setEdition(ev.edition || '');
    setYear(ev.year || '2026');
    setDateLabel(ev.dateLabel || '');
    setIsoDate(ev.isoDate || '');
    setEndDate(ev.endDate || '');
    setStartTime(ev.startTime || '10:00');
    setVenueName(ev.venueName || '');
    setLocation(ev.location || '');
    setCity(ev.city || '');
    setStateName(ev.state || '');
    setCountry(ev.country || 'India');
    setBooth(ev.booth || '');
    setRegistrationUrl(ev.registrationUrl || '');
    setExpectedAttendees(ev.expectedAttendees || '');
    setCtaText(ev.ctaText || 'Schedule Stall Meeting');
    setFeaturedImage(ev.featuredImage || '/assets/images/logo.png');
    setGalleryText((ev.galleryImages || []).join('\n'));
    setDescription(ev.description || '');
    setOverviewHtml(ev.overviewHtml || '');
    setAchievementsText((ev.achievements || []).join('\n'));
    setBoothPerksText((ev.boothPerks || []).join('\n'));
    setStatus(ev.status || 'published');
    setScheduledAt(ev.scheduledAt ? new Date(ev.scheduledAt).toISOString().slice(0, 16) : '');
    setCustomFields(ev.customFields || {});

    const seoRes = await adminFetch(`/api/seo/?entityType=event&entitySlug=${ev.slug}`).catch(() => null);
    if (seoRes && seoRes.ok) {
      const seoPayload = await seoRes.json();
      if (seoPayload.seo) {
        setSeoData(seoPayload.seo);
      }
    }
    setIsModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);

    try {
      const payload = {
        id: currentId,
        title,
        shortName: shortName || title.slice(0, 48),
        slug,
        edition,
        eventType,
        timelineType,
        category,
        year,
        dateLabel,
        isoDate,
        endDate,
        startTime,
        venueName,
        location,
        city,
        state: stateName,
        country,
        booth,
        registrationUrl,
        expectedAttendees,
        ctaText,
        featuredImage,
        galleryImages: galleryText.split('\n').map((s) => s.trim()).filter(Boolean),
        description,
        overviewHtml,
        achievements: achievementsText.split('\n').map((s) => s.trim()).filter(Boolean),
        boothPerks: boothPerksText.split('\n').map((s) => s.trim()).filter(Boolean),
        customFields,
        status,
        scheduledAt: status === 'scheduled' ? scheduledAt : null,
        seo: seoData,
      };

      const res = await adminFetch('/api/events/', {
        method: modalMode === 'create' ? 'POST' : 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (res.ok) {
        setIsModalOpen(false);
        setFeedback({ type: 'success', text: `Event "${title}" saved and synchronized live.` });
        fetchEvents();
      } else {
        alert(data.error || 'Failed to save event.');
      }
    } finally {
      setSaving(false);
    }
  };

  const handleBulkAction = async (bulkAction: string) => {
    if (selectedIds.length === 0) return;
    if (bulkAction === 'trash' && !confirm(`Move ${selectedIds.length} event(s) to trash?`)) return;
    const res = await adminFetch('/api/events/', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ bulkIds: selectedIds, bulkAction }),
    });
    if (res.ok) {
      setSelectedIds([]);
      setFeedback({ type: 'success', text: `Applied "${bulkAction}" to selected event(s).` });
      fetchEvents();
    }
  };

  const handleTrashOrDelete = async (ev: EventRecord, permanent = false) => {
    const msg = permanent
      ? `PERMANENTLY delete "${ev.shortName}"? This cannot be undone.`
      : `Move "${ev.shortName}" to trash?`;
    if (!confirm(msg)) return;
    const res = await adminFetch(`/api/events/?id=${ev.id}${permanent ? '&permanent=true' : ''}`, {
      method: 'DELETE',
    });
    if (res.ok) {
      setFeedback({ type: 'success', text: permanent ? 'Event permanently deleted.' : 'Event moved to trash.' });
      fetchEvents();
    }
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', flexWrap: 'wrap', gap: '0.75rem' }}>
        <div>
          <h2 style={{ fontSize: '1.3rem', fontWeight: 800, color: '#0F172A', margin: 0 }}>
            Events, Exhibitions &amp; Trade Summits
          </h2>
          <p style={{ fontSize: '0.82rem', color: '#64748B', margin: '2px 0 0 0' }}>
            Manage live `/events` timeline, exhibition stall details, conditional custom fields, galleries, and Event JSON-LD schema
          </p>
        </div>

        <button onClick={openCreateModal} className="admin-btn admin-btn-primary">
          + Add New Event
        </button>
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

      {/* Search & Filters */}
      <div className="admin-card" style={{ padding: '0.85rem 1rem', marginBottom: '1rem', display: 'flex', gap: '0.75rem', flexWrap: 'wrap', alignItems: 'center' }}>
        <input
          type="text"
          placeholder="Search event title, venue, city..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="admin-input"
          style={{ maxWidth: '280px' }}
        />
        <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} className="admin-select" style={{ width: 'auto' }}>
          <option value="all">All Event Formats</option>
          <option value="exhibition">Exhibition</option>
          <option value="summit">Summit / Conference</option>
          <option value="webinar">Webinar</option>
          <option value="launch">Product Launch</option>
        </select>
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="admin-select" style={{ width: 'auto' }}>
          <option value="all">All Active Statuses</option>
          <option value="published">Published</option>
          <option value="draft">Draft</option>
          <option value="scheduled">Scheduled</option>
          <option value="pending_review">Pending Review</option>
          <option value="archived">Archived</option>
          <option value="trash">Trash</option>
        </select>

        {selectedIds.length > 0 && (
          <div style={{ marginLeft: 'auto', display: 'flex', gap: '0.4rem', alignItems: 'center' }}>
            <span style={{ fontSize: '0.8rem', fontWeight: 700, color: '#01358b' }}>{selectedIds.length} selected</span>
            <button onClick={() => handleBulkAction('published')} className="admin-btn admin-btn-secondary admin-btn-sm">Publish</button>
            <button onClick={() => handleBulkAction('draft')} className="admin-btn admin-btn-secondary admin-btn-sm">Draft</button>
            <button onClick={() => handleBulkAction(statusFilter === 'trash' ? 'restore' : 'trash')} className="admin-btn admin-btn-danger admin-btn-sm">
              {statusFilter === 'trash' ? 'Restore' : 'Move to Trash'}
            </button>
          </div>
        )}
      </div>

      {/* Events Table */}
      <div className="admin-table-container">
        <table className="admin-table">
          <thead>
            <tr>
              <th style={{ width: 32 }}>
                <input
                  type="checkbox"
                  checked={events.length > 0 && selectedIds.length === events.length}
                  onChange={(e) => setSelectedIds(e.target.checked ? events.map((x) => x.id) : [])}
                />
              </th>
              <th>Event Name &amp; Edition</th>
              <th>Type &amp; Timeline</th>
              <th>Date &amp; Venue</th>
              <th>Status</th>
              <th style={{ textAlign: 'right' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={6} style={{ textAlign: 'center', padding: '2rem', color: '#64748B' }}>Loading events...</td></tr>
            ) : events.length === 0 ? (
              <tr><td colSpan={6} style={{ textAlign: 'center', padding: '2rem', color: '#94A3B8' }}>No events found.</td></tr>
            ) : (
              events.map((ev) => (
                <tr key={ev.id}>
                  <td>
                    <input
                      type="checkbox"
                      checked={selectedIds.includes(ev.id)}
                      onChange={(e) => setSelectedIds((p) => (e.target.checked ? [...p, ev.id] : p.filter((x) => x !== ev.id)))}
                    />
                  </td>
                  <td>
                    <div style={{ fontWeight: 700, color: '#0F172A' }}>{ev.shortName}</div>
                    <div style={{ fontSize: '0.74rem', color: '#64748B' }}>{ev.title}</div>
                  </td>
                  <td>
                    <span style={{ fontSize: '0.74rem', fontWeight: 700, backgroundColor: '#EFF6FF', color: '#1D4ED8', padding: '2px 7px', borderRadius: 4, textTransform: 'uppercase' }}>
                      {ev.eventType}
                    </span>
                    <div style={{ fontSize: '0.74rem', color: '#475569', marginTop: 2 }}>{ev.timelineType}</div>
                  </td>
                  <td>
                    <div style={{ fontWeight: 600, fontSize: '0.82rem' }}>{ev.dateLabel}</div>
                    <div style={{ fontSize: '0.74rem', color: '#64748B' }}>{ev.venueName || ev.location}</div>
                  </td>
                  <td>
                    <span className={`admin-status-badge badge-${ev.status}`}>{ev.status}</span>
                  </td>
                  <td style={{ textAlign: 'right' }}>
                    <div style={{ display: 'inline-flex', gap: '0.4rem' }}>
                      <a href={`/events/${ev.slug}/?preview=true`} target="_blank" rel="noreferrer" className="admin-btn admin-btn-secondary admin-btn-sm">
                        View
                      </a>
                      <button onClick={() => openEditModal(ev)} className="admin-btn admin-btn-secondary admin-btn-sm">
                        Edit
                      </button>
                      <button
                        onClick={() => handleTrashOrDelete(ev, ev.status === 'trash')}
                        className="admin-btn admin-btn-danger admin-btn-sm"
                      >
                        {ev.status === 'trash' ? 'Delete Forever' : 'Trash'}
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
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(15, 23, 42, 0.55)',
            zIndex: 100,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '1.25rem',
          }}
        >
          <div style={{ backgroundColor: '#fff', borderRadius: 12, width: '100%', maxWidth: '940px', maxHeight: '92vh', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
            <div style={{ padding: '1rem 1.25rem', borderBottom: '1px solid #E2E8F0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 800 }}>
                  {modalMode === 'create' ? 'Create Event / Exhibition' : `Edit Event: ${shortName}`}
                </h3>
              </div>
              <button onClick={() => setIsModalOpen(false)} style={{ background: 'none', border: 'none', fontSize: '1.15rem', cursor: 'pointer', color: '#64748B' }}>✕</button>
            </div>

            <div style={{ padding: '0 1.25rem', borderBottom: '1px solid #E2E8F0', display: 'flex', gap: '1rem', backgroundColor: '#F8FAFC' }}>
              {[
                { key: 'details', label: 'Event Details & Conditional Fields' },
                { key: 'custom_fields', label: 'Dynamic Custom Fields' },
                { key: 'seo', label: 'SEO & Event Schema' },
              ].map((t) => (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => setModalTab(t.key as any)}
                  style={{
                    padding: '0.7rem 0.25rem',
                    border: 'none',
                    background: 'none',
                    borderBottom: modalTab === t.key ? '2px solid #01358b' : '2px solid transparent',
                    fontWeight: modalTab === t.key ? 800 : 600,
                    color: modalTab === t.key ? '#01358b' : '#64748B',
                    cursor: 'pointer',
                    fontSize: '0.84rem',
                  }}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <form onSubmit={handleSave} style={{ flex: 1, overflowY: 'auto', padding: '1.25rem' }}>
              {modalTab === 'details' && (
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.85rem' }}>
                  <div style={{ gridColumn: '1 / -1' }}>
                    <label className="admin-label">Event Full Title *</label>
                    <input type="text" required value={title} onChange={(e) => setTitle(e.target.value)} className="admin-input" />
                  </div>
                  <div>
                    <label className="admin-label">Short Display Name *</label>
                    <input type="text" required value={shortName} onChange={(e) => setShortName(e.target.value)} placeholder="e.g. ELECRAMA 2027" className="admin-input" />
                  </div>
                  <div>
                    <label className="admin-label">URL Slug</label>
                    <input type="text" value={slug} onChange={(e) => setSlug(e.target.value)} placeholder="auto-generated-from-name" className="admin-input" />
                  </div>
                  <div>
                    <label className="admin-label">Event Type</label>
                    <select value={eventType} onChange={(e) => setEventType(e.target.value)} className="admin-select">
                      <option value="exhibition">Exhibition (Shows Booth &amp; Expo Fields)</option>
                      <option value="summit">Summit / Conference</option>
                      <option value="webinar">Webinar / Online Session</option>
                      <option value="launch">Product Launch</option>
                    </select>
                  </div>
                  <div>
                    <label className="admin-label">Timeline Mode</label>
                    <select value={timelineType} onChange={(e) => setTimelineType(e.target.value as any)} className="admin-select">
                      <option value="upcoming">Upcoming</option>
                      <option value="past">Past / Concluded</option>
                    </select>
                  </div>
                  <div>
                    <label className="admin-label">Display Date Label *</label>
                    <input type="text" required value={dateLabel} onChange={(e) => setDateLabel(e.target.value)} placeholder="e.g. February 13–17, 2027" className="admin-input" />
                  </div>
                  <div>
                    <label className="admin-label">ISO Start Date (for Sorting &amp; Schema)</label>
                    <input type="date" value={isoDate} onChange={(e) => setIsoDate(e.target.value)} className="admin-input" />
                  </div>
                  <div>
                    <label className="admin-label">Venue Name</label>
                    <input type="text" value={venueName} onChange={(e) => setVenueName(e.target.value)} placeholder="India Expo Centre & Mart" className="admin-input" />
                  </div>
                  <div>
                    <label className="admin-label">Full Location Address *</label>
                    <input type="text" required value={location} onChange={(e) => setLocation(e.target.value)} placeholder="Greater Noida, Delhi NCR" className="admin-input" />
                  </div>
                  <div>
                    <label className="admin-label">City</label>
                    <input type="text" value={city} onChange={(e) => setCity(e.target.value)} className="admin-input" />
                  </div>
                  <div>
                    <label className="admin-label">State &amp; Year</label>
                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                      <input type="text" value={stateName} onChange={(e) => setStateName(e.target.value)} placeholder="Uttar Pradesh" className="admin-input" />
                      <input type="text" value={year} onChange={(e) => setYear(e.target.value)} placeholder="2027" className="admin-input" style={{ width: '90px' }} />
                    </div>
                  </div>

                  {/* Conditional Exhibition Fields */}
                  {eventType === 'exhibition' && (
                    <>
                      <div>
                        <label className="admin-label">Exhibition Hall / Booth / Stall</label>
                        <input type="text" value={booth} onChange={(e) => setBooth(e.target.value)} placeholder="Hall 4 • Stall A-16" className="admin-input" />
                      </div>
                      <div>
                        <label className="admin-label">Expected Attendees / Scale</label>
                        <input type="text" value={expectedAttendees} onChange={(e) => setExpectedAttendees(e.target.value)} className="admin-input" />
                      </div>
                    </>
                  )}

                  <div>
                    <label className="admin-label">Featured Image URL</label>
                    <input type="text" value={featuredImage} onChange={(e) => setFeaturedImage(e.target.value)} className="admin-input" />
                  </div>
                  <div>
                    <label className="admin-label">Registration / Meeting CTA URL</label>
                    <input type="text" value={registrationUrl} onChange={(e) => setRegistrationUrl(e.target.value)} placeholder="https://..." className="admin-input" />
                  </div>
                  <div>
                    <label className="admin-label">Publication Status</label>
                    <select value={status} onChange={(e) => setStatus(e.target.value)} className="admin-select">
                      <option value="published">Published</option>
                      <option value="draft">Draft</option>
                      <option value="pending_review">Pending Review</option>
                      <option value="scheduled">Scheduled</option>
                      <option value="private">Private</option>
                      <option value="archived">Archived</option>
                    </select>
                  </div>
                  {status === 'scheduled' && (
                    <div>
                      <label className="admin-label">Scheduled Publish Time</label>
                      <input type="datetime-local" value={scheduledAt} onChange={(e) => setScheduledAt(e.target.value)} className="admin-input" required />
                    </div>
                  )}

                  <div style={{ gridColumn: '1 / -1' }}>
                    <label className="admin-label">Short Summary Description *</label>
                    <textarea rows={2} required value={description} onChange={(e) => setDescription(e.target.value)} className="admin-input" />
                  </div>
                  <div style={{ gridColumn: '1 / -1' }}>
                    <label className="admin-label">Detailed Event Overview (HTML)</label>
                    <textarea rows={4} value={overviewHtml} onChange={(e) => setOverviewHtml(e.target.value)} className="admin-input" />
                  </div>
                  <div>
                    <label className="admin-label">Highlights / Achievements (One per line)</label>
                    <textarea rows={3} value={achievementsText} onChange={(e) => setAchievementsText(e.target.value)} className="admin-input" />
                  </div>
                  <div>
                    <label className="admin-label">Gallery Image URLs (One per line)</label>
                    <textarea rows={3} value={galleryText} onChange={(e) => setGalleryText(e.target.value)} className="admin-input" />
                  </div>
                </div>
              )}

              {modalTab === 'custom_fields' && (
                <CustomFieldsRenderer
                  entityType="event"
                  values={customFields}
                  onChange={setCustomFields}
                  contextData={{ eventType, timelineType, category, country }}
                />
              )}

              {modalTab === 'seo' && (
                <SeoOptimizationPanel
                  entityType="event"
                  entitySlug={slug || shortName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}
                  entityTitle={title}
                  contentHtml={description + '\n' + overviewHtml}
                  featuredImage={featuredImage}
                  initialSeo={seoData}
                  onChange={setSeoData}
                />
              )}

              <div style={{ marginTop: '1.25rem', paddingTop: '1rem', borderTop: '1px solid #E2E8F0', display: 'flex', justifyContent: 'flex-end', gap: '0.6rem' }}>
                <button type="button" onClick={() => setIsModalOpen(false)} className="admin-btn admin-btn-secondary">Cancel</button>
                <button type="submit" disabled={saving} className="admin-btn admin-btn-primary">
                  {saving ? 'Saving...' : modalMode === 'create' ? 'Create Event' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
