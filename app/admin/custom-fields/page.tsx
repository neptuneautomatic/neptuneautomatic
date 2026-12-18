'use client';

import React, { useEffect, useState } from 'react';
import { adminFetch } from '@/lib/adminApi';

const FIELD_TYPES = [
  'text', 'textarea', 'rich_text', 'wysiwyg', 'number', 'date', 'time', 'datetime',
  'url', 'email', 'image', 'gallery', 'file', 'select', 'multi_select',
  'checkbox', 'radio', 'repeater', 'relationship',
];

export default function AdminCustomFieldsPage() {
  const [groups, setGroups] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [entityFilter, setEntityFilter] = useState('all');
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Create Group Form
  const [groupName, setGroupName] = useState('');
  const [groupEntity, setGroupEntity] = useState('event');
  const [condField, setCondField] = useState('');
  const [condOperator, setCondOperator] = useState('equals');
  const [condValue, setCondValue] = useState('');

  // Create Field Form
  const [activeGroupId, setActiveGroupId] = useState<string | null>(null);
  const [fieldLabel, setFieldLabel] = useState('');
  const [fieldKey, setFieldKey] = useState('');
  const [fieldType, setFieldType] = useState('text');
  const [fieldPlaceholder, setFieldPlaceholder] = useState('');
  const [fieldOptions, setFieldOptions] = useState('');
  const [fieldRequired, setFieldRequired] = useState(false);

  const fetchGroups = async () => {
    try {
      setLoading(true);
      const res = await adminFetch(`/api/custom-fields/?entityType=${entityFilter}`);
      if (res.ok) {
        const d = await res.json();
        setGroups(d.groups || []);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchGroups();
  }, [entityFilter]);

  const handleCreateGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!groupName.trim()) return;
    setFeedback(null);
    const res = await adminFetch('/api/custom-fields/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'create_group',
        name: groupName.trim(),
        entityType: groupEntity,
        conditionField: condField.trim() || null,
        conditionOperator: condField.trim() ? condOperator : null,
        conditionValue: condField.trim() ? condValue.trim() : null,
      }),
    });
    const d = await res.json();
    if (res.ok) {
      setGroupName('');
      setCondField('');
      setCondValue('');
      setFeedback({ type: 'success', text: `Created field group "${d.group.name}".` });
      fetchGroups();
    } else {
      setFeedback({ type: 'error', text: d.error || 'Failed to create group.' });
    }
  };

  const handleAddField = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeGroupId || !fieldLabel.trim()) return;
    const res = await adminFetch('/api/custom-fields/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'create_field',
        groupId: activeGroupId,
        label: fieldLabel.trim(),
        key: fieldKey.trim() || undefined,
        fieldType,
        placeholder: fieldPlaceholder.trim() || undefined,
        isRequired: fieldRequired,
        options: fieldOptions
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
      }),
    });
    const d = await res.json();
    if (res.ok) {
      setFieldLabel('');
      setFieldKey('');
      setFieldPlaceholder('');
      setFieldOptions('');
      setFieldRequired(false);
      setActiveGroupId(null);
      setFeedback({ type: 'success', text: `Added field "${d.field.label}".` });
      fetchGroups();
    } else {
      setFeedback({ type: 'error', text: d.error || 'Failed to add field.' });
    }
  };

  const moveField = async (group: any, index: number, dir: -1 | 1) => {
    const fields = [...group.fields];
    const swapIdx = index + dir;
    if (swapIdx < 0 || swapIdx >= fields.length) return;
    [fields[index], fields[swapIdx]] = [fields[swapIdx], fields[index]];
    await adminFetch('/api/custom-fields/', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'reorder_fields', orderIds: fields.map((f) => f.id) }),
    });
    fetchGroups();
  };

  const deleteGroup = async (id: string) => {
    if (!confirm('Delete this custom field group and all its field definitions?')) return;
    await adminFetch(`/api/custom-fields/?groupId=${id}`, { method: 'DELETE' });
    fetchGroups();
  };

  const deleteField = async (id: string) => {
    if (!confirm('Delete this custom field?')) return;
    await adminFetch(`/api/custom-fields/?fieldId=${id}`, { method: 'DELETE' });
    fetchGroups();
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem', flexWrap: 'wrap', gap: '0.75rem' }}>
        <div>
          <h2 style={{ fontSize: '1.3rem', fontWeight: 800, color: '#0F172A', margin: 0 }}>
            Universal Dynamic Content Fields (ACF-Level)
          </h2>
          <p style={{ fontSize: '0.82rem', color: '#64748B', margin: '2px 0 0 0' }}>
            Define reusable typed field groups (Repeaters, Galleries, Selectors, WYSIWYG) with conditional visibility rules across Events, Products, Blogs, Pages &amp; Authors
          </p>
        </div>

        <select value={entityFilter} onChange={(e) => setEntityFilter(e.target.value)} className="admin-select" style={{ width: 'auto' }}>
          <option value="all">All Content Types</option>
          <option value="product">Products</option>
          <option value="event">Events</option>
          <option value="post">Blog Posts</option>
          <option value="page">Pages</option>
          <option value="author">Authors</option>
          <option value="category">Categories</option>
        </select>
      </div>

      {feedback && (
        <div
          style={{
            padding: '0.7rem 1rem',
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

      {/* Create Group Panel */}
      <form onSubmit={handleCreateGroup} className="admin-card" style={{ padding: '1.15rem', marginBottom: '1.5rem' }}>
        <h3 style={{ margin: '0 0 0.75rem 0', fontSize: '0.95rem', fontWeight: 800, color: '#0F172A' }}>
          + Create Custom Field Group
        </h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '0.65rem', alignItems: 'end' }}>
          <div>
            <label className="admin-label">Group Name *</label>
            <input type="text" required value={groupName} onChange={(e) => setGroupName(e.target.value)} placeholder="e.g. Exhibition Details" className="admin-input" />
          </div>
          <div>
            <label className="admin-label">Target Content Type *</label>
            <select value={groupEntity} onChange={(e) => setGroupEntity(e.target.value)} className="admin-select">
              <option value="event">Events</option>
              <option value="product">Products</option>
              <option value="post">Blog Posts</option>
              <option value="page">Pages</option>
              <option value="author">Authors</option>
              <option value="category">Categories</option>
            </select>
          </div>
          <div>
            <label className="admin-label">Conditional Field (Optional)</label>
            <input type="text" value={condField} onChange={(e) => setCondField(e.target.value)} placeholder="e.g. eventType" className="admin-input" />
          </div>
          <div>
            <label className="admin-label">Operator</label>
            <select value={condOperator} onChange={(e) => setCondOperator(e.target.value)} className="admin-select">
              <option value="equals">Equals</option>
              <option value="not_equals">Not Equals</option>
              <option value="contains">Contains</option>
            </select>
          </div>
          <div>
            <label className="admin-label">Expected Value</label>
            <input type="text" value={condValue} onChange={(e) => setCondValue(e.target.value)} placeholder="e.g. exhibition" className="admin-input" />
          </div>
          <button type="submit" className="admin-btn admin-btn-primary">Create Group</button>
        </div>
      </form>

      {/* Existing Groups List */}
      {loading ? (
        <div className="admin-card" style={{ padding: '2rem', textAlign: 'center', color: '#64748B' }}>Loading field definitions...</div>
      ) : groups.length === 0 ? (
        <div className="admin-card" style={{ padding: '2.5rem', textAlign: 'center', color: '#64748B' }}>
          No custom field groups configured yet. Create one above (for example: &quot;Exhibition Details&quot; shown when <code>eventType = exhibition</code>).
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {groups.map((g) => (
            <div key={g.id} className="admin-card" style={{ padding: '1.15rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.85rem', flexWrap: 'wrap', gap: '0.5rem' }}>
                <div>
                  <span style={{ fontWeight: 800, fontSize: '1rem', color: '#0F172A', marginRight: 8 }}>{g.name}</span>
                  <span style={{ fontSize: '0.72rem', fontWeight: 700, backgroundColor: '#EFF6FF', color: '#1D4ED8', padding: '2px 8px', borderRadius: 999 }}>
                    {g.entityType.toUpperCase()}
                  </span>
                  {g.conditionField && (
                    <span style={{ marginLeft: 8, fontSize: '0.74rem', color: '#0369A1' }}>
                      Rule: <code>{g.conditionField}</code> {g.conditionOperator} &quot;{g.conditionValue}&quot;
                    </span>
                  )}
                </div>

                <div style={{ display: 'flex', gap: '0.45rem' }}>
                  <button
                    type="button"
                    onClick={() => setActiveGroupId(activeGroupId === g.id ? null : g.id)}
                    className="admin-btn admin-btn-secondary admin-btn-sm"
                  >
                    + Add Field
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteGroup(g.id)}
                    className="admin-btn admin-btn-danger admin-btn-sm"
                  >
                    Delete Group
                  </button>
                </div>
              </div>

              {activeGroupId === g.id && (
                <form onSubmit={handleAddField} style={{ backgroundColor: '#F8FAFC', border: '1px solid #CBD5E1', borderRadius: 8, padding: '0.85rem', marginBottom: '0.85rem', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '0.6rem', alignItems: 'end' }}>
                  <div>
                    <label className="admin-label">Field Label *</label>
                    <input type="text" required value={fieldLabel} onChange={(e) => setFieldLabel(e.target.value)} placeholder="e.g. Pavilion Hall" className="admin-input" />
                  </div>
                  <div>
                    <label className="admin-label">Field Key (auto)</label>
                    <input type="text" value={fieldKey} onChange={(e) => setFieldKey(e.target.value)} placeholder="pavilion_hall" className="admin-input" />
                  </div>
                  <div>
                    <label className="admin-label">Field Type</label>
                    <select value={fieldType} onChange={(e) => setFieldType(e.target.value)} className="admin-select">
                      {FIELD_TYPES.map((ft) => (
                        <option key={ft} value={ft}>{ft}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="admin-label">Options (comma-sep)</label>
                    <input type="text" value={fieldOptions} onChange={(e) => setFieldOptions(e.target.value)} placeholder="Hall 1, Hall 2" className="admin-input" />
                  </div>
                  <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.8rem', fontWeight: 600 }}>
                    <input type="checkbox" checked={fieldRequired} onChange={(e) => setFieldRequired(e.target.checked)} />
                    Required
                  </label>
                  <button type="submit" className="admin-btn admin-btn-primary admin-btn-sm">Save Field</button>
                </form>
              )}

              {g.fields.length === 0 ? (
                <p style={{ margin: 0, fontSize: '0.8rem', color: '#94A3B8' }}>No fields defined in this group yet.</p>
              ) : (
                <div className="admin-table-container">
                  <table className="admin-table" style={{ fontSize: '0.8rem' }}>
                    <thead>
                      <tr>
                        <th>Order</th>
                        <th>Label</th>
                        <th>Key Variable</th>
                        <th>Type</th>
                        <th>Variables &amp; Options Preview</th>
                        <th>Required</th>
                        <th style={{ textAlign: 'right' }}>Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {g.fields.map((f: any, idx: number) => {
                        let parsedOpts: any = null;
                        try {
                          if (f.optionsJson) parsedOpts = JSON.parse(f.optionsJson);
                        } catch {
                          parsedOpts = f.optionsJson;
                        }
                        return (
                          <tr key={f.id}>
                            <td>
                              <button type="button" onClick={() => moveField(g, idx, -1)} disabled={idx === 0} style={{ border: 'none', background: 'none', cursor: 'pointer' }}>▲</button>
                              <button type="button" onClick={() => moveField(g, idx, 1)} disabled={idx === g.fields.length - 1} style={{ border: 'none', background: 'none', cursor: 'pointer' }}>▼</button>
                            </td>
                            <td style={{ fontWeight: 700 }}>{f.label}</td>
                            <td><code>{f.key}</code></td>
                            <td><span style={{ backgroundColor: '#EFF6FF', color: '#01358b', fontWeight: 700, padding: '2px 7px', borderRadius: 4 }}>{f.fieldType}</span></td>
                            <td>
                              <div className="var-chips-wrap">
                                {f.placeholder && <span className="var-chip"><strong>placeholder:</strong> {f.placeholder}</span>}
                                {f.defaultValue && <span className="var-chip"><strong>default:</strong> {f.defaultValue}</span>}
                                {parsedOpts && (
                                  <span className="var-chip">
                                    <strong>options:</strong> {Array.isArray(parsedOpts) ? parsedOpts.join(', ') : String(parsedOpts)}
                                  </span>
                                )}
                                {!f.placeholder && !f.defaultValue && !parsedOpts && (
                                  <span style={{ color: '#94A3B8', fontSize: '0.74rem' }}>No extra config</span>
                                )}
                              </div>
                            </td>
                            <td>{f.isRequired ? 'Yes' : 'No'}</td>
                            <td style={{ textAlign: 'right' }}>
                              <button type="button" onClick={() => deleteField(f.id)} className="admin-btn admin-btn-danger admin-btn-sm">Delete</button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
