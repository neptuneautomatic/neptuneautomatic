'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

export default function CareersView() {
  const router = useRouter();
  const [selectedJob, setSelectedJob] = useState<string>('');
  const [submitted, setSubmitted] = useState(false);
  const [resumeFile, setResumeFile] = useState<File | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    experience: '',
    location: '',
    coverNote: '',
  });

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setResumeFile(e.target.files[0]);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    let refId = '';
    try {
      const res = await fetch('/api/forms/submit/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          formCode: 'job_application',
          sourcePage: '/careers',
          data: {
            ...formData,
            role: selectedJob,
            resumeFileName: resumeFile ? resumeFile.name : 'Not Provided',
            resumeFileSize: resumeFile ? `${(resumeFile.size / 1024).toFixed(1)} KB` : '',
            subject: `Job Application: ${selectedJob} - ${formData.name}`,
            message: `Position: ${selectedJob}\nExperience: ${formData.experience}\nLocation: ${formData.location}\nAttached CV/Resume: ${resumeFile ? resumeFile.name : 'None'}\nCover Note:\n${formData.coverNote}`,
          },
        }),
      });
      const json = await res.json().catch(() => ({}));
      refId = json.submissionId || '';
      if (typeof window !== 'undefined' && typeof (window as any).naplTrack === 'function') {
        (window as any).naplTrack('form_submit', {
          formSlug: 'job-application',
          submissionId: refId || undefined,
          role: selectedJob || undefined,
        });
      }
    } catch (err) {
      console.error('Failed to submit career inquiry', err);
    }
    const params = new URLSearchParams();
    if (refId) params.set('ref', refId);
    if (selectedJob) params.set('role', selectedJob);
    router.push(`/thank-you/careers?${params.toString()}`);
  };

  return (
    <div className="careers-page" style={{ paddingTop: '140px', paddingBottom: '90px' }}>
      <div className="layout-container">
        {/* Breadcrumb Navigation */}
        <nav className="breadcrumb-nav" aria-label="Breadcrumb" style={{ marginBottom: '1.5rem' }}>
          <Link href="/">Home</Link>
          <span className="breadcrumb-separator">/</span>
          <Link href="/why-neptune">About Us</Link>
          <span className="breadcrumb-separator">/</span>
          <span className="breadcrumb-current">Careers &amp; Opportunities</span>
        </nav>

        {/* Hero Section */}
        <section
          style={{
            background: 'linear-gradient(135deg, #0A1128 0%, #101F42 60%, #1A2E5A 100%)',
            color: '#FFFFFF',
            borderRadius: 'var(--radius-lg)',
            padding: '3.5rem 2.5rem',
            marginBottom: '3rem',
            position: 'relative',
            overflow: 'hidden',
            boxShadow: '0 12px 30px rgba(10, 17, 40, 0.15)',
          }}
        >
          <div
            style={{
              position: 'absolute',
              top: '-30%',
              right: '-10%',
              width: '450px',
              height: '450px',
              background: 'radial-gradient(circle, rgba(86, 172, 221, 0.22) 0%, transparent 70%)',
              pointerEvents: 'none',
            }}
          />

          <div style={{ position: 'relative', zIndex: 1, maxWidth: '850px' }}>
            <div
              className="page-badge-eyebrow"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '0.5rem',
                background: 'rgba(86, 172, 221, 0.15)',
                border: '1px solid rgba(86, 172, 221, 0.4)',
                borderRadius: '9999px',
                padding: '0.35rem 0.85rem',
                fontSize: '0.75rem',
                fontWeight: 700,
                color: '#56ACDD',
                textTransform: 'uppercase',
                letterSpacing: '0.05em',
                marginBottom: '1rem',
              }}
            >
              <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#10B981' }}></span>
              <span>Empowering Talents &bull; Inspiring Success</span>
            </div>

            <h1
              className="force-white-heading careers-hero-heading"
              style={{
                fontFamily: "'IBM Plex Sans', sans-serif",
                fontSize: 'var(--site-h1-size)',
                fontWeight: 800,
                lineHeight: 1.15,
                marginBottom: '1rem',
                color: '#FFFFFF',
                WebkitTextFillColor: '#FFFFFF',
              }}
            >
              Careers at Neptune Automatic
            </h1>

            <p
              style={{
                fontSize: '1.125rem',
                lineHeight: 1.6,
                color: '#FFFFFF',
                marginBottom: '2rem',
                maxWidth: '780px',
              }}
            >
              Join a legacy engineering company with 30+ years of excellence and a strong PAN-India presence. Connect with us for future roles across Sales, Pre-Sales Engineering, Embedded R&amp;D, and Turnkey Operations.
            </p>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem', alignItems: 'center' }}>
              <a href="#apply" className="btn btn-primary" style={{ padding: '0.85rem 1.75rem', fontWeight: 700 }}>
                <span>Submit Direct Resume &darr;</span>
              </a>
              <a href="#openings" className="btn btn-outline" style={{ color: '#FFFFFF', borderColor: 'rgba(255,255,255,0.3)', padding: '0.85rem 1.5rem', fontWeight: 600 }}>
                <span>Check Openings Status</span>
              </a>
            </div>
          </div>
        </section>

        {/* Culture & Benefits */}
        <section style={{ marginBottom: '4rem' }}>
          <div style={{ textAlign: 'center', maxWidth: '700px', margin: '0 auto 3rem auto' }}>
            <span style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--color-logo-blue)', textTransform: 'uppercase', letterSpacing: '0.06em', display: 'block', marginBottom: '0.35rem' }}>
              Why Work With Us
            </span>
            <h2 style={{ fontFamily: "'IBM Plex Sans', sans-serif", fontSize: 'var(--site-h2-size)', fontWeight: 800, color: 'var(--theme-text-primary)' }}>
              Growth, Autonomy &amp; Impact
            </h2>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
              gap: '1.75rem',
            }}
          >
            {[
              {
                title: 'High-Impact National Projects',
                desc: 'Work on landmark installations securing G20 Summits, international airports, smart cities, and Fortune 500 corporate campuses.',
              },
              {
                title: 'Global Automation Exposure',
                desc: 'Collaborate with world-class engineering standards through our longstanding Italian partnership with FAAC S.p.A.',
              },
              {
                title: 'Fast-Track Professional Growth',
                desc: 'Transparent promotion tracks, skill development workshops, and direct access to senior executive management.',
              },
              {
                title: 'Competitive Compensation & Perks',
                desc: 'Industry-leading salary structures, performance incentives, comprehensive health insurance, and annual bonuses.',
              },
            ].map((card, i) => (
              <div
                key={i}
                style={{
                  background: '#FFFFFF',
                  border: '1px solid var(--theme-border)',
                  borderRadius: 'var(--radius-lg)',
                  padding: '1.75rem',
                  boxShadow: '0 4px 12px rgba(10, 17, 40, 0.04)',
                }}
              >
                <div style={{ width: '40px', height: '40px', borderRadius: '50%', background: '#EFF6FF', color: 'var(--color-logo-blue)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, marginBottom: '1rem' }}>
                  {i + 1}
                </div>
                <h3 style={{ fontFamily: "'IBM Plex Sans', sans-serif", fontSize: 'var(--site-h3-size)', fontWeight: 700, color: 'var(--theme-text-primary)', marginBottom: '0.5rem' }}>
                  {card.title}
                </h3>
                <p style={{ fontSize: '0.88rem', letterSpacing: 'var(--cds-body-02-letter-spacing, 0)', lineHeight: 'var(--cds-body-02-line-height, 1.5)', color: '#000000', margin: 0 }}>
                  {card.desc}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Current Openings */}
        <section id="openings" style={{ scrollMarginTop: '120px', marginBottom: '4rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: '2rem', flexWrap: 'wrap', gap: '1rem' }}>
            <div>
              <span style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--color-logo-blue)', textTransform: 'uppercase', letterSpacing: '0.06em', display: 'block', marginBottom: '0.25rem' }}>
                Job Opportunities
              </span>
              <h2 style={{ fontFamily: "'IBM Plex Sans', sans-serif", fontSize: 'var(--site-h2-size)', fontWeight: 800, color: 'var(--theme-text-primary)' }}>
                Current Openings Across India
              </h2>
            </div>
            <span style={{ background: '#F1F5F9', color: '#475569', padding: '0.45rem 1rem', borderRadius: 'var(--radius-full)', fontWeight: 700, fontSize: '0.85rem', border: '1px solid #E2E8F0' }}>
              No Active Openings at Present
            </span>
          </div>

          <div
            style={{
              background: '#FFFFFF',
              border: '1px solid var(--theme-border)',
              borderRadius: 'var(--radius-lg)',
              padding: '3.5rem 2rem',
              textAlign: 'center',
              boxShadow: '0 4px 14px rgba(10, 17, 40, 0.04)',
            }}
          >
            <div
              style={{
                width: '64px',
                height: '64px',
                borderRadius: '50%',
                background: '#F1F5F9',
                color: 'var(--color-logo-blue)',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                marginBottom: '1.25rem',
              }}
            >
              <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <rect x="2" y="7" width="20" height="14" rx="2" ry="2" />
                <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16" />
              </svg>
            </div>
            <h3
              style={{
                fontFamily: "'IBM Plex Sans', sans-serif",
                fontSize: '1.35rem',
                fontWeight: 700,
                color: 'var(--theme-text-primary)',
                marginBottom: '0.65rem',
              }}
            >
              No Current Openings Available
            </h3>
            <p
              style={{
                fontSize: '0.95rem',
                letterSpacing: 'var(--cds-body-02-letter-spacing, 0)',
                lineHeight: 'var(--cds-body-02-line-height, 1.5)',
                color: '#000000',
                maxWidth: '640px',
                margin: '0 auto 1.75rem auto',
              }}
            >
              There are currently no active job openings available across our regional offices or manufacturing plants. However, as Neptune Automatic expands its nationwide projects, we are always interested in connecting with passionate talent in access automation, physical perimeter security, and engineering.
            </p>
            <a
              href="#apply"
              className="btn btn-primary"
              style={{ padding: '0.8rem 1.75rem', fontWeight: 600 }}
            >
              <span>Submit Resume for Future Opportunities &darr;</span>
            </a>
          </div>
        </section>

        {/* Application Form */}
        <section
          id="apply"
          style={{
            scrollMarginTop: '120px',
            background: '#FFFFFF',
            border: '1px solid var(--theme-border)',
            borderRadius: 'var(--radius-lg)',
            padding: '3rem 2.5rem',
            boxShadow: '0 8px 24px rgba(10, 17, 40, 0.08)',
            maxWidth: '800px',
            margin: '0 auto',
          }}
        >
          <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
            <span style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--color-logo-blue)', textTransform: 'uppercase', letterSpacing: '0.06em', display: 'block', marginBottom: '0.25rem' }}>
              Direct Application
            </span>
            <h2 style={{ fontFamily: "'IBM Plex Sans', sans-serif", fontSize: 'var(--site-h2-size)', fontWeight: 800, color: 'var(--theme-text-primary)' }}>
              Submit Your Resume
            </h2>
            <p style={{ color: '#000000', fontSize: '0.9rem', marginTop: '0.5rem' }}>
              Interested in joining our team? Fill up the application form below or email your resume directly to{' '}
              <a href="mailto:careers@neptuneautomatic.com" style={{ color: 'var(--color-logo-blue)', fontWeight: 700 }}>
                careers@neptuneautomatic.com
              </a>
              .
            </p>
          </div>

          {submitted ? (
            <div style={{ textAlign: 'center', padding: '2rem', background: '#ECFDF5', borderRadius: 'var(--radius-md)', border: '1px solid #A7F3D0' }}>
              <div style={{ width: '56px', height: '56px', borderRadius: '50%', background: '#D1FAE5', color: '#10B981', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', marginBottom: '1rem' }}>
                <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <polyline points="20 6 9 17 4 12" />
                </svg>
              </div>
              <h3 style={{ fontSize: 'var(--site-h3-size)', fontWeight: 800, color: '#065F46', marginBottom: '0.5rem' }}>
                Application Submitted Successfully!
              </h3>
              <p style={{ fontSize: '0.9rem', color: '#047857', letterSpacing: 'var(--cds-body-02-letter-spacing, 0)', lineHeight: 'var(--cds-body-02-line-height, 1.5)', maxWidth: '500px', margin: '0 auto 1.5rem auto' }}>
                Thank you <strong>{formData.name}</strong>. Our Human Resources and Technical Hiring committee will review your profile for <strong>{selectedJob}</strong>{resumeFile ? ` along with your uploaded CV / Resume (${resumeFile.name})` : ''} and contact you within 48 business hours.
              </p>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  setSubmitted(false);
                  setResumeFile(null);
                }}
              >
                Submit Another Application
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} data-form="job-application" id="careersApplicationForm">
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '1rem', marginBottom: '1rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: 'var(--theme-text-primary)', marginBottom: '4px' }}>
                    Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder=""
                    style={{ width: '100%', padding: '0.75rem', borderRadius: 'var(--radius-sm)', border: '1px solid var(--theme-border)', outline: 'none' }}
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: 'var(--theme-text-primary)', marginBottom: '4px' }}>
                    Work Email *
                  </label>
                  <input
                    type="email"
                    required
                    placeholder=""
                    style={{ width: '100%', padding: '0.75rem', borderRadius: 'var(--radius-sm)', border: '1px solid var(--theme-border)', outline: 'none' }}
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '1rem', marginBottom: '1rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: 'var(--theme-text-primary)', marginBottom: '4px' }}>
                    Phone / WhatsApp *
                  </label>
                  <input
                    type="tel"
                    required
                    placeholder=""
                    style={{ width: '100%', padding: '0.75rem', borderRadius: 'var(--radius-sm)', border: '1px solid var(--theme-border)', outline: 'none' }}
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: 'var(--theme-text-primary)', marginBottom: '4px' }}>
                    Position Applied For *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder=""
                    style={{ width: '100%', padding: '0.75rem', borderRadius: 'var(--radius-sm)', border: '1px solid var(--theme-border)', outline: 'none' }}
                    value={selectedJob}
                    onChange={(e) => setSelectedJob(e.target.value)}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '1rem', marginBottom: '1rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: 'var(--theme-text-primary)', marginBottom: '4px' }}>
                    Total Relevant Experience
                  </label>
                  <input
                    type="text"
                    placeholder=""
                    style={{ width: '100%', padding: '0.75rem', borderRadius: 'var(--radius-sm)', border: '1px solid var(--theme-border)', outline: 'none' }}
                    value={formData.experience}
                    onChange={(e) => setFormData({ ...formData, experience: e.target.value })}
                  />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: 'var(--theme-text-primary)', marginBottom: '4px' }}>
                    Preferred Base Location
                  </label>
                  <input
                    type="text"
                    placeholder=""
                    style={{ width: '100%', padding: '0.75rem', borderRadius: 'var(--radius-sm)', border: '1px solid var(--theme-border)', outline: 'none' }}
                    value={formData.location}
                    onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                  />
                </div>
              </div>

              {/* CV / Resume Upload Field */}
              <div style={{ marginBottom: '1.25rem' }}>
                <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: 'var(--theme-text-primary)', marginBottom: '6px' }}>
                  Upload Your CV or Resume (PDF, DOC, DOCX) *
                </label>
                
                {!resumeFile ? (
                  <label
                    style={{
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '0.6rem',
                      padding: '1.5rem 1.25rem',
                      border: '2px dashed var(--theme-border)',
                      borderRadius: 'var(--radius-md)',
                      background: '#F8FAFC',
                      cursor: 'pointer',
                      transition: 'all 0.2s ease',
                      textAlign: 'center',
                    }}
                    onMouseEnter={(e) => (e.currentTarget.style.borderColor = 'var(--color-logo-blue)')}
                    onMouseLeave={(e) => (e.currentTarget.style.borderColor = 'var(--theme-border)')}
                  >
                    <input
                      type="file"
                      required
                      accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                      style={{ display: 'none' }}
                      onChange={handleFileChange}
                    />
                    <div
                      style={{
                        width: '44px',
                        height: '44px',
                        borderRadius: '50%',
                        background: '#EFF6FF',
                        color: 'var(--color-logo-blue)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                        <polyline points="17 8 12 3 7 8" />
                        <line x1="12" y1="3" x2="12" y2="15" />
                      </svg>
                    </div>
                    <div>
                      <span style={{ fontSize: '0.9rem', fontWeight: 700, color: 'var(--color-logo-blue)', textDecoration: 'underline' }}>
                        Click to browse and upload your CV / Resume
                      </span>
                      <p style={{ margin: '4px 0 0 0', fontSize: '0.78rem', color: '#000000' }}>
                        Supported formats: PDF, DOC, DOCX (Max 10 MB)
                      </p>
                    </div>
                  </label>
                ) : (
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      padding: '1rem 1.25rem',
                      background: '#F0FDF4',
                      border: '1px solid #BBF7D0',
                      borderRadius: 'var(--radius-md)',
                      gap: '1rem',
                      flexWrap: 'wrap',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
                      <div
                        style={{
                          width: '40px',
                          height: '40px',
                          borderRadius: '8px',
                          background: '#DCFCE7',
                          color: '#16A34A',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          flexShrink: 0,
                        }}
                      >
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                          <polyline points="14 2 14 8 20 8" />
                          <line x1="16" y1="13" x2="8" y2="13" />
                          <line x1="16" y1="17" x2="8" y2="17" />
                          <polyline points="10 9 9 9 8 9" />
                        </svg>
                      </div>
                      <div>
                        <div style={{ fontSize: '0.9rem', fontWeight: 700, color: '#166534', wordBreak: 'break-all' }}>
                          {resumeFile.name}
                        </div>
                        <div style={{ fontSize: '0.75rem', color: '#15803D' }}>
                          {(resumeFile.size / 1024).toFixed(1)} KB &bull; Attached successfully
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => setResumeFile(null)}
                      style={{
                        background: '#FFFFFF',
                        border: '1px solid #FCA5A5',
                        borderRadius: 'var(--radius-sm)',
                        padding: '0.4rem 0.85rem',
                        fontSize: '0.78rem',
                        fontWeight: 600,
                        color: '#DC2626',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '4px',
                        transition: 'all 0.2s',
                      }}
                      title="Remove or replace file"
                    >
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                        <line x1="18" y1="6" x2="6" y2="18" />
                        <line x1="6" y1="6" x2="18" y2="18" />
                      </svg>
                      <span>Remove / Change</span>
                    </button>
                  </div>
                )}
              </div>

              <div style={{ marginBottom: '1.5rem' }}>
                <label style={{ display: 'block', fontSize: '0.85rem', fontWeight: 600, color: 'var(--theme-text-primary)', marginBottom: '4px' }}>
                  Brief Cover Note &amp; Core Skill Highlights
                </label>
                <textarea
                  rows={3}
                  placeholder=""
                  style={{ width: '100%', padding: '0.75rem', borderRadius: 'var(--radius-sm)', border: '1px solid var(--theme-border)', outline: 'none' }}
                  value={formData.coverNote}
                  onChange={(e) => setFormData({ ...formData, coverNote: e.target.value })}
                />
              </div>

              <button
                type="submit"
                className="btn btn-primary"
                style={{ width: '100%', padding: '0.9rem', fontSize: '1rem', fontWeight: 700 }}
              >
                <span>Submit Job Application &rarr;</span>
              </button>
            </form>
          )}
        </section>
      </div>
    </div>
  );
}
