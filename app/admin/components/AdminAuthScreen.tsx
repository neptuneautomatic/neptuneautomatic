'use client';

import React, { useState } from 'react';
import { useAdmin, LoginStepResult } from './AdminContext';

export default function AdminAuthScreen() {
  const { login, verifyLoginOtp, resendLoginOtp } = useAdmin();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [infoMessage, setInfoMessage] = useState('');
  const [loading, setLoading] = useState(false);

  // OTP Step 2 State
  const [otpChallenge, setOtpChallenge] = useState<LoginStepResult | null>(null);
  const [otpCode, setOtpCode] = useState('');
  const [resending, setResending] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setInfoMessage('');
    setLoading(true);

    try {
      const result = await login(email, password);
      if (result.requiresOtp && result.challengeId) {
        setOtpChallenge(result);
        setInfoMessage('Verification OTP sent to');
      }
    } catch (err: any) {
      setError(err.message || 'Authentication failed. Please verify your ID and password.');
    } finally {
      setLoading(false);
    }
  };

  const handleQuickLogin = async () => {
    setEmail('admin@neptuneautomatic.com');
    setPassword('Password@123');
    setError('');
    setInfoMessage('');
    setLoading(true);
    try {
      const result = await login('admin@neptuneautomatic.com', 'Password@123');
      if (result.requiresOtp && result.challengeId) {
        setOtpChallenge(result);
        setInfoMessage('Verification OTP sent to');
      }
    } catch (err: any) {
      setError(err.message || 'Authentication failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!otpChallenge?.challengeId) return;
    setError('');
    setLoading(true);

    try {
      await verifyLoginOtp(otpChallenge.challengeId, otpChallenge.email || email, otpCode.trim());
    } catch (err: any) {
      setError(err.message || 'Invalid OTP code. Please check and try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleResendOtp = async () => {
    if (!otpChallenge?.challengeId) return;
    setError('');
    setInfoMessage('');
    setResending(true);
    try {
      const next = await resendLoginOtp(otpChallenge.challengeId, otpChallenge.email || email);
      setOtpChallenge(next);
      setOtpCode('');
      setInfoMessage('Verification OTP sent to');
    } catch (err: any) {
      setError(err.message || 'Failed to resend OTP');
    } finally {
      setResending(false);
    }
  };

  return (
    <div style={{
      minHeight: '100vh',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: '#0F172A',
      backgroundImage: 'radial-gradient(at 0% 0%, rgba(1, 53, 139, 0.35) 0px, transparent 50%), radial-gradient(at 100% 100%, rgba(211, 38, 40, 0.2) 0px, transparent 50%)',
      padding: '1.5rem',
      fontFamily: "'IBM Plex Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif"
    }}>
      <div style={{
        maxWidth: '470px',
        width: '100%',
        backgroundColor: '#FFFFFF',
        borderRadius: '16px',
        padding: '2.5rem',
        boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.45)',
        border: '1px solid #E2E8F0',
      }}>
        {/* Brand Header with Official Logo */}
        <div style={{ textAlign: 'center', marginBottom: '1.75rem' }}>
          <div style={{ marginBottom: '1.15rem' }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/assets/images/neptune-logo.png"
              alt="Neptune Automatic Logo"
              style={{ maxHeight: '60px', maxWidth: '250px', width: 'auto', display: 'inline-block' }}
            />
          </div>
          <div style={{
            display: 'inline-block',
            backgroundColor: otpChallenge ? '#DCFCE7' : '#EFF6FF',
            color: otpChallenge ? '#15803D' : '#01358b',
            fontSize: '0.73rem',
            fontWeight: 700,
            padding: '0.25rem 0.7rem',
            borderRadius: '9999px',
            textTransform: 'uppercase',
            letterSpacing: '0.08em',
            marginBottom: '0.5rem'
          }}>
            {otpChallenge ? 'Step 2: OTP Security Verification' : 'Admin Portal Authentication'}
          </div>
          <p style={{ fontSize: '0.84rem', color: '#64748B', margin: 0 }}>
            {otpChallenge
              ? 'Verify your 6-digit OTP to unlock the backend dashboard'
              : 'Registered Admin accounts only • Unregistered emails are blocked pending approval'}
          </p>
        </div>

        {error && (
          <div style={{
            backgroundColor: '#FEF2F2',
            border: '1px solid #F87171',
            color: '#B91C1C',
            padding: '0.85rem 1rem',
            borderRadius: '8px',
            fontSize: '0.83rem',
            marginBottom: '1.25rem',
            display: 'flex',
            alignItems: 'flex-start',
            gap: '0.5rem',
            lineHeight: 1.5,
          }}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0, marginTop: 2 }}>
              <circle cx="12" cy="12" r="10"></circle>
              <line x1="12" y1="8" x2="12" y2="12"></line>
              <line x1="12" y1="16" x2="12.01" y2="16"></line>
            </svg>
            <span>{error}</span>
          </div>
        )}

        {infoMessage && (
          <div style={{
            backgroundColor: '#EFF6FF',
            border: '1px solid #93C5FD',
            color: '#1E40AF',
            padding: '0.8rem 1rem',
            borderRadius: '8px',
            fontSize: '0.82rem',
            marginBottom: '1.25rem',
            lineHeight: 1.5,
          }}>
            {infoMessage}
          </div>
        )}

        {!otpChallenge ? (
          <>
            <form onSubmit={handleSubmit}>
              {/* Administrator ID */}
              <div style={{ marginBottom: '1.25rem' }}>
                <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, color: '#334155', marginBottom: '0.45rem' }}>
                  Administrator ID / Registered Email *
                </label>
                <div style={{ position: 'relative' }}>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="admin@neptuneautomatic.com"
                    style={{
                      width: '100%',
                      padding: '0.75rem 0.95rem 0.75rem 2.5rem',
                      borderRadius: '8px',
                      border: '1px solid #CBD5E1',
                      fontSize: '0.9rem',
                      outline: 'none',
                      boxSizing: 'border-box',
                      fontFamily: 'inherit'
                    }}
                  />
                  <svg
                    style={{ position: 'absolute', left: '0.85rem', top: '50%', transform: 'translateY(-50%)', color: '#94A3B8' }}
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
                    <circle cx="12" cy="7" r="4"></circle>
                  </svg>
                </div>
              </div>

              {/* Password */}
              <div style={{ marginBottom: '1.5rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.45rem' }}>
                  <label style={{ fontSize: '0.82rem', fontWeight: 700, color: '#334155' }}>
                    Password *
                  </label>
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    style={{
                      background: 'none',
                      border: 'none',
                      color: '#01358b',
                      fontSize: '0.75rem',
                      fontWeight: 600,
                      cursor: 'pointer',
                      padding: 0
                    }}
                  >
                    {showPassword ? 'Hide' : 'Show'}
                  </button>
                </div>
                <div style={{ position: 'relative' }}>
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••••••"
                    style={{
                      width: '100%',
                      padding: '0.75rem 0.95rem 0.75rem 2.5rem',
                      borderRadius: '8px',
                      border: '1px solid #CBD5E1',
                      fontSize: '0.9rem',
                      outline: 'none',
                      boxSizing: 'border-box',
                      fontFamily: 'inherit'
                    }}
                  />
                  <svg
                    style={{ position: 'absolute', left: '0.85rem', top: '50%', transform: 'translateY(-50%)', color: '#94A3B8' }}
                    width="16"
                    height="16"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect>
                    <path d="M7 11V7a5 5 0 0 1 10 0v4"></path>
                  </svg>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                style={{
                  width: '100%',
                  backgroundColor: '#01358b',
                  color: '#FFFFFF',
                  border: 'none',
                  borderRadius: '8px',
                  padding: '0.85rem',
                  fontSize: '0.94rem',
                  fontWeight: 700,
                  cursor: loading ? 'not-allowed' : 'pointer',
                  boxShadow: '0 4px 6px -1px rgba(1, 53, 139, 0.45)',
                  opacity: loading ? 0.8 : 1,
                }}
              >
                {loading ? 'Verifying Credentials & Sending OTP...' : 'Sign In & Send OTP →'}
              </button>
            </form>

            {/* Quick Prefill + OTP Trigger for Super Admin */}
            <div style={{ marginTop: '1.25rem', paddingTop: '1.25rem', borderTop: '1px solid #E2E8F0', textAlign: 'center' }}>
              <button
                type="button"
                onClick={handleQuickLogin}
                disabled={loading}
                style={{
                  width: '100%',
                  backgroundColor: '#F8FAFC',
                  color: '#01358b',
                  border: '1px solid #BFDBFE',
                  borderRadius: '8px',
                  padding: '0.75rem',
                  fontSize: '0.85rem',
                  fontWeight: 700,
                  cursor: loading ? 'not-allowed' : 'pointer',
                }}
              >
                Super Admin Login
              </button>
              <div style={{ fontSize: '0.73rem', color: '#64748B', marginTop: '0.5rem' }}>
                Protected Backend Access &bull; OTP Required
              </div>
            </div>
          </>
        ) : (
          <form onSubmit={handleVerifyOtp}>

            <div style={{ marginBottom: '1.25rem' }}>
              <label style={{ display: 'block', fontSize: '0.82rem', fontWeight: 700, color: '#334155', marginBottom: '0.45rem' }}>
                Enter 6-Digit Verification OTP *
              </label>
              <input
                type="text"
                inputMode="numeric"
                pattern="\d{6}"
                maxLength={6}
                required
                autoFocus
                value={otpCode}
                onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder="000000"
                style={{
                  width: '100%',
                  padding: '0.85rem 1rem',
                  borderRadius: '8px',
                  border: '2px solid #01358b',
                  fontSize: '1.4rem',
                  fontWeight: 800,
                  letterSpacing: '0.4em',
                  textAlign: 'center',
                  outline: 'none',
                  boxSizing: 'border-box',
                  fontFamily: 'monospace',
                }}
              />
            </div>

            <button
              type="submit"
              disabled={loading || otpCode.length !== 6}
              style={{
                width: '100%',
                backgroundColor: '#01358b',
                color: '#FFFFFF',
                border: 'none',
                borderRadius: '8px',
                padding: '0.85rem',
                fontSize: '0.94rem',
                fontWeight: 700,
                cursor: loading || otpCode.length !== 6 ? 'not-allowed' : 'pointer',
                opacity: loading || otpCode.length !== 6 ? 0.75 : 1,
                marginBottom: '0.75rem',
              }}
            >
              {loading ? 'Verifying OTP...' : 'Verify OTP & Enter Dashboard →'}
            </button>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.78rem' }}>
              <button
                type="button"
                onClick={handleResendOtp}
                disabled={resending}
                style={{ background: 'none', border: 'none', color: '#01358b', fontWeight: 700, cursor: 'pointer', padding: 0 }}
              >
                {resending ? 'Resending OTP...' : '↻ Resend OTP'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setOtpChallenge(null);
                  setOtpCode('');
                  setError('');
                  setInfoMessage('');
                }}
                style={{ background: 'none', border: 'none', color: '#64748B', fontWeight: 600, cursor: 'pointer', padding: 0 }}
              >
                ← Back to Login
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
