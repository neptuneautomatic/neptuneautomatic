'use client';

import React, { useEffect, useState } from 'react';
import { sanitizeCmsHtml } from '@/lib/security/sanitizeHtml';

export interface FormFieldConfig {
  id?: string;
  label: string;
  name: string;
  fieldType: string;
  placeholder?: string;
  helpText?: string;
  defaultValue?: string;
  cssClass?: string;
  width?: 'full' | 'half' | 'third';
  isRequired?: boolean;
  options?: string[];
  validation?: { minLength?: number; maxLength?: number; pattern?: string };
  conditional?: { field: string; operator: string; value: string } | null;
}

export interface DynamicFormSchema {
  id?: string;
  title: string;
  slug: string;
  description?: string | null;
  submitButtonText: string;
  successMessage: string;
  redirectUrl?: string | null;
  isSpamProtected?: boolean;
  fields: FormFieldConfig[];
}

export default function DynamicFormRenderer({
  formSlug,
  initialSchema,
  previewOnly = false,
}: {
  formSlug: string;
  initialSchema?: DynamicFormSchema | null;
  previewOnly?: boolean;
}) {
  const [schema, setSchema] = useState<DynamicFormSchema | null>(initialSchema || null);
  const [values, setValues] = useState<Record<string, any>>({});
  const [honeypot, setHoneypot] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (initialSchema) {
      setSchema(initialSchema);
      return;
    }
    fetch(`/api/forms/?publicSlug=${encodeURIComponent(formSlug)}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((d) => {
        if (d?.form) {
          setSchema(d.form);
          const defaults: Record<string, any> = {};
          for (const f of d.form.fields || []) {
            if (f.defaultValue) defaults[f.name] = f.defaultValue;
          }
          setValues(defaults);
        }
      })
      .catch(() => {});
  }, [formSlug, initialSchema]);

  if (!schema) {
    return (
      <div style={{ padding: '1.25rem', border: '1px solid #E2E8F0', borderRadius: 10, color: '#64748B', fontSize: '0.85rem' }}>
        Loading form <code>{formSlug}</code>...
      </div>
    );
  }

  const shouldShowField = (f: FormFieldConfig) => {
    if (!f.conditional?.field) return true;
    const actual = String(values[f.conditional.field] ?? '').toLowerCase();
    const expected = String(f.conditional.value ?? '').toLowerCase();
    if (f.conditional.operator === 'not_equals') return actual !== expected;
    if (f.conditional.operator === 'contains') return actual.includes(expected);
    return actual === expected;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (previewOnly) {
      setSuccessMsg(schema.successMessage || 'Preview submission validated.');
      return;
    }
    setSubmitting(true);
    setErrorMsg('');
    setSuccessMsg('');

    try {
      const res = await fetch('/api/forms/submit/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          formSlug: schema.slug,
          website_hp: honeypot,
          sourcePage: typeof window !== 'undefined' ? window.location.pathname : '/',
          data: values,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setErrorMsg(json.error || 'Submission failed.');
      } else {
        setSuccessMsg(json.message || schema.successMessage);
        setValues({});
        if (json.redirectUrl && typeof window !== 'undefined') {
          setTimeout(() => {
            window.location.href = json.redirectUrl;
          }, 900);
        }
      }
    } catch {
      setErrorMsg('Network error submitting form.');
    } finally {
      setSubmitting(false);
    }
  };

  const widthToColSpan = (w?: string) => (w === 'half' ? 'span 6' : w === 'third' ? 'span 4' : 'span 12');

  return (
    <div style={{ backgroundColor: '#fff', border: '1px solid #E2E8F0', borderRadius: 12, padding: '1.5rem' }}>
      <h3 style={{ margin: '0 0 0.35rem 0', fontSize: '1.2rem', fontWeight: 800, color: '#0F172A' }}>
        {schema.title}
      </h3>
      {schema.description && (
        <p style={{ margin: '0 0 1rem 0', fontSize: '0.88rem', color: '#000000' }}>{schema.description}</p>
      )}

      {successMsg && (
        <div style={{ padding: '0.85rem 1rem', borderRadius: 8, backgroundColor: '#DCFCE7', color: '#166534', fontWeight: 600, fontSize: '0.88rem', marginBottom: '1rem' }}>
          {successMsg}
        </div>
      )}
      {errorMsg && (
        <div style={{ padding: '0.85rem 1rem', borderRadius: 8, backgroundColor: '#FEE2E2', color: '#991B1B', fontWeight: 600, fontSize: '0.88rem', marginBottom: '1rem' }}>
          {errorMsg}
        </div>
      )}

      <form onSubmit={handleSubmit} data-form={schema.slug} style={{ display: 'grid', gridTemplateColumns: 'repeat(12, 1fr)', gap: '0.85rem' }}>
        {/* Honeypot anti-spam trap */}
        <input
          type="text"
          tabIndex={-1}
          autoComplete="off"
          value={honeypot}
          onChange={(e) => setHoneypot(e.target.value)}
          style={{ position: 'absolute', left: '-9999px', opacity: 0, height: 0, width: 0 }}
          aria-hidden="true"
        />

        {schema.fields.map((field, idx) => {
          if (!shouldShowField(field)) return null;
          if (field.fieldType === 'submit') return null;

          if (field.fieldType === 'hidden') {
            return <input key={idx} type="hidden" name={field.name} value={values[field.name] ?? field.defaultValue ?? ''} />;
          }

          if (field.fieldType === 'html') {
            return (
              <div
                key={idx}
                className={field.cssClass}
                style={{ gridColumn: widthToColSpan(field.width), fontSize: '0.85rem', color: '#334155' }}
                dangerouslySetInnerHTML={{ __html: sanitizeCmsHtml(field.defaultValue || field.label) }}
              />
            );
          }

          if (field.fieldType === 'consent' || field.fieldType === 'checkbox') {
            return (
              <div key={idx} className={field.cssClass} style={{ gridColumn: widthToColSpan(field.width) }}>
                <label style={{ display: 'flex', alignItems: 'flex-start', gap: 8, fontSize: '0.84rem', color: '#1E293B', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    required={field.isRequired}
                    checked={Boolean(values[field.name])}
                    onChange={(e) => setValues((p) => ({ ...p, [field.name]: e.target.checked }))}
                  />
                  <span>
                    {field.label} {field.isRequired && <span style={{ color: '#D32628' }}>*</span>}
                  </span>
                </label>
                {field.helpText && <div style={{ fontSize: '0.73rem', color: '#64748B', marginTop: 2 }}>{field.helpText}</div>}
              </div>
            );
          }

          const val = values[field.name] ?? '';

          return (
            <div key={idx} className={field.cssClass} style={{ gridColumn: widthToColSpan(field.width) }}>
              <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#334155', marginBottom: 4 }}>
                {field.label} {field.isRequired && <span style={{ color: '#D32628' }}>*</span>}
              </label>

              {field.fieldType === 'textarea' ? (
                <textarea
                  rows={3}
                  required={field.isRequired}
                  placeholder={field.placeholder || ''}
                  value={val}
                  minLength={field.validation?.minLength}
                  maxLength={field.validation?.maxLength}
                  onChange={(e) => setValues((p) => ({ ...p, [field.name]: e.target.value }))}
                  style={{ width: '100%', padding: '0.6rem 0.75rem', borderRadius: 6, border: '1px solid #CBD5E1', fontSize: '0.88rem' }}
                />
              ) : field.fieldType === 'select' ? (
                <select
                  required={field.isRequired}
                  value={val}
                  onChange={(e) => setValues((p) => ({ ...p, [field.name]: e.target.value }))}
                  style={{ width: '100%', padding: '0.6rem 0.75rem', borderRadius: 6, border: '1px solid #CBD5E1', fontSize: '0.88rem' }}
                >
                  <option value="">-- Select --</option>
                  {(field.options || []).map((opt) => (
                    <option key={opt} value={opt}>{opt}</option>
                  ))}
                </select>
              ) : field.fieldType === 'multi_select' ? (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.6rem', padding: '0.4rem 0' }}>
                  {(field.options || []).map((opt) => {
                    const arr: string[] = Array.isArray(val) ? val : [];
                    return (
                      <label key={opt} style={{ fontSize: '0.82rem', display: 'flex', alignItems: 'center', gap: 4 }}>
                        <input
                          type="checkbox"
                          checked={arr.includes(opt)}
                          onChange={(e) =>
                            setValues((p) => ({
                              ...p,
                              [field.name]: e.target.checked ? [...arr, opt] : arr.filter((x) => x !== opt),
                            }))
                          }
                        />
                        {opt}
                      </label>
                    );
                  })}
                </div>
              ) : field.fieldType === 'radio' ? (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', padding: '0.35rem 0' }}>
                  {(field.options || []).map((opt) => (
                    <label key={opt} style={{ fontSize: '0.83rem', display: 'flex', alignItems: 'center', gap: 4 }}>
                      <input
                        type="radio"
                        name={field.name}
                        required={field.isRequired}
                        checked={val === opt}
                        onChange={() => setValues((p) => ({ ...p, [field.name]: opt }))}
                      />
                      {opt}
                    </label>
                  ))}
                </div>
              ) : (
                <input
                  type={field.fieldType === 'phone' ? 'tel' : field.fieldType === 'file' ? 'file' : field.fieldType}
                  required={field.isRequired}
                  placeholder={field.placeholder || ''}
                  value={field.fieldType === 'file' ? undefined : val}
                  minLength={field.validation?.minLength}
                  maxLength={field.validation?.maxLength}
                  pattern={field.validation?.pattern || undefined}
                  onChange={(e) =>
                    setValues((p) => ({
                      ...p,
                      [field.name]:
                        field.fieldType === 'file'
                          ? (e.target.files?.[0]?.name || '')
                          : e.target.value,
                    }))
                  }
                  style={{ width: '100%', padding: '0.6rem 0.75rem', borderRadius: 6, border: '1px solid #CBD5E1', fontSize: '0.88rem' }}
                />
              )}

              {field.helpText && <div style={{ fontSize: '0.73rem', color: '#64748B', marginTop: 3 }}>{field.helpText}</div>}
            </div>
          );
        })}

        <div style={{ gridColumn: 'span 12', marginTop: '0.25rem' }}>
          <button
            type="submit"
            disabled={submitting}
            style={{
              backgroundColor: '#01358b',
              color: '#fff',
              border: 'none',
              borderRadius: 8,
              padding: '0.75rem 1.5rem',
              fontWeight: 700,
              fontSize: '0.92rem',
              cursor: 'pointer',
            }}
          >
            {submitting ? 'Submitting...' : schema.submitButtonText || 'Submit'}
          </button>
        </div>
      </form>
    </div>
  );
}
