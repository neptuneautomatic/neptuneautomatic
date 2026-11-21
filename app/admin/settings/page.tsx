'use client';

import React, { useEffect, useState } from 'react';
import { adminFetch } from '@/lib/adminApi';

export default function AdminSettingsPage() {
  const [activeTab, setActiveTab] = useState<'general' | 'contact' | 'social' | 'email' | 'system'>('general');
  const [settings, setSettings] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState('');

  // Test Email State
  const [testEmailAddress, setTestEmailAddress] = useState('connect@neptuneautomatic.com');
  const [sendingTest, setSendingTest] = useState(false);
  const [testResult, setTestResult] = useState<{ success?: boolean; message?: string } | null>(null);

  // Google OAuth Manual Code Exchange State
  const [manualAuthCode, setManualAuthCode] = useState('');
  const [exchangingCode, setExchangingCode] = useState(false);
  const [oauthFeedback, setOauthFeedback] = useState<{ success?: boolean; message?: string } | null>(null);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const tabParam = params.get('tab');
      if (tabParam === 'email' || tabParam === 'general' || tabParam === 'contact' || tabParam === 'social' || tabParam === 'system') {
        setActiveTab(tabParam as any);
      }
      if (params.get('google_connected') === 'true') {
        setOauthFeedback({ success: true, message: 'Google Mailer account successfully authorized and connected!' });
      } else if (params.get('oauth_error')) {
        setOauthFeedback({ success: false, message: `Google Authorization Error: ${params.get('oauth_error')}` });
      }
    }
  }, []);

  const handleConnectGoogle = async () => {
    const clientId = settings['google_client_id'];
    let redirectUri = settings['google_redirect_uri'] || (typeof window !== 'undefined' ? `${window.location.origin}/api/auth/google/callback` : 'http://localhost:8080/api/auth/google/callback');

    if (redirectUri.toLowerCase().includes('wpmailsmtp.com')) {
      const correctUri = typeof window !== 'undefined' ? `${window.location.origin}/api/auth/google/callback` : 'http://localhost:8080/api/auth/google/callback';
      alert(
        `⚠️ Invalid Redirect URI Detected:\n\n"https://connect.wpmailsmtp.com/google/" is exclusive to WordPress WP Mail SMTP plugin and causes "Error: The state parameter is empty!"\n\nYour actual Authorized Redirect URI for this custom Next.js system is:\n${correctUri}\n\nWe have automatically updated this field. Please ensure this exact URI is listed under "Authorized redirect URIs" in your Google Cloud Console Credentials before authorizing.`
      );
      redirectUri = correctUri;
      handleChange('google_redirect_uri', correctUri);
    }

    if (!clientId) {
      alert('Please enter your Google Client ID first before authorizing.');
      return;
    }

    try {
      // Save settings first
      await adminFetch('/api/settings/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          settings: {
            ...settings,
            google_redirect_uri: redirectUri,
            mailer_type: 'google_oauth2',
          },
        }),
      });

      const res = await adminFetch(`/api/auth/google?clientId=${encodeURIComponent(clientId)}&redirectUri=${encodeURIComponent(redirectUri)}`);
      const data = await res.json();
      if (data.authUrl) {
        window.location.href = data.authUrl;
      } else {
        alert(data.error || 'Failed to generate Google authorization URL');
      }
    } catch (err: any) {
      alert(err.message || 'Error communicating with Google OAuth endpoint');
    }
  };

  const handleExchangeManualCode = async () => {
    if (!manualAuthCode) {
      alert('Please paste the authorization code provided by Google.');
      return;
    }
    setExchangingCode(true);
    setOauthFeedback(null);

    try {
      const redirectUri = settings['google_redirect_uri'] || (typeof window !== 'undefined' ? `${window.location.origin}/api/auth/google/callback` : 'http://localhost:8080/api/auth/google/callback');
      const res = await adminFetch('/api/auth/google', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          code: manualAuthCode.trim(),
          clientId: settings['google_client_id'],
          clientSecret: settings['google_client_secret'],
          redirectUri,
        }),
      });

      const data = await res.json();
      if (res.ok) {
        setOauthFeedback({ success: true, message: 'Google Mailer successfully authorized and tokens stored!' });
        setManualAuthCode('');
        fetchSettings();
      } else {
        setOauthFeedback({ success: false, message: data.error || 'Failed to exchange authorization code' });
      }
    } catch (e: any) {
      setOauthFeedback({ success: false, message: e.message || 'Error exchanging authorization code' });
    } finally {
      setExchangingCode(false);
    }
  };

  const fetchSettings = async () => {
    try {
      setLoading(true);
      const res = await adminFetch('/api/settings/');
      if (res.ok) {
        const data = await res.json();
        setSettings(data.dictionary || data.settings || {});
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSettings();
  }, []);

  const handleChange = (key: string, value: string) => {
    setSettings((prev) => ({ ...prev, [key]: value }));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setFeedback('');

    try {
      const res = await adminFetch('/api/settings/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ settings }),
      });

      if (res.ok) {
        setFeedback('Settings updated successfully!');
      } else {
        const d = await res.json();
        setFeedback(d.error || 'Failed to save settings');
      }
    } catch {
      setFeedback('Error connecting to server');
    } finally {
      setSaving(false);
      setTimeout(() => setFeedback(''), 3000);
    }
  };

  const handleSendTestEmail = async () => {
    if (!testEmailAddress) {
      setTestResult({ success: false, message: 'Please enter a recipient email address' });
      return;
    }
    setSendingTest(true);
    setTestResult(null);

    try {
      const res = await adminFetch('/api/settings/test-email/', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: testEmailAddress }),
      });
      const data = await res.json();
      if (res.ok) {
        setTestResult({ success: true, message: data.message || 'Verification test email sent successfully!' });
      } else {
        setTestResult({ success: false, message: data.error || 'Failed to dispatch test email' });
      }
    } catch {
      setTestResult({ success: false, message: 'Failed to communicate with test email service' });
    } finally {
      setSendingTest(false);
    }
  };

  if (loading) {
    return <div style={{ padding: '2rem', textAlign: 'center', color: '#6B7280' }}>Loading settings...</div>;
  }

  return (
    <div>
      {/* Header Bar */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.5rem' }}>
        <div>
          <h2 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#111827', margin: 0 }}>
            Website Settings & Appearance
          </h2>
          <p style={{ fontSize: '0.82rem', color: '#6B7280', margin: '2px 0 0 0' }}>
            Configure corporate contact details, brand logos, social presence, and system parameters
          </p>
        </div>

        <button
          onClick={handleSave}
          disabled={saving}
          className="admin-btn admin-btn-primary"
        >
          {saving ? 'Saving Settings...' : 'Save All Settings'}
        </button>
      </div>

      {feedback && (
        <div style={{
          padding: '0.75rem 1.25rem',
          borderRadius: 8,
          marginBottom: '1.25rem',
          fontSize: '0.85rem',
          backgroundColor: feedback.includes('success') ? '#DCFCE7' : '#FEE2E2',
          color: feedback.includes('success') ? '#15803D' : '#B91C1C'
        }}>
          {feedback}
        </div>
      )}

      {/* Tabs */}
      <div className="admin-tabs">
        <button
          onClick={() => setActiveTab('general')}
          className={`admin-tab ${activeTab === 'general' ? 'is-active' : ''}`}
        >
          General & Branding
        </button>
        <button
          onClick={() => setActiveTab('contact')}
          className={`admin-tab ${activeTab === 'contact' ? 'is-active' : ''}`}
        >
          Contact & Locations
        </button>
        <button
          onClick={() => setActiveTab('social')}
          className={`admin-tab ${activeTab === 'social' ? 'is-active' : ''}`}
        >
          Social Media Links
        </button>
        <button
          onClick={() => setActiveTab('email')}
          className={`admin-tab ${activeTab === 'email' ? 'is-active' : ''}`}
        >
          Email & Form Notifications
        </button>
        <button
          onClick={() => setActiveTab('system')}
          className={`admin-tab ${activeTab === 'system' ? 'is-active' : ''}`}
        >
          System & Maintenance
        </button>
      </div>

      {/* Tab 1: General & Branding */}
      {activeTab === 'general' && (
        <div className="admin-card" style={{ maxWidth: '780px' }}>
          <div className="admin-card-header">
            <h3 className="admin-card-title">Corporate Identity & Appearance</h3>
          </div>

          <div className="admin-form-group">
            <label className="admin-label">Company / Website Name</label>
            <input
              type="text"
              value={settings['site_title'] || 'Neptune Automatic Pvt. Ltd.'}
              onChange={(e) => handleChange('site_title', e.target.value)}
              className="admin-input"
            />
          </div>

          <div className="admin-form-group">
            <label className="admin-label">Tagline</label>
            <input
              type="text"
              value={settings['site_tagline'] || 'Engineering Excellence in Industrial Automation & Washing Systems'}
              onChange={(e) => handleChange('site_tagline', e.target.value)}
              className="admin-input"
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            <div className="admin-form-group">
              <label className="admin-label">Primary Brand Color</label>
              <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                <input
                  type="color"
                  value={settings['brand_color_primary'] || '#01358b'}
                  onChange={(e) => handleChange('brand_color_primary', e.target.value)}
                  style={{ width: 42, height: 38, border: 'none', borderRadius: 4, cursor: 'pointer' }}
                />
                <input
                  type="text"
                  value={settings['brand_color_primary'] || '#01358b'}
                  onChange={(e) => handleChange('brand_color_primary', e.target.value)}
                  className="admin-input"
                />
              </div>
            </div>

            <div className="admin-form-group">
              <label className="admin-label">Accent Red Color</label>
              <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                <input
                  type="color"
                  value={settings['brand_color_accent'] || '#D32628'}
                  onChange={(e) => handleChange('brand_color_accent', e.target.value)}
                  style={{ width: 42, height: 38, border: 'none', borderRadius: 4, cursor: 'pointer' }}
                />
                <input
                  type="text"
                  value={settings['brand_color_accent'] || '#D32628'}
                  onChange={(e) => handleChange('brand_color_accent', e.target.value)}
                  className="admin-input"
                />
              </div>
            </div>
          </div>

          <div className="admin-form-group">
            <label className="admin-label">Logo Path / URL</label>
            <input
              type="text"
              value={settings['logo_url'] || '/assets/images/logo/logo.png'}
              onChange={(e) => handleChange('logo_url', e.target.value)}
              className="admin-input"
            />
          </div>

          <div className="admin-form-group">
            <label className="admin-label">Footer Copyright Notice</label>
            <input
              type="text"
              value={settings['footer_copyright'] || '© 2026 Neptune Automatic Pvt. Ltd. All Rights Reserved.'}
              onChange={(e) => handleChange('footer_copyright', e.target.value)}
              className="admin-input"
            />
          </div>
        </div>
      )}

      {/* Tab 2: Contact Info */}
      {activeTab === 'contact' && (
        <div className="admin-card" style={{ maxWidth: '780px' }}>
          <div className="admin-card-header">
            <h3 className="admin-card-title">Corporate Contact & Head Office</h3>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            <div className="admin-form-group">
              <label className="admin-label">Official Email Address</label>
              <input
                type="email"
                value={settings['contact_email'] || 'info@neptuneautomatic.com'}
                onChange={(e) => handleChange('contact_email', e.target.value)}
                className="admin-input"
              />
            </div>

            <div className="admin-form-group">
              <label className="admin-label">Primary Phone / Toll Free</label>
              <input
                type="text"
                value={settings['contact_phone'] || '+91 11 4100 4100'}
                onChange={(e) => handleChange('contact_phone', e.target.value)}
                className="admin-input"
              />
            </div>
          </div>

          <div className="admin-form-group">
            <label className="admin-label">Headquarters Address</label>
            <textarea
              rows={3}
              value={settings['contact_address'] || 'Head Quarter : Sector 156, Noida, Uttar Pradesh 201304\nOffice : A-11, A Block, Sector 59, Noida, Uttar Pradesh 201309'}
              onChange={(e) => handleChange('contact_address', e.target.value)}
              className="admin-textarea"
            />
          </div>

          <div className="admin-form-group">
            <label className="admin-label">Operating Hours</label>
            <input
              type="text"
              value={settings['contact_hours'] || 'Mon - Sat: 9:00 AM - 6:30 PM (IST)'}
              onChange={(e) => handleChange('contact_hours', e.target.value)}
              className="admin-input"
            />
          </div>
        </div>
      )}

      {/* Tab 3: Social Media */}
      {activeTab === 'social' && (
        <div className="admin-card" style={{ maxWidth: '780px' }}>
          <div className="admin-card-header">
            <h3 className="admin-card-title">Social Media Profiles</h3>
          </div>

          <div className="admin-form-group">
            <label className="admin-label">LinkedIn Company Page</label>
            <input
              type="text"
              value={settings['social_linkedin'] || 'https://www.linkedin.com/company/neptune-automatic'}
              onChange={(e) => handleChange('social_linkedin', e.target.value)}
              className="admin-input"
            />
          </div>

          <div className="admin-form-group">
            <label className="admin-label">YouTube Channel</label>
            <input
              type="text"
              value={settings['social_youtube'] || 'https://www.youtube.com/@neptuneautomatic'}
              onChange={(e) => handleChange('social_youtube', e.target.value)}
              className="admin-input"
            />
          </div>

          <div className="admin-form-group">
            <label className="admin-label">Facebook Profile</label>
            <input
              type="text"
              value={settings['social_facebook'] || 'https://www.facebook.com/neptuneautomatic'}
              onChange={(e) => handleChange('social_facebook', e.target.value)}
              className="admin-input"
            />
          </div>

          <div className="admin-form-group">
            <label className="admin-label">Twitter / X Profile</label>
            <input
              type="text"
              value={settings['social_twitter'] || 'https://twitter.com/neptuneauto'}
              onChange={(e) => handleChange('social_twitter', e.target.value)}
              className="admin-input"
            />
          </div>
        </div>
      )}

      {/* Tab 4: Email & Form Notifications */}
      {activeTab === 'email' && (
        <div className="admin-card" style={{ maxWidth: '860px' }}>
          <div className="admin-card-header" style={{ marginBottom: '1.25rem' }}>
            <h3 className="admin-card-title">Email Delivery &amp; Automated Form Notifications</h3>
            <p style={{ fontSize: '0.8rem', color: '#6B7280', margin: '4px 0 0 0' }}>
              Configure outbound Google Mailer (OAuth2 or App Password), custom SMTP credentials, internal lead dispatch, and automated client receipts.
            </p>
          </div>

          {oauthFeedback && (
            <div
              style={{
                padding: '0.85rem 1.25rem',
                borderRadius: 8,
                marginBottom: '1.25rem',
                fontSize: '0.85rem',
                fontWeight: 600,
                backgroundColor: oauthFeedback.success ? '#DCFCE7' : '#FEE2E2',
                color: oauthFeedback.success ? '#15803D' : '#B91C1C',
                border: `1px solid ${oauthFeedback.success ? '#86EFAC' : '#FCA5A5'}`,
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}
            >
              <span>{oauthFeedback.success ? '✓ ' : '⚠ '} {oauthFeedback.message}</span>
              <button
                type="button"
                onClick={() => setOauthFeedback(null)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', fontWeight: 800, color: 'inherit' }}
              >
                ✕
              </button>
            </div>
          )}

          <div style={{ padding: '1rem', backgroundColor: '#EFF6FF', borderRadius: 8, border: '1px solid #BFDBFE', marginBottom: '1.5rem', display: 'flex', gap: '0.75rem', alignItems: 'flex-start' }}>
            <span style={{ fontSize: '1.25rem' }}>📧</span>
            <div style={{ fontSize: '0.82rem', color: '#1E40AF', lineHeight: 1.5 }}>
              <strong>Automated Dual-Email Flow:</strong> Whenever any visitor submits any form on the website (Contact Us, Quotation/RFQ, Event RSVPs, AI Inquiry), the system will:
              <ul style={{ margin: '4px 0 0 1rem', padding: 0 }}>
                <li>Send an internal lead alert with all user-entered details from <code>{settings['mail_from_address'] || 'connect@neptuneautomatic.com'}</code> to your internal staff email.</li>
                <li>Send an immediate branded confirmation email to the person who submitted the form.</li>
              </ul>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            <div className="admin-form-group">
              <label className="admin-label">Official Outbound Sender Email</label>
              <input
                type="email"
                value={settings['mail_from_address'] !== undefined ? settings['mail_from_address'] : 'connect@neptuneautomatic.com'}
                onChange={(e) => handleChange('mail_from_address', e.target.value)}
                placeholder="connect@neptuneautomatic.com"
                className="admin-input"
              />
              <p style={{ fontSize: '0.72rem', color: '#6B7280', margin: '3px 0 0 0' }}>
                All outgoing emails will display this address as the sender.
              </p>
            </div>

            <div className="admin-form-group">
              <label className="admin-label">Sender Display Name</label>
              <input
                type="text"
                value={settings['mail_from_name'] !== undefined ? settings['mail_from_name'] : 'Neptune Automatic'}
                onChange={(e) => handleChange('mail_from_name', e.target.value)}
                placeholder="Neptune Automatic"
                className="admin-input"
              />
            </div>
          </div>

          <div className="admin-form-group">
            <label className="admin-label">Internal Notification Recipient Email (Staff / Sales Inbox)</label>
            <input
              type="email"
              value={settings['mail_internal_recipient'] !== undefined ? settings['mail_internal_recipient'] : 'connect@neptuneautomatic.com'}
              onChange={(e) => handleChange('mail_internal_recipient', e.target.value)}
              placeholder="connect@neptuneautomatic.com"
              className="admin-input"
            />
            <p style={{ fontSize: '0.72rem', color: '#6B7280', margin: '3px 0 0 0' }}>
              Where new lead inquiries, CAD requests, and RFQ submissions are delivered.
            </p>
          </div>

          <hr style={{ border: 'none', borderTop: '1px solid #E5E7EB', margin: '1.5rem 0' }} />

          {/* Mailer Provider Selector */}
          <div style={{ marginBottom: '1.5rem' }}>
            <label className="admin-label" style={{ fontSize: '0.95rem', fontWeight: 800, color: '#111827' }}>
              Select Outbound Email Provider
            </label>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '0.75rem', marginTop: '0.5rem' }}>
              {[
                { id: 'google_oauth2', label: 'Google Mailer (OAuth2)', desc: 'Official Client ID & Secret API integration' },
                { id: 'google_app_password', label: 'Google Workspace (App Password)', desc: 'Direct smtp.gmail.com with 16-char App Password' },
                { id: 'smtp', label: 'Custom Outbound SMTP', desc: 'Standard enterprise mail server (Host, Port, TLS)' },
              ].map((p) => {
                const isSelected = (settings['mailer_type'] || 'smtp') === p.id;
                return (
                  <div
                    key={p.id}
                    onClick={() => handleChange('mailer_type', p.id)}
                    style={{
                      padding: '1rem',
                      borderRadius: 8,
                      border: `2px solid ${isSelected ? '#01358B' : '#E2E8F0'}`,
                      backgroundColor: isSelected ? '#EFF6FF' : '#FFFFFF',
                      cursor: 'pointer',
                      transition: 'all 0.2s ease',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: 700, fontSize: '0.88rem', color: isSelected ? '#01358B' : '#1E293B' }}>
                      <input
                        type="radio"
                        name="mailer_type"
                        checked={isSelected}
                        onChange={() => handleChange('mailer_type', p.id)}
                        style={{ cursor: 'pointer' }}
                      />
                      <span>{p.label}</span>
                    </div>
                    <div style={{ fontSize: '0.75rem', color: '#64748B', marginTop: '4px', marginLeft: '1.4rem' }}>
                      {p.desc}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* 1. Google Mailer (OAuth2) Panel */}
          {(settings['mailer_type'] === 'google_oauth2' || (!settings['mailer_type'] && settings['google_client_id'])) && (
            <div style={{ background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: 8, padding: '1.25rem', marginBottom: '1.5rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', flexWrap: 'wrap', gap: '0.5rem' }}>
                <h4 style={{ fontSize: '0.95rem', fontWeight: 800, color: '#0F172A', margin: 0, display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <span>🔐 Google Mailer OAuth2 API Configuration</span>
                </h4>
                <div>
                  {settings['google_refresh_token'] ? (
                    <span style={{ background: '#DCFCE7', color: '#15803D', fontSize: '0.75rem', fontWeight: 700, padding: '0.3rem 0.65rem', borderRadius: 999 }}>
                      🟢 Google Mailer Authorized &amp; Active
                    </span>
                  ) : (
                    <span style={{ background: '#FEF3C7', color: '#D97706', fontSize: '0.75rem', fontWeight: 700, padding: '0.3rem 0.65rem', borderRadius: 999 }}>
                      🟡 Authorization Pending
                    </span>
                  )}
                </div>
              </div>

              <div className="admin-form-group">
                <label className="admin-label">Google Client ID *</label>
                <input
                  type="text"
                  value={settings['google_client_id'] || ''}
                  onChange={(e) => handleChange('google_client_id', e.target.value)}
                  placeholder="e.g. 123456789012-abcde.apps.googleusercontent.com"
                  className="admin-input"
                  style={{ fontFamily: 'monospace', fontSize: '0.85rem' }}
                />
              </div>

              <div className="admin-form-group">
                <label className="admin-label">Google Client Secret *</label>
                <input
                  type="password"
                  value={settings['google_client_secret'] || ''}
                  onChange={(e) => handleChange('google_client_secret', e.target.value)}
                  placeholder="e.g. GOCSPX-xxxxxxxxxxxxxxxxxxxxxxxx"
                  className="admin-input"
                  style={{ fontFamily: 'monospace', fontSize: '0.85rem' }}
                />
              </div>

              <div className="admin-form-group">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.25rem' }}>
                  <label className="admin-label" style={{ marginBottom: 0 }}>Authorized Redirect URI *</label>
                  <div style={{ display: 'flex', gap: '8px' }}>
                    <button
                      type="button"
                      onClick={() => {
                        const standardUri = typeof window !== 'undefined' ? `${window.location.origin}/api/auth/google/callback` : 'http://localhost:8080/api/auth/google/callback';
                        handleChange('google_redirect_uri', standardUri);
                      }}
                      style={{ background: 'none', border: 'none', color: '#059669', fontSize: '0.75rem', fontWeight: 700, cursor: 'pointer' }}
                      title="Reset to local/current domain callback"
                    >
                      ↺ Reset to Default
                    </button>
                    <span style={{ color: '#CBD5E1' }}>|</span>
                    <button
                      type="button"
                      onClick={() => {
                        const uri = settings['google_redirect_uri'] || (typeof window !== 'undefined' ? `${window.location.origin}/api/auth/google/callback` : 'http://localhost:8080/api/auth/google/callback');
                        navigator.clipboard.writeText(uri);
                        alert(`Copied to clipboard:\n${uri}`);
                      }}
                      style={{ background: 'none', border: 'none', color: '#01358B', fontSize: '0.75rem', fontWeight: 700, cursor: 'pointer' }}
                    >
                      📋 Copy URI
                    </button>
                  </div>
                </div>
                <input
                  type="text"
                  value={settings['google_redirect_uri'] || (typeof window !== 'undefined' ? `${window.location.origin}/api/auth/google/callback` : 'http://localhost:8080/api/auth/google/callback')}
                  onChange={(e) => handleChange('google_redirect_uri', e.target.value)}
                  placeholder="http://localhost:8080/api/auth/google/callback"
                  className="admin-input"
                  style={{ fontFamily: 'monospace', fontSize: '0.85rem', backgroundColor: '#F8FAFC' }}
                />

                {/* Warning if WP Mail SMTP URI is detected */}
                {settings['google_redirect_uri']?.toLowerCase().includes('wpmailsmtp.com') && (
                  <div style={{ marginTop: '0.5rem', padding: '0.75rem 1rem', backgroundColor: '#FEF2F2', border: '1px solid #FCA5A5', borderRadius: '8px', color: '#991B1B', fontSize: '0.78rem' }}>
                    <div style={{ fontWeight: 800, marginBottom: '0.25rem', display: 'flex', alignItems: 'center', gap: '6px' }}>
                      <span>⚠️ WP Mail SMTP URL Detected</span>
                    </div>
                    <div>
                      <code>https://connect.wpmailsmtp.com/google/</code> is exclusive to the WordPress WP Mail SMTP plugin and causes <strong>&quot;Error: The state parameter is empty!&quot;</strong>.
                      This application is custom Next.js and has its own built-in callback handler.
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        const standardUri = typeof window !== 'undefined' ? `${window.location.origin}/api/auth/google/callback` : 'http://localhost:8080/api/auth/google/callback';
                        handleChange('google_redirect_uri', standardUri);
                      }}
                      className="admin-btn admin-btn-sm"
                      style={{ marginTop: '0.5rem', backgroundColor: '#DC2626', color: '#FFF', fontSize: '0.75rem', padding: '0.25rem 0.65rem' }}
                    >
                      Fix Now: Switch to {typeof window !== 'undefined' ? `${window.location.origin}/api/auth/google/callback` : 'http://localhost:8080/api/auth/google/callback'}
                    </button>
                  </div>
                )}

                {/* Google Cloud Console Instructions Card */}
                <div style={{ marginTop: '0.65rem', padding: '0.85rem', backgroundColor: '#EFF6FF', border: '1px solid #BFDBFE', borderRadius: '8px', fontSize: '0.77rem', color: '#1E3A8A' }}>
                  <div style={{ fontWeight: 800, marginBottom: '0.35rem', color: '#1E40AF' }}>
                    📍 Setup in Google Cloud Console:
                  </div>
                  <ol style={{ margin: 0, paddingLeft: '1.2rem', lineHeight: 1.55 }}>
                    <li>Open <a href="https://console.cloud.google.com/apis/credentials" target="_blank" rel="noopener noreferrer" style={{ color: '#01358B', fontWeight: 700, textDecoration: 'underline' }}>Google Cloud Console &rarr; APIs &amp; Services &rarr; Credentials</a></li>
                    <li>Click on your OAuth 2.0 Client ID (<code>{settings['google_client_id']?.slice(0, 24) || 'your-client-id'}...</code>)</li>
                    <li>Under <strong>Authorized redirect URIs</strong>, click <strong>+ ADD URI</strong> and paste:
                      <div style={{ margin: '4px 0', fontFamily: 'monospace', fontWeight: 700, backgroundColor: '#DBEAFE', padding: '2px 6px', borderRadius: 4, display: 'inline-block', userSelect: 'all' }}>
                        {settings['google_redirect_uri'] || (typeof window !== 'undefined' ? `${window.location.origin}/api/auth/google/callback` : 'http://localhost:8080/api/auth/google/callback')}
                      </div>
                    </li>
                    <li>Click <strong>Save</strong> in Google Cloud Console, then click <strong>&quot;Authorize with Google&quot;</strong> below.</li>
                  </ol>
                </div>
              </div>

              {/* Action: Authorize Google Account Button */}
              <div style={{ marginTop: '1.25rem', padding: '1rem', background: '#FFFFFF', border: '1px solid #CBD5E1', borderRadius: 8, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
                <div>
                  <div style={{ fontWeight: 700, fontSize: '0.85rem', color: '#0F172A' }}>
                    Connect Neptune Google Account
                  </div>
                  <div style={{ fontSize: '0.75rem', color: '#64748B' }}>
                    Clicking below will save your settings and open Google consent to approve mail dispatch.
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleConnectGoogle}
                  className="admin-btn admin-btn-primary"
                  style={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}
                >
                  <span>🔐 Authorize with Google</span>
                </button>
              </div>

              {/* Direct Code / Refresh Token Entry Fallback */}
              <div style={{ marginTop: '1rem', borderTop: '1px dashed #E2E8F0', paddingTop: '1rem' }}>
                <div style={{ fontSize: '0.78rem', fontWeight: 700, color: '#475569', marginBottom: '0.5rem' }}>
                  Alternative: Direct Code or Refresh Token Exchange
                </div>
                <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                  <input
                    type="text"
                    value={manualAuthCode}
                    onChange={(e) => setManualAuthCode(e.target.value)}
                    placeholder="Paste Google Authorization Code (4/0A...)"
                    className="admin-input"
                    style={{ flex: 1, minWidth: '240px', fontSize: '0.8rem', fontFamily: 'monospace' }}
                  />
                  <button
                    type="button"
                    onClick={handleExchangeManualCode}
                    disabled={exchangingCode}
                    className="admin-btn admin-btn-secondary admin-btn-sm"
                  >
                    {exchangingCode ? 'Exchanging...' : 'Exchange Code & Store Token'}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* 2. Google Workspace (App Password) Panel */}
          {settings['mailer_type'] === 'google_app_password' && (
            <div style={{ background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: 8, padding: '1.25rem', marginBottom: '1.5rem' }}>
              <h4 style={{ fontSize: '0.95rem', fontWeight: 800, color: '#0F172A', margin: '0 0 0.5rem 0' }}>
                🔑 Google Workspace / Gmail App Password Setup
              </h4>
              <p style={{ fontSize: '0.78rem', color: '#475569', margin: '0 0 1rem 0', lineHeight: 1.5 }}>
                Generate a 16-character App Password from Google Account &rarr; Security &rarr; 2-Step Verification &rarr; App Passwords. This allows instant 100% reliable sending without OAuth token expiration.
              </p>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div className="admin-form-group">
                  <label className="admin-label">Gmail / Google Workspace Email</label>
                  <input
                    type="text"
                    value={settings['smtp_user'] || 'connect@neptuneautomatic.com'}
                    onChange={(e) => handleChange('smtp_user', e.target.value)}
                    placeholder="connect@neptuneautomatic.com"
                    className="admin-input"
                  />
                </div>

                <div className="admin-form-group">
                  <label className="admin-label">16-Character Google App Password</label>
                  <input
                    type="password"
                    value={settings['smtp_pass'] || ''}
                    onChange={(e) => handleChange('smtp_pass', e.target.value)}
                    placeholder="xxxx xxxx xxxx xxxx"
                    className="admin-input"
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr', gap: '1rem' }}>
                <div className="admin-form-group">
                  <label className="admin-label">SMTP Host</label>
                  <input
                    type="text"
                    value="smtp.gmail.com"
                    readOnly
                    className="admin-input"
                    style={{ backgroundColor: '#F1F5F9' }}
                  />
                </div>
                <div className="admin-form-group">
                  <label className="admin-label">SMTP Port</label>
                  <input
                    type="text"
                    value="465"
                    readOnly
                    className="admin-input"
                    style={{ backgroundColor: '#F1F5F9' }}
                  />
                </div>
                <div className="admin-form-group">
                  <label className="admin-label">Security</label>
                  <input
                    type="text"
                    value="SSL / TLS"
                    readOnly
                    className="admin-input"
                    style={{ backgroundColor: '#F1F5F9' }}
                  />
                </div>
              </div>
            </div>
          )}

          {/* 3. Custom SMTP Panel */}
          {settings['mailer_type'] === 'smtp' && (
            <div style={{ background: '#F8FAFC', border: '1px solid #E2E8F0', borderRadius: 8, padding: '1.25rem', marginBottom: '1.5rem' }}>
              <h4 style={{ fontSize: '0.95rem', fontWeight: 800, color: '#0F172A', margin: '0 0 1rem 0' }}>
                ⚙️ Custom Outbound SMTP Server Configuration
              </h4>

              <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr', gap: '1rem' }}>
                <div className="admin-form-group">
                  <label className="admin-label">SMTP Host / Server</label>
                  <input
                    type="text"
                    value={settings['smtp_host'] || ''}
                    onChange={(e) => handleChange('smtp_host', e.target.value)}
                    placeholder="mail.neptuneautomatic.com or smtp.office365.com"
                    className="admin-input"
                  />
                </div>

                <div className="admin-form-group">
                  <label className="admin-label">SMTP Port</label>
                  <input
                    type="number"
                    value={settings['smtp_port'] || '587'}
                    onChange={(e) => handleChange('smtp_port', e.target.value)}
                    placeholder="587"
                    className="admin-input"
                  />
                </div>

                <div className="admin-form-group">
                  <label className="admin-label">Encryption (TLS/SSL)</label>
                  <select
                    value={settings['smtp_secure'] === 'true' ? 'true' : 'false'}
                    onChange={(e) => handleChange('smtp_secure', e.target.value)}
                    className="admin-select"
                  >
                    <option value="false">STARTTLS (Port 587)</option>
                    <option value="true">SSL / TLS (Port 465)</option>
                  </select>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                <div className="admin-form-group">
                  <label className="admin-label">SMTP Username / Auth User</label>
                  <input
                    type="text"
                    value={settings['smtp_user'] || ''}
                    onChange={(e) => handleChange('smtp_user', e.target.value)}
                    placeholder="connect@neptuneautomatic.com"
                    className="admin-input"
                  />
                </div>

                <div className="admin-form-group">
                  <label className="admin-label">SMTP Password</label>
                  <input
                    type="password"
                    value={settings['smtp_pass'] || ''}
                    onChange={(e) => handleChange('smtp_pass', e.target.value)}
                    placeholder="••••••••••••••••"
                    className="admin-input"
                  />
                </div>
              </div>
            </div>
          )}

          <hr style={{ border: 'none', borderTop: '1px solid #E5E7EB', margin: '1.5rem 0' }} />

          <h4 style={{ fontSize: '0.95rem', fontWeight: 700, color: '#111827', margin: '0 0 0.75rem 0' }}>
            Automation Triggers
          </h4>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1.5rem' }}>
            <div className="admin-form-group">
              <label className="admin-label">Internal Lead Alert Notifications</label>
              <select
                value={settings['email_notifications_enabled'] !== 'false' ? 'true' : 'false'}
                onChange={(e) => handleChange('email_notifications_enabled', e.target.value)}
                className="admin-select"
              >
                <option value="true">Enabled (Send alert on every submission)</option>
                <option value="false">Disabled</option>
              </select>
            </div>

            <div className="admin-form-group">
              <label className="admin-label">Customer Confirmation Auto-Reply</label>
              <select
                value={settings['email_user_confirmation_enabled'] !== 'false' ? 'true' : 'false'}
                onChange={(e) => handleChange('email_user_confirmation_enabled', e.target.value)}
                className="admin-select"
              >
                <option value="true">Enabled (Send confirmation to client)</option>
                <option value="false">Disabled</option>
              </select>
            </div>
          </div>

          {/* Test Email Verification Box */}
          <div style={{
            padding: '1.25rem',
            backgroundColor: '#F8FAFC',
            borderRadius: 8,
            border: '1px dashed #CBD5E1',
          }}>
            <h5 style={{ margin: '0 0 0.5rem 0', fontSize: '0.88rem', fontWeight: 700, color: '#0F172A' }}>
              ⚡ Send Test Email Verification
            </h5>
            <p style={{ margin: '0 0 0.75rem 0', fontSize: '0.78rem', color: '#64748B' }}>
              Send an immediate test message from <strong>{settings['mail_from_address'] || 'connect@neptuneautomatic.com'}</strong> to verify your active provider configuration.
            </p>

            <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center', flexWrap: 'wrap' }}>
              <input
                type="email"
                value={testEmailAddress}
                onChange={(e) => setTestEmailAddress(e.target.value)}
                placeholder="Enter test recipient email"
                className="admin-input"
                style={{ flex: 1, minWidth: '220px' }}
              />
              <button
                type="button"
                onClick={handleSendTestEmail}
                disabled={sendingTest}
                className="admin-btn admin-btn-secondary"
                style={{ whiteSpace: 'nowrap' }}
              >
                {sendingTest ? 'Sending Test...' : 'Send Test Verification Email'}
              </button>
            </div>

            {testResult && (
              <div style={{
                marginTop: '0.75rem',
                padding: '0.6rem 0.9rem',
                borderRadius: 6,
                fontSize: '0.8rem',
                backgroundColor: testResult.success ? '#DCFCE7' : '#FEE2E2',
                color: testResult.success ? '#15803D' : '#B91C1C',
                fontWeight: 600,
              }}>
                {testResult.success ? '✓ ' : '⚠ '}
                {testResult.message}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Tab 5: System & Maintenance */}
      {activeTab === 'system' && (
        <div className="admin-card" style={{ maxWidth: '780px' }}>
          <div className="admin-card-header">
            <h3 className="admin-card-title">System & Notifications Routing</h3>
          </div>

          <div className="admin-form-group">
            <label className="admin-label">Inquiry Notification Recipient Email</label>
            <input
              type="email"
              value={settings['inquiry_notify_email'] || 'sales@neptuneautomatic.com'}
              onChange={(e) => handleChange('inquiry_notify_email', e.target.value)}
              className="admin-input"
            />
            <p style={{ fontSize: '0.75rem', color: '#6B7280', margin: '4px 0 0 0' }}>
              All customer inquiries and RFQ submissions will notify this email address.
            </p>
          </div>

          <div className="admin-form-group">
            <label className="admin-label">Maintenance Mode</label>
            <select
              value={settings['maintenance_mode'] || 'disabled'}
              onChange={(e) => handleChange('maintenance_mode', e.target.value)}
              className="admin-select"
            >
              <option value="disabled">Disabled (Site is Live)</option>
              <option value="enabled">Enabled (Display Maintenance Screen)</option>
            </select>
          </div>
        </div>
      )}
    </div>
  );
}
