'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { adminFetch } from '@/lib/adminApi';

const SUGGESTED_AI_QUESTIONS = [
  'What should I improve this month?',
  'Which pages have high traffic but low engagement?',
  'Which forms have the highest abandonment?',
  'Why are visitors bouncing before converting?',
  'Which internal search queries return zero results?',
];

export function AiSpecialistInteractivePanel({ rangeDays = 30 }: { rangeDays?: number }) {
  const [question, setQuestion] = useState('What should I improve this month?');
  const [loading, setLoading] = useState(false);
  const [analysis, setAnalysis] = useState<any>(null);
  const [history, setHistory] = useState<any[]>([]);

  const askAnalyst = useCallback(async (qText: string) => {
    setLoading(true);
    try {
      const res = await adminFetch('/api/tracking/ai-analyst/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: qText, rangeDays }),
      });
      if (res.ok) {
        const data = await res.json();
        setAnalysis(data);
        setHistory((prev) => [{ question: qText, summary: data.answerSummary, generatedAt: data.generatedAt }, ...prev.slice(0, 6)]);
      }
    } finally {
      setLoading(false);
    }
  }, [rangeDays]);

  useEffect(() => {
    askAnalyst('What should I improve this month?');
  }, [askAnalyst]);

  return (
    <div className="admin-card" style={{ marginBottom: '1.5rem', padding: '1.25rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '0.85rem' }}>
        <div>
          <h3 style={{ margin: 0, fontSize: '1.08rem', fontWeight: 800, color: '#0F172A' }}>
            AI Website Intelligence Specialist
          </h3>
          <p style={{ margin: '2px 0 0 0', fontSize: '0.78rem', color: '#64748B' }}>
            Analyzes real collected SQLite sessions, bounce rates, form drop-offs, technical errors, and zero-result searches. Estimates are explicitly labeled AI-generated.
          </p>
        </div>
        <span style={{ fontSize: '0.72rem', fontWeight: 700, padding: '0.2rem 0.65rem', borderRadius: 9999, backgroundColor: '#EEF2FF', color: '#4338CA' }}>
          Grounded in Real DB Telemetry
        </span>
      </div>

      {/* Prompt Form */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (question.trim()) askAnalyst(question.trim());
        }}
        style={{ display: 'flex', gap: '0.6rem', marginBottom: '0.75rem', flexWrap: 'wrap' }}
      >
        <input
          type="text"
          className="admin-input"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder="Ask about bounce rates, conversions, drop-offs, or traffic sources..."
          style={{ flex: 1, minWidth: 260 }}
        />
        <button type="submit" disabled={loading} className="admin-btn admin-btn-primary">
          {loading ? 'Analyzing Telemetry...' : 'Analyze Live Data'}
        </button>
      </form>

      {/* Suggested Questions */}
      <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap', marginBottom: '1.15rem' }}>
        {SUGGESTED_AI_QUESTIONS.map((q) => (
          <button
            key={q}
            type="button"
            onClick={() => {
              setQuestion(q);
              askAnalyst(q);
            }}
            style={{
              padding: '0.3rem 0.65rem',
              fontSize: '0.74rem',
              borderRadius: 9999,
              border: '1px solid #CBD5E1',
              backgroundColor: '#F8FAFC',
              color: '#334155',
              cursor: 'pointer',
            }}
          >
            {q}
          </button>
        ))}
      </div>

      {analysis && (
        <div>
          <div style={{ padding: '0.85rem 1rem', backgroundColor: '#EFF6FF', borderLeft: '4px solid #01358b', borderRadius: 8, marginBottom: '1rem', fontSize: '0.86rem', color: '#1E293B' }}>
            {analysis.answerSummary}
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(310px, 1fr))', gap: '0.9rem' }}>
            {(analysis.recommendations || []).map((rec: any) => (
              <div key={rec.id} style={{ border: '1px solid #E2E8F0', borderRadius: 10, padding: '1rem', backgroundColor: '#FFFFFF' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem', gap: '0.4rem', flexWrap: 'wrap' }}>
                  <span
                    style={{
                      fontSize: '0.7rem',
                      fontWeight: 800,
                      padding: '0.15rem 0.5rem',
                      borderRadius: 4,
                      backgroundColor: rec.priority === 'Critical' ? '#FEE2E2' : rec.priority === 'High' ? '#FEF3C7' : '#E0F2FE',
                      color: rec.priority === 'Critical' ? '#B91C1C' : rec.priority === 'High' ? '#B45309' : '#0369A1',
                    }}
                  >
                    Priority: {rec.priority}
                  </span>
                  <span style={{ fontSize: '0.7rem', color: '#64748B', fontWeight: 600 }}>
                    Confidence: {rec.confidenceLevel} · AI Recommendation
                  </span>
                </div>
                <div style={{ fontSize: '0.84rem', marginBottom: '0.35rem' }}><strong>Observation:</strong> {rec.observation}</div>
                <div style={{ fontSize: '0.76rem', color: '#475569', backgroundColor: '#F8FAFC', padding: '0.35rem 0.5rem', borderRadius: 4, marginBottom: '0.4rem' }}>
                  <strong>Data:</strong> {rec.supportingData}
                </div>
                <div style={{ fontSize: '0.8rem', color: '#B45309', marginBottom: '0.3rem' }}><strong>Problem:</strong> {rec.problemIdentified}</div>
                <div style={{ fontSize: '0.82rem', color: '#15803D', marginBottom: '0.3rem' }}><strong>Action:</strong> {rec.suggestedImprovement}</div>
                <div style={{ fontSize: '0.76rem', color: '#64748B' }}><strong>Expected Impact:</strong> {rec.expectedImpact}</div>
              </div>
            ))}
          </div>

          {history.length > 1 && (
            <div style={{ marginTop: '1rem', fontSize: '0.75rem', color: '#64748B' }}>
              <strong>Recent Queries:</strong> {history.slice(1).map((h) => `"${h.question}"`).join(' · ')}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export function CustomFunnelBuilderPanel({ deviceFilter, sourceFilter }: { deviceFilter?: string; sourceFilter?: string }) {
  const [funnels, setFunnels] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showBuilder, setShowBuilder] = useState(false);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [steps, setSteps] = useState<{ label: string; eventName: string; pageUrlPattern: string }[]>([
    { label: 'Landing Visit', eventName: 'page_view', pageUrlPattern: '/' },
    { label: 'Product Inspection', eventName: 'product_view', pageUrlPattern: '/products/' },
    { label: 'Enquiry Form Submit', eventName: 'form_submit', pageUrlPattern: '' },
  ]);
  const [saving, setSaving] = useState(false);

  const loadFunnels = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (deviceFilter && deviceFilter !== 'all') qs.set('device', deviceFilter);
      if (sourceFilter && sourceFilter !== 'all') qs.set('source', sourceFilter);
      const res = await adminFetch(`/api/tracking/funnels/?${qs.toString()}`);
      if (res.ok) {
        const d = await res.json();
        setFunnels(d.funnels || []);
      }
    } finally {
      setLoading(false);
    }
  }, [deviceFilter, sourceFilter]);

  useEffect(() => {
    loadFunnels();
  }, [loadFunnels]);

  const handleCreateFunnel = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await adminFetch('/api/tracking/funnels/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, description, steps, deviceFilter, sourceFilter }),
      });
      if (res.ok) {
        setName('');
        setDescription('');
        setShowBuilder(false);
        await loadFunnels();
      } else {
        const d = await res.json();
        alert(d.error || 'Could not create funnel');
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDuplicate = async (id: string) => {
    await adminFetch('/api/tracking/funnels/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mode: 'duplicate', id }),
    });
    loadFunnels();
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this conversion funnel?')) return;
    await adminFetch(`/api/tracking/funnels/?id=${id}`, { method: 'DELETE' });
    loadFunnels();
  };

  return (
    <div className="admin-card" style={{ padding: '1.25rem', marginBottom: '1.5rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '1rem' }}>
        <div>
          <h3 style={{ margin: 0, fontSize: '1.05rem', fontWeight: 800 }}>Custom Conversion Funnels Builder</h3>
          <p style={{ margin: '2px 0 0 0', fontSize: '0.78rem', color: '#64748B' }}>
            Define multi-step event sequences tracked sequentially across real visitor sessions.
          </p>
        </div>
        <button type="button" onClick={() => setShowBuilder(!showBuilder)} className="admin-btn admin-btn-primary admin-btn-sm">
          {showBuilder ? 'Close Builder' : '+ Create New Funnel'}
        </button>
      </div>

      {showBuilder && (
        <form onSubmit={handleCreateFunnel} style={{ padding: '1rem', backgroundColor: '#F8FAFC', borderRadius: 10, border: '1px solid #E2E8F0', marginBottom: '1.25rem' }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', marginBottom: '0.85rem' }}>
            <div>
              <label className="admin-label">Funnel Name *</label>
              <input required type="text" className="admin-input" placeholder="e.g. Crash Bollard RFQ Journey" value={name} onChange={(e) => setName(e.target.value)} />
            </div>
            <div>
              <label className="admin-label">Description</label>
              <input type="text" className="admin-input" placeholder="Optional description" value={description} onChange={(e) => setDescription(e.target.value)} />
            </div>
          </div>

          <div style={{ marginBottom: '0.75rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.45rem' }}>
              <label className="admin-label" style={{ margin: 0 }}>Sequential Steps</label>
              <button
                type="button"
                onClick={() => setSteps([...steps, { label: `Step ${steps.length + 1}`, eventName: 'cta_click', pageUrlPattern: '' }])}
                className="admin-btn admin-btn-secondary admin-btn-sm"
              >
                + Add Step
              </button>
            </div>
            {steps.map((st, idx) => (
              <div key={idx} style={{ display: 'grid', gridTemplateColumns: '1.2fr 1fr 1.2fr auto', gap: '0.5rem', marginBottom: '0.45rem', alignItems: 'center' }}>
                <input
                  type="text"
                  required
                  className="admin-input"
                  placeholder="Step label"
                  value={st.label}
                  onChange={(e) => setSteps(steps.map((x, i) => (i === idx ? { ...x, label: e.target.value } : x)))}
                />
                <select
                  className="admin-select"
                  value={st.eventName}
                  onChange={(e) => setSteps(steps.map((x, i) => (i === idx ? { ...x, eventName: e.target.value } : x)))}
                >
                  <option value="page_view">page_view</option>
                  <option value="product_view">product_view</option>
                  <option value="category_view">category_view</option>
                  <option value="cta_click">cta_click</option>
                  <option value="file_download">file_download</option>
                  <option value="form_start">form_start</option>
                  <option value="form_submit">form_submit</option>
                  <option value="search_query">search_query</option>
                </select>
                <input
                  type="text"
                  className="admin-input"
                  placeholder="Optional URL contains (e.g. /products)"
                  value={st.pageUrlPattern}
                  onChange={(e) => setSteps(steps.map((x, i) => (i === idx ? { ...x, pageUrlPattern: e.target.value } : x)))}
                />
                {steps.length > 2 && (
                  <button type="button" onClick={() => setSteps(steps.filter((_, i) => i !== idx))} className="admin-btn admin-btn-danger admin-btn-sm">
                    ✕
                  </button>
                )}
              </div>
            ))}
          </div>
          <button type="submit" disabled={saving} className="admin-btn admin-btn-primary">
            {saving ? 'Saving Funnel...' : 'Save & Calculate Funnel'}
          </button>
        </form>
      )}

      {loading ? (
        <div style={{ fontSize: '0.84rem', color: '#64748B' }}>Evaluating saved funnels...</div>
      ) : funnels.length === 0 ? (
        <div style={{ fontSize: '0.84rem', color: '#64748B', padding: '1rem', backgroundColor: '#F8FAFC', borderRadius: 8 }}>
          No custom funnels created yet. Click &quot;+ Create New Funnel&quot; to monitor a custom conversion sequence.
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {funnels.map((f) => (
            <div key={f.id} style={{ border: '1px solid #E2E8F0', borderRadius: 10, padding: '1rem', backgroundColor: '#FFFFFF' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem', flexWrap: 'wrap', gap: '0.5rem' }}>
                <div>
                  <div style={{ fontWeight: 800, fontSize: '0.96rem', color: '#0F172A' }}>
                    {f.name}{' '}
                    <span className="admin-badge admin-badge-success">{f.overallConversionRate}% Overall Conv.</span>
                  </div>
                  {f.description && <div style={{ fontSize: '0.78rem', color: '#64748B' }}>{f.description}</div>}
                </div>
                <div style={{ display: 'flex', gap: '0.4rem' }}>
                  <button type="button" onClick={() => handleDuplicate(f.id)} className="admin-btn admin-btn-secondary admin-btn-sm">Duplicate</button>
                  <button type="button" onClick={() => handleDelete(f.id)} className="admin-btn admin-btn-danger admin-btn-sm">Delete</button>
                </div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: `repeat(${Math.max(1, f.evaluatedSteps?.length || 1)}, minmax(140px, 1fr))`, gap: '0.65rem' }}>
                {(f.evaluatedSteps || []).map((st: any) => (
                  <div key={st.step} style={{ padding: '0.7rem', backgroundColor: '#F8FAFC', borderRadius: 8, border: '1px solid #E2E8F0' }}>
                    <div style={{ fontSize: '0.72rem', fontWeight: 700, color: '#01358b' }}>Step {st.step}: {st.label}</div>
                    <div style={{ fontSize: '1.25rem', fontWeight: 800, color: '#0F172A', margin: '0.2rem 0' }}>{st.sessionsCount} sessions</div>
                    <div style={{ fontSize: '0.72rem', color: '#15803D' }}>Step Conv: {st.stepConversionRate}%</div>
                    {st.dropOffCount > 0 && (
                      <div style={{ fontSize: '0.7rem', color: '#DC2626' }}>Drop-off: {st.dropOffCount} ({st.dropOffRate}%)</div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function HardwareEnvironmentPanel({ data }: { data: any }) {
  if (!data) return null;
  const getCount = (key: string) => (data.devices || []).find((d: any) => d.label === key)?.count || 0;

  const listBlock = (title: string, items: { label: string; count: number }[], emptyLabel = 'No browser capability data recorded yet.') => {
    const maxVal = items.reduce((m, x) => Math.max(m, x.count), 1);
    return (
      <div className="admin-card" style={{ padding: '1rem' }}>
        <h4 style={{ margin: '0 0 0.75rem 0', fontSize: '0.92rem', fontWeight: 800, color: '#0F172A' }}>{title}</h4>
        {items.length === 0 ? (
          <div style={{ fontSize: '0.8rem', color: '#94A3B8' }}>{emptyLabel}</div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            {items.map((it) => (
              <div key={it.label}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', marginBottom: 2 }}>
                  <span style={{ fontWeight: 600 }}>{it.label}</span>
                  <span style={{ color: '#01358b', fontWeight: 700 }}>{it.count}</span>
                </div>
                <div style={{ height: 6, backgroundColor: '#F1F5F9', borderRadius: 3, overflow: 'hidden' }}>
                  <div style={{ height: '100%', width: `${Math.round((it.count / maxVal) * 100)}%`, backgroundColor: '#01358b' }} />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  };

  return (
    <div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))', gap: '0.9rem', marginBottom: '1.25rem' }}>
        <div className="admin-card" style={{ padding: '1rem' }}>
          <div style={{ fontSize: '0.74rem', fontWeight: 700, color: '#64748B', textTransform: 'uppercase' }}>Desktop Sessions</div>
          <div style={{ fontSize: '1.65rem', fontWeight: 800, color: '#01358b' }}>{getCount('desktop')}</div>
        </div>
        <div className="admin-card" style={{ padding: '1rem' }}>
          <div style={{ fontSize: '0.74rem', fontWeight: 700, color: '#64748B', textTransform: 'uppercase' }}>Mobile Sessions</div>
          <div style={{ fontSize: '1.65rem', fontWeight: 800, color: '#059669' }}>{getCount('mobile')}</div>
        </div>
        <div className="admin-card" style={{ padding: '1rem' }}>
          <div style={{ fontSize: '0.74rem', fontWeight: 700, color: '#64748B', textTransform: 'uppercase' }}>Tablet Sessions</div>
          <div style={{ fontSize: '1.65rem', fontWeight: 800, color: '#7C3AED' }}>{getCount('tablet')}</div>
        </div>
        <div className="admin-card" style={{ padding: '1rem' }}>
          <div style={{ fontSize: '0.74rem', fontWeight: 700, color: '#64748B', textTransform: 'uppercase' }}>Total Audited Sessions</div>
          <div style={{ fontSize: '1.65rem', fontWeight: 800, color: '#0F172A' }}>{data.totalSessions || 0}</div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1rem', marginBottom: '1.25rem' }}>
        {listBlock('Screen Resolutions', data.screenResolutions || [])}
        {listBlock('Viewport Dimensions', data.viewports || [])}
        {listBlock('Browsers', data.browsers || [])}
        {listBlock('Operating Systems', data.operatingSystems || [])}
        {listBlock('Network Connection Types', data.connections || [])}
        {listBlock('Device Pixel Ratio (DPR)', data.devicePixelRatios || [])}
        {listBlock('Exposed Device Memory', data.deviceMemory || [])}
        {listBlock('Exposed CPU Logical Cores', data.cpuConcurrency || [])}
      </div>

      <div className="admin-card" style={{ padding: '1rem' }}>
        <h4 style={{ margin: '0 0 0.75rem 0', fontSize: '0.92rem', fontWeight: 800 }}>Average Page Load Latency by Device</h4>
        {(data.avgLoadTimeByDevice || []).length === 0 ? (
          <div style={{ fontSize: '0.8rem', color: '#94A3B8' }}>Browse public pages to collect Navigation Timing measurements.</div>
        ) : (
          <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap' }}>
            {data.avgLoadTimeByDevice.map((row: any) => (
              <div key={row.device} style={{ padding: '0.75rem 1rem', borderRadius: 8, backgroundColor: '#F8FAFC', border: '1px solid #E2E8F0' }}>
                <div style={{ fontSize: '0.76rem', fontWeight: 700, textTransform: 'uppercase', color: '#64748B' }}>{row.device}</div>
                <div style={{ fontSize: '1.35rem', fontWeight: 800, color: '#01358b' }}>{row.avgLoadMs} ms</div>
                <div style={{ fontSize: '0.72rem', color: '#64748B' }}>{row.samples} sample(s)</div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
