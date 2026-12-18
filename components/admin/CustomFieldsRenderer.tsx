'use client';

import React, { useEffect, useState } from 'react';
import { adminFetch } from '@/lib/adminApi';

interface FieldDef {
  id: string;
  label: string;
  key: string;
  fieldType: string;
  placeholder?: string | null;
  defaultValue?: string | null;
  isRequired: boolean;
  options: string[];
  conditional?: { field: string; operator: string; value: string } | null;
}

interface FieldGroup {
  id: string;
  name: string;
  entityType: string;
  conditionField?: string | null;
  conditionOperator?: string | null;
  conditionValue?: string | null;
  isActive: boolean;
  fields: FieldDef[];
}

interface Props {
  entityType: 'page' | 'post' | 'product' | 'event' | 'author' | 'category';
  values: Record<string, any>;
  onChange: (nextValues: Record<string, any>) => void;
  contextData?: Record<string, any>;
}

function evaluateCondition(
  fieldName: string | null | undefined,
  operator: string | null | undefined,
  expected: string | null | undefined,
  allData: Record<string, any>
): boolean {
  if (!fieldName) return true;
  const actual = String(allData[fieldName] ?? '').toLowerCase();
  const target = String(expected ?? '').toLowerCase();
  if (operator === 'not_equals') return actual !== target;
  if (operator === 'contains') return actual.includes(target);
  return actual === target;
}

