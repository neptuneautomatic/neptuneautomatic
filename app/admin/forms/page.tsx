'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { adminFetch } from '@/lib/adminApi';
import DynamicFormRenderer, { FormFieldConfig } from '@/components/forms/DynamicFormRenderer';

const FIELD_TYPES = [
  'text', 'email', 'phone', 'number', 'textarea', 'select', 'multi_select',
  'checkbox', 'radio', 'date', 'file', 'hidden', 'consent', 'html', 'submit',
];

export default function AdminFormBuilderPage() {
  const [forms, setForms] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [editorTab, setEditorTab] = useState<'fields' | 'behavior' | 'preview'>('fields');
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Form Metadata & Behavior
  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [description, setDescription] = useState('');
  const [submitButtonText, setSubmitButtonText] = useState('Submit Enquiry');
  const [successMessage, setSuccessMessage] = useState('Thank you! Your submission has been received.');
  const [redirectUrl, setRedirectUrl] = useState('');
  const [notifyEmails, setNotifyEmails] = useState('connect@neptuneautomatic.com');
  const [notifyAdmin, setNotifyAdmin] = useState(true);
  const [notifyVisitor, setNotifyVisitor] = useState(true);
  const [rateLimitPerHour, setRateLimitPerHour] = useState(20);
  const [isSpamProtected, setIsSpamProtected] = useState(true);

  // Form Fields Builder
  const [fields, setFields] = useState<FormFieldConfig[]>([]);
  const [selectedFieldIdx, setSelectedFieldIdx] = useState<number | null>(null);

  const fetchForms = async () => {
    try {
      setLoading(true);
      const res = await adminFetch('/api/forms/');
      if (res.ok) {
        const d = await res.json();
        setForms(d.forms || []);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchForms();
  }, []);

  const openCreateForm = () => {
    setEditingId(null);
    setTitle('Custom Technical Enquiry');
    setSlug('custom-technical-enquiry');
    setDescription('');
    setSubmitButtonText('Submit Enquiry');
    setSuccessMessage('Thank you! Our systems engineering team will contact you shortly.');
    setRedirectUrl('');
    setNotifyEmails('connect@neptuneautomatic.com');
    setNotifyAdmin(true);
    setNotifyVisitor(true);
    setRateLimitPerHour(20);
    setIsSpamProtected(true);
    setFields([
      { label: 'Full Name', name: 'name', fieldType: 'text', placeholder: 'Your full name', width: 'half', isRequired: true },
      { label: 'Work Email', name: 'email', fieldType: 'email', placeholder: 'name@company.com', width: 'half', isRequired: true },
      { label: 'Phone Number', name: 'phone', fieldType: 'phone', placeholder: '+91...', width: 'half', isRequired: false },
      { label: 'Requirement Details', name: 'message', fieldType: 'textarea', placeholder: 'Site specs, lane count, automation requirements...', width: 'full', isRequired: true },
      { label: 'I consent to Neptune Automatic processing this enquiry under the Privacy Policy.', name: 'consent', fieldType: 'consent', width: 'full', isRequired: true },
    ]);
    setSelectedFieldIdx(0);
    setEditorTab('fields');
    setIsEditorOpen(true);
  };

  const openEditForm = (f: any) => {
    setEditingId(f.id);
    setTitle(f.title);
    setSlug(f.slug);
    setDescription(f.description || '');
    setSubmitButtonText(f.submitButtonText || 'Submit Enquiry');
    setSuccessMessage(f.successMessage || '');
    setRedirectUrl(f.redirectUrl || '');
    setNotifyEmails((f.emailNotifications || []).join(', '));
    setNotifyAdmin(f.notifyAdmin !== false);
    setNotifyVisitor(Boolean(f.notifyVisitor));
    setRateLimitPerHour(f.rateLimitPerHour || 20);
    setIsSpamProtected(f.isSpamProtected !== false);
    setFields(
      (f.fields || []).map((fld: any) => ({
        label: fld.label,
        name: fld.name,
        fieldType: fld.fieldType,
        placeholder: fld.placeholder || '',
        helpText: fld.helpText || '',
        defaultValue: fld.defaultValue || '',
        cssClass: fld.cssClass || '',
        width: fld.width || 'full',
        isRequired: Boolean(fld.isRequired),
        options: fld.options || [],
        validation: fld.validation || {},
        conditional: fld.conditional || null,
      }))
    );
    setSelectedFieldIdx(f.fields?.length ? 0 : null);
    setEditorTab('fields');
    setIsEditorOpen(true);
  };

  const handleAddField = (type: string) => {
    const label = type === 'consent' ? 'I agree to the Privacy Policy' : `${type.replace('_', ' ')} Field`.replace(/\b\w/g, (c) => c.toUpperCase());
    const name = `${type}_${fields.length + 1}`;
    const next: FormFieldConfig = {
      label,
      name,
      fieldType: type,
      width: 'full',
      isRequired: type === 'email',
      options: ['select', 'multi_select', 'radio'].includes(type) ? ['Option A', 'Option B'] : [],
    };
    setFields((prev) => [...prev, next]);
    setSelectedFieldIdx(fields.length);
  };

  const moveField = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= fields.length) return;
    const next = [...fields];
    [next[idx], next[target]] = [next[target], next[idx]];
    setFields(next);
    setSelectedFieldIdx(target);
  };

  const updateSelectedField = (patch: Partial<FormFieldConfig>) => {
    if (selectedFieldIdx === null) return;
    setFields((prev) => prev.map((f, i) => (i === selectedFieldIdx ? { ...f, ...patch } : f)));
  };

  const handleSaveForm = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFeedback(null);

    try {
      const payload = {
        id: editingId,
        title,
        slug,
        description,
        submitButtonText,
        successMessage,
        redirectUrl: redirectUrl.trim() || null,
        notifyAdmin,
        notifyVisitor,
        rateLimitPerHour,
        isSpamProtected,
        emailNotifications: notifyEmails.split(',').map((s) => s.trim()).filter(Boolean),
        fields,
      };

      const res = await adminFetch('/api/forms/', {
        method: editingId ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const d = await res.json();
      if (res.ok) {
        setFeedback({ type: 'success', text: `Form "${title}" saved cleanly!` });
        setIsEditorOpen(false);
        fetchForms();
      } else {
        setFeedback({ type: 'error', text: d.error || 'Failed to save form.' });
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteForm = async (id: string, formTitle: string) => {
    if (!confirm(`Delete form "${formTitle}"? Historical submissions are retained safely.`)) return;
    const res = await adminFetch(`/api/forms/?id=${id}`, { method: 'DELETE' });
    if (res.ok) {
      setFeedback({ type: 'success', text: `Deleted form "${formTitle}".` });
      fetchForms();
    }
  };

  const selectedField = selectedFieldIdx !== null ? fields[selectedFieldIdx] : null;

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', flexWrap: 'wrap', gap: '0.75rem' }}>
        <div>
          <h2 style={{ fontSize: '1.3rem', fontWeight: 800, color: '#0F172A', margin: 0 }}>
            Visual Form Builder &amp; Enquiry Architecture
          </h2>
          <p style={{ fontSize: '0.82rem', color: '#64748B', margin: '2px 0 0 0' }}>
            Build no-code forms with validation, conditional field visibility, rate limits, and automated email alerts
          </p>
        </div>

        <div style={{ display: 'flex', gap: '0.5rem' }}>
          <Link href="/admin/submissions" className="admin-btn admin-btn-secondary">
            View Submissions CRM →
          </Link>
          <button onClick={openCreateForm} className="admin-btn admin-btn-primary">
            + Create New Form
          </button>
        </div>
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

      {/* Forms Inventory Table */}
      <div className="admin-table-container">
        <table className="admin-table">
          <thead>
            <tr>
              <th>Form Name</th>
              <th>Slug / Shortcode</th>
              <th>Fields</th>
              <th>Submissions</th>
              <th>Protection &amp; Rate</th>
              <th style={{ textAlign: 'right' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={6} style={{ textAlign: 'center', padding: '2rem', color: '#64748B' }}>Loading forms...</td></tr>
            ) : forms.length === 0 ? (
              <tr><td colSpan={6} style={{ textAlign: 'center', padding: '2rem', color: '#94A3B8' }}>No forms created yet. Click &quot;+ Create New Form&quot;.</td></tr>
            ) : (
              forms.map((f) => (
                <tr key={f.id}>
                  <td>
                    <div style={{ fontWeight: 700, color: '#0F172A' }}>{f.title}</div>
                    <div style={{ fontSize: '0.74rem', color: '#64748B' }}>{f.description || '—'}</div>
                  </td>
                  <td>
                    <code style={{ fontSize: '0.76rem', color: '#01358b' }}>[form slug=&quot;{f.slug}&quot;]</code>
                  </td>
                  <td>{f.fields?.length || 0} fields</td>
                  <td>
                    <Link href={`/admin/submissions?form=${f.slug}`} style={{ fontWeight: 700, color: '#01358b', textDecoration: 'none' }}>
                      {f.submissionsCount || 0} entries →
                    </Link>
                  </td>
                  <td style={{ fontSize: '0.76rem', color: '#475569' }}>
                    {f.isSpamProtected ? 'Spam Guard ON' : 'Open'} • {f.rateLimitPerHour}/hr
                  </td>
                  <td style={{ textAlign: 'right' }}>
                    <div style={{ display: 'inline-flex', gap: '0.4rem' }}>
                      <button onClick={() => openEditForm(f)} className="admin-btn admin-btn-secondary admin-btn-sm">
                        Edit Fields
                      </button>
                      <button onClick={() => handleDeleteForm(f.id, f.title)} className="admin-btn admin-btn-danger admin-btn-sm">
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

      {/* Form Builder Modal */}
      {isEditorOpen && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(15,23,42,0.6)', zIndex: 110, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '1rem' }}>
          <div style={{ backgroundColor: '#fff', borderRadius: 12, width: '100%', maxWidth: '1060px', maxHeight: '92vh', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
            <div style={{ padding: '1rem 1.25rem', borderBottom: '1px solid #E2E8F0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 800 }}>
                {editingId ? `Form Builder: ${title}` : 'New Visual Form'}
              </h3>
              <button type="button" onClick={() => setIsEditorOpen(false)} style={{ background: 'none', border: 'none', fontSize: '1.15rem', cursor: 'pointer', color: '#64748B' }}>✕</button>
            </div>

            <div style={{ padding: '0 1.25rem', borderBottom: '1px solid #E2E8F0', display: 'flex', gap: '1rem', backgroundColor: '#F8FAFC' }}>
              {[
                { key: 'fields', label: `Form Fields (${fields.length})` },
                { key: 'behavior', label: 'Behavior, Redirects & Alerts' },
                { key: 'preview', label: 'Interactive Preview' },
              ].map((t) => (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => setEditorTab(t.key as any)}
                  style={{
                    padding: '0.7rem 0.25rem',
                    border: 'none',
                    background: 'none',
                    borderBottom: editorTab === t.key ? '2px solid #01358b' : '2px solid transparent',
                    fontWeight: editorTab === t.key ? 800 : 600,
                    color: editorTab === t.key ? '#01358b' : '#64748B',
                    cursor: 'pointer',
                    fontSize: '0.84rem',
                  }}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <form onSubmit={handleSaveForm} style={{ flex: 1, overflowY: 'auto', padding: '1.25rem' }}>
              {editorTab === 'fields' && (
                <div style={{ display: 'grid', gridTemplateColumns: '210px 1fr 310px', gap: '1rem', alignItems: 'start' }}>
                  {/* Palette */}
                  <div style={{ border: '1px solid #E2E8F0', borderRadius: 8, padding: '0.75rem', backgroundColor: '#F8FAFC' }}>
                    <div style={{ fontSize: '0.74rem', fontWeight: 800, color: '#475569', textTransform: 'uppercase', marginBottom: '0.5rem' }}>
                      Add Field Type
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.3rem' }}>
                      {FIELD_TYPES.map((ft) => (
                        <button
                          key={ft}
                          type="button"
                          onClick={() => handleAddField(ft)}
                          className="admin-btn admin-btn-secondary admin-btn-sm"
                          style={{ justifyContent: 'flex-start', textTransform: 'capitalize' }}
                        >
                          + {ft.replace('_', ' ')}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Center Field List */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.65rem', marginBottom: '0.5rem' }}>
                      <div>
                        <label className="admin-label">Form Title *</label>
                        <input type="text" required value={title} onChange={(e) => setTitle(e.target.value)} className="admin-input" />
                      </div>
                      <div>
                        <label className="admin-label">Slug *</label>
                        <input type="text" required value={slug} onChange={(e) => setSlug(e.target.value)} className="admin-input" />
                      </div>
                    </div>

                    {fields.map((fld, idx) => (
                      <div
                        key={idx}
                        onClick={() => setSelectedFieldIdx(idx)}
                        style={{
                          padding: '0.65rem 0.85rem',
                          borderRadius: 8,
                          border: `2px solid ${selectedFieldIdx === idx ? '#01358b' : '#E2E8F0'}`,
                          backgroundColor: selectedFieldIdx === idx ? '#EFF6FF' : '#fff',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          cursor: 'pointer',
                        }}
                      >
                        <div>
                          <div style={{ fontWeight: 700, fontSize: '0.86rem', color: '#0F172A' }}>
                            {fld.label} {fld.isRequired && <span style={{ color: '#D32628' }}>*</span>}
                          </div>
                          <div style={{ fontSize: '0.73rem', color: '#64748B' }}>
                            Type: <code>{fld.fieldType}</code> • Width: <code>{fld.width || 'full'}</code> • Key: <code>{fld.name}</code>
                          </div>
                        </div>
                        <div style={{ display: 'flex', gap: '0.25rem' }} onClick={(e) => e.stopPropagation()}>
                          <button type="button" onClick={() => moveField(idx, -1)} disabled={idx === 0} className="admin-btn admin-btn-secondary admin-btn-sm">▲</button>
                          <button type="button" onClick={() => moveField(idx, 1)} disabled={idx === fields.length - 1} className="admin-btn admin-btn-secondary admin-btn-sm">▼</button>
                          <button
                            type="button"
                            onClick={() => {
                              setFields((prev) => prev.filter((_, i) => i !== idx));
                              setSelectedFieldIdx(null);
                            }}
                            className="admin-btn admin-btn-danger admin-btn-sm"
                          >
                            ✕
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Right Inspector */}
                  <div style={{ border: '1px solid #E2E8F0', borderRadius: 8, padding: '0.85rem', backgroundColor: '#F8FAFC' }}>
                    {selectedField ? (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
                        <h4 style={{ margin: 0, fontSize: '0.88rem', fontWeight: 800 }}>Field Settings</h4>
                        <div>
                          <label className="admin-label">Label</label>
                          <input type="text" value={selectedField.label} onChange={(e) => updateSelectedField({ label: e.target.value })} className="admin-input" />
                        </div>
                        <div>
                          <label className="admin-label">Field Name Key</label>
                          <input type="text" value={selectedField.name} onChange={(e) => updateSelectedField({ name: e.target.value })} className="admin-input" />
                        </div>
                        <div>
                          <label className="admin-label">Placeholder / Content</label>
                          <input type="text" value={selectedField.placeholder || ''} onChange={(e) => updateSelectedField({ placeholder: e.target.value })} className="admin-input" />
                        </div>
                        <div>
                          <label className="admin-label">Help Text</label>
                          <input type="text" value={selectedField.helpText || ''} onChange={(e) => updateSelectedField({ helpText: e.target.value })} className="admin-input" />
                        </div>
                        <div>
                          <label className="admin-label">Column Width</label>
                          <select value={selectedField.width || 'full'} onChange={(e) => updateSelectedField({ width: e.target.value as any })} className="admin-select">
                            <option value="full">Full Row (100%)</option>
                            <option value="half">Half Row (50%)</option>
                            <option value="third">One-Third (33%)</option>
                          </select>
                        </div>
                        {['select', 'multi_select', 'radio'].includes(selectedField.fieldType) && (
                          <div>
                            <label className="admin-label">Options (One per line)</label>
                            <textarea
                              rows={3}
                              value={(selectedField.options || []).join('\n')}
                              onChange={(e) => updateSelectedField({ options: e.target.value.split('\n').filter(Boolean) })}
                              className="admin-input"
                            />
                          </div>
                        )}
                        <div>
                          <label className="admin-label">Validation Pattern (Regex optional)</label>
                          <input
                            type="text"
                            placeholder="e.g. ^[0-9]{10}$"
                            value={selectedField.validation?.pattern || ''}
                            onChange={(e) => updateSelectedField({ validation: { ...selectedField.validation, pattern: e.target.value } })}
                            className="admin-input"
                          />
                        </div>
                        <div>
                          <label className="admin-label">Conditional Field Key (optional)</label>
                          <input
                            type="text"
                            placeholder="Show when field = value"
                            value={selectedField.conditional?.field || ''}
                            onChange={(e) =>
                              updateSelectedField({
                                conditional: e.target.value
                                  ? { field: e.target.value, operator: 'equals', value: selectedField.conditional?.value || '' }
                                  : null,
                              })
                            }
                            className="admin-input"
                          />
                          {selectedField.conditional?.field && (
                            <input
                              type="text"
                              placeholder="Expected value..."
                              value={selectedField.conditional?.value || ''}
                              onChange={(e) =>
                                updateSelectedField({
                                  conditional: { ...selectedField.conditional!, value: e.target.value },
                                })
                              }
                              className="admin-input"
                              style={{ marginTop: 4 }}
                            />
                          )}
                        </div>
                        <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.8rem', fontWeight: 600 }}>
                          <input
                            type="checkbox"
                            checked={Boolean(selectedField.isRequired)}
                            onChange={(e) => updateSelectedField({ isRequired: e.target.checked })}
                          />
                          Required Field
                        </label>
                      </div>
                    ) : (
                      <p style={{ margin: 0, fontSize: '0.8rem', color: '#64748B' }}>Select a field in the center list to configure validation, width &amp; conditionals.</p>
                    )}
                  </div>
                </div>
              )}

              {editorTab === 'behavior' && (
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div>
                    <label className="admin-label">Submit Button Text</label>
                    <input type="text" value={submitButtonText} onChange={(e) => setSubmitButtonText(e.target.value)} className="admin-input" />
                  </div>
                  <div>
                    <label className="admin-label">Redirect URL After Submission (optional)</label>
                    <input type="text" value={redirectUrl} onChange={(e) => setRedirectUrl(e.target.value)} placeholder="/thank-you" className="admin-input" />
                  </div>
                  <div style={{ gridColumn: '1 / -1' }}>
                    <label className="admin-label">Success Message</label>
                    <textarea rows={2} value={successMessage} onChange={(e) => setSuccessMessage(e.target.value)} className="admin-input" />
                  </div>
                  <div>
                    <label className="admin-label">Admin Notification Recipients (comma-separated)</label>
                    <input type="text" value={notifyEmails} onChange={(e) => setNotifyEmails(e.target.value)} className="admin-input" />
                  </div>
                  <div>
                    <label className="admin-label">Rate Limit (Max Submissions / IP / Hour)</label>
                    <input type="number" min={1} max={1000} value={rateLimitPerHour} onChange={(e) => setRateLimitPerHour(Number(e.target.value))} className="admin-input" />
                  </div>
                  <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.84rem', fontWeight: 600 }}>
                    <input type="checkbox" checked={notifyAdmin} onChange={(e) => setNotifyAdmin(e.target.checked)} />
                    Send Email Alert to Administrators
                  </label>
                  <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.84rem', fontWeight: 600 }}>
                    <input type="checkbox" checked={notifyVisitor} onChange={(e) => setNotifyVisitor(e.target.checked)} />
                    Send Visitor Confirmation Receipt
                  </label>
                  <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.84rem', fontWeight: 600 }}>
                    <input type="checkbox" checked={isSpamProtected} onChange={(e) => setIsSpamProtected(e.target.checked)} />
                    Enable Honeypot &amp; Duplicate Submission Protection
                  </label>
                </div>
              )}

              {editorTab === 'preview' && (
                <div style={{ maxWidth: '680px', margin: '0 auto' }}>
                  <DynamicFormRenderer
                    formSlug={slug || 'preview'}
                    previewOnly
                    initialSchema={{
                      title,
                      slug: slug || 'preview',
                      description,
                      submitButtonText,
                      successMessage,
                      redirectUrl,
                      isSpamProtected,
                      fields,
                    }}
                  />
                </div>
              )}

              <div style={{ marginTop: '1.25rem', paddingTop: '1rem', borderTop: '1px solid #E2E8F0', display: 'flex', justifyContent: 'flex-end', gap: '0.6rem' }}>
                <button type="button" onClick={() => setIsEditorOpen(false)} className="admin-btn admin-btn-secondary">Cancel</button>
                <button type="submit" disabled={saving} className="admin-btn admin-btn-primary">
                  {saving ? 'Saving Form...' : 'Save & Publish Form'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
