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
              value={settings['contact_address'] || 'Neptune Automatic Pvt. Ltd., Plot No. 12, Okhla Industrial Area, Phase-III, New Delhi - 110020, India'}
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
        <div className="admin-card" style={{ maxWidth: '820px' }}>
          <div className="admin-card-header" style={{ marginBottom: '1.25rem' }}>
            <h3 className="admin-card-title">Email Delivery & Automated Form Notifications</h3>
            <p style={{ fontSize: '0.8rem', color: '#6B7280', margin: '4px 0 0 0' }}>
              Configure outbound SMTP credentials, the official Neptune sender email, internal lead alerts, and automated customer confirmation receipts.
            </p>
          </div>

          <div style={{ padding: '1rem', backgroundColor: '#EFF6FF', borderRadius: 8, border: '1px solid #BFDBFE', marginBottom: '1.5rem', display: 'flex', gap: '0.75rem', alignItems: 'flex-start' }}>
            <span style={{ fontSize: '1.25rem' }}>📧</span>
            <div style={{ fontSize: '0.82rem', color: '#1E40AF', lineHeight: 1.5 }}>
              <strong>Automated Dual-Email Flow:</strong> Whenever any visitor submits any form on the website (Contact Us, Product Quotations/RFQ, Event RSVPs, or Ask Neptune AI), the system will automatically:
              <ul style={{ margin: '4px 0 0 1rem', padding: 0 }}>
                <li>Send an internal lead alert with all user-entered details from <code>{settings['mail_from_address'] || 'connect@neptuneautomatic.com'}</code> to your internal team email.</li>
                <li>Send an immediate branded confirmation email to the client&apos;s email acknowledging receipt of their enquiry.</li>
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
              Where new lead inquiries and RFQ submissions are forwarded to.
            </p>
          </div>

          <hr style={{ border: 'none', borderTop: '1px solid #E5E7EB', margin: '1.5rem 0' }} />

          <h4 style={{ fontSize: '0.95rem', fontWeight: 700, color: '#111827', margin: '0 0 0.75rem 0' }}>
            Outbound SMTP Server Configuration
          </h4>

          <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr', gap: '1rem' }}>
            <div className="admin-form-group">
              <label className="admin-label">SMTP Host / Server</label>
              <input
                type="text"
                value={settings['smtp_host'] || ''}
                onChange={(e) => handleChange('smtp_host', e.target.value)}
                placeholder="smtp.gmail.com or mail.neptuneautomatic.com"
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
              <label className="admin-label">SMTP Username / Auth Email</label>
              <input
                type="text"
                value={settings['smtp_user'] || ''}
                onChange={(e) => handleChange('smtp_user', e.target.value)}
                placeholder="connect@neptuneautomatic.com"
                className="admin-input"
              />
            </div>

            <div className="admin-form-group">
              <label className="admin-label">SMTP Password / App Secret</label>
              <input
                type="password"
                value={settings['smtp_pass'] || ''}
                onChange={(e) => handleChange('smtp_pass', e.target.value)}
                placeholder="••••••••••••••••"
                className="admin-input"
              />
            </div>
          </div>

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
              Send an immediate test message from <strong>{settings['mail_from_address'] || 'connect@neptuneautomatic.com'}</strong> to verify your SMTP configuration.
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