export default function CustomFieldsRenderer({
  entityType,
  values,
  onChange,
  contextData = {},
}: Props) {
  const [groups, setGroups] = useState<FieldGroup[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    adminFetch(`/api/custom-fields/?entityType=${entityType}`)
      .then((res) => (res.ok ? res.json() : { groups: [] }))
      .then((d) => {
        if (active) setGroups((d.groups || []).filter((g: FieldGroup) => g.isActive));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [entityType]);

  const combinedContext = { ...values, ...contextData };

  const visibleGroups = groups.filter((g) =>
    evaluateCondition(g.conditionField, g.conditionOperator, g.conditionValue, combinedContext)
  );

  if (loading || visibleGroups.length === 0) return null;

  const setVal = (key: string, val: any) => {
    onChange({ ...values, [key]: val });
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginTop: '1rem' }}>
      {visibleGroups.map((group) => (
        <div
          key={group.id}
          style={{
            border: '1px solid #E2E8F0',
            borderRadius: 10,
            padding: '1rem',
            backgroundColor: '#F8FAFC',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
            <h4 style={{ margin: 0, fontSize: '0.88rem', fontWeight: 800, color: '#0F172A' }}>
              Dynamic Fields: {group.name}
            </h4>
            {group.conditionField && (
              <span style={{ fontSize: '0.7rem', color: '#1D4ED8', backgroundColor: '#DBEAFE', padding: '2px 8px', borderRadius: 999, fontWeight: 600 }}>
                Shown when {group.conditionField} = {group.conditionValue}
              </span>
            )}
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '0.85rem' }}>
            {group.fields.map((field) => {
              if (
                field.conditional &&
                !evaluateCondition(
                  field.conditional.field,
                  field.conditional.operator,
                  field.conditional.value,
                  combinedContext
                )
              ) {
                return null;
              }

              const currentVal = values[field.key] ?? field.defaultValue ?? '';

              if (field.fieldType === 'checkbox') {
                return (
                  <label key={field.id} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.82rem', fontWeight: 600, color: '#1E293B', gridColumn: '1 / -1' }}>
                    <input
                      type="checkbox"
                      checked={Boolean(currentVal)}
                      onChange={(e) => setVal(field.key, e.target.checked)}
                    />
                    {field.label} {field.isRequired && <span style={{ color: '#D32628' }}>*</span>}
                  </label>
                );
              }

              if (field.fieldType === 'repeater') {
                const rows: string[] = Array.isArray(currentVal) ? currentVal : [];
                return (
                  <div key={field.id} style={{ gridColumn: '1 / -1' }}>
                    <label className="admin-label">
                      {field.label} {field.isRequired && <span style={{ color: '#D32628' }}>*</span>}
                    </label>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                      {rows.map((rowVal, idx) => (
                        <div key={idx} style={{ display: 'flex', gap: '0.4rem' }}>
                          <input
                            type="text"
                            value={rowVal}
                            onChange={(e) => {
                              const next = [...rows];
                              next[idx] = e.target.value;
                              setVal(field.key, next);
                            }}
                            className="admin-input"
                          />
                          <button
                            type="button"
                            onClick={() => setVal(field.key, rows.filter((_, i) => i !== idx))}
                            className="admin-btn admin-btn-danger admin-btn-sm"
                          >
                            ✕
                          </button>
                        </div>
                      ))}
                      <button
                        type="button"
                        onClick={() => setVal(field.key, [...rows, ''])}
                        className="admin-btn admin-btn-secondary admin-btn-sm"
                        style={{ width: 'fit-content' }}
                      >
                        + Add {field.label} Item
                      </button>
                    </div>
                  </div>
                );
              }

              if (field.fieldType === 'select' || field.fieldType === 'radio') {
                return (
                  <div key={field.id}>
                    <label className="admin-label">
                      {field.label} {field.isRequired && <span style={{ color: '#D32628' }}>*</span>}
                    </label>
                    <select
                      value={String(currentVal)}
                      required={field.isRequired}
                      onChange={(e) => setVal(field.key, e.target.value)}
                      className="admin-select"
                    >
                      <option value="">-- Select --</option>
                      {(field.options || []).map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  </div>
                );
              }

              if (field.fieldType === 'multi_select') {
                const selected: string[] = Array.isArray(currentVal) ? currentVal : [];
                return (
                  <div key={field.id} style={{ gridColumn: '1 / -1' }}>
                    <label className="admin-label">{field.label}</label>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                      {(field.options || []).map((opt) => (
                        <label key={opt} style={{ fontSize: '0.78rem', display: 'flex', alignItems: 'center', gap: 4 }}>
                          <input
                            type="checkbox"
                            checked={selected.includes(opt)}
                            onChange={(e) => {
                              setVal(
                                field.key,
                                e.target.checked ? [...selected, opt] : selected.filter((x) => x !== opt)
                              );
                            }}
                          />
                          {opt}
                        </label>
                      ))}
                    </div>
                  </div>
                );
              }

              if (['textarea', 'rich_text', 'wysiwyg', 'gallery'].includes(field.fieldType)) {
                return (
                  <div key={field.id} style={{ gridColumn: '1 / -1' }}>
                    <label className="admin-label">
                      {field.label} {field.isRequired && <span style={{ color: '#D32628' }}>*</span>}
                    </label>
                    <textarea
                      rows={3}
                      required={field.isRequired}
                      placeholder={
                        field.fieldType === 'gallery'
                          ? 'One media URL per line...'
                          : field.placeholder || ''
                      }
                      value={
                        Array.isArray(currentVal) ? currentVal.join('\n') : String(currentVal)
                      }
                      onChange={(e) =>
                        setVal(
                          field.key,
                          field.fieldType === 'gallery'
                            ? e.target.value.split('\n').filter(Boolean)
                            : e.target.value
                        )
                      }
                      className="admin-input"
                    />
                  </div>
                );
              }

              const inputType =
                field.fieldType === 'datetime'
                  ? 'datetime-local'
                  : ['number', 'date', 'time', 'url', 'email'].includes(field.fieldType)
                    ? field.fieldType
                    : 'text';

              return (
                <div key={field.id}>
                  <label className="admin-label">
                    {field.label} {field.isRequired && <span style={{ color: '#D32628' }}>*</span>}
                  </label>
                  <input
                    type={inputType}
                    required={field.isRequired}
                    placeholder={field.placeholder || ''}
                    value={String(currentVal)}
                    onChange={(e) => setVal(field.key, e.target.value)}
                    className="admin-input"
                  />
                </div>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}
