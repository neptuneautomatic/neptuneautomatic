'use client';

import React from 'react';
import { AdminProvider, useAdmin } from './AdminContext';
import AdminSidebar from './AdminSidebar';
import AdminHeader from './AdminHeader';
import AdminAuthScreen from './AdminAuthScreen';

function AdminLayoutInner({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAdmin();

  // Initial authentication check
  if (loading) {
    return (
      <div className="admin-body" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh', backgroundColor: '#0F172A' }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{
            backgroundColor: '#FFFFFF',
            borderRadius: '10px',
            padding: '8px 16px',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: '0 4px 12px rgba(0,0,0,0.3)',
            marginBottom: '1.5rem',
          }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/assets/images/neptune-logo.png"
              alt="Neptune Automatic Logo"
              style={{ maxHeight: '38px', width: 'auto', display: 'block' }}
            />
          </div>
          <div style={{
            width: 40,
            height: 40,
            borderRadius: '50%',
            border: '3px solid #334155',
            borderTopColor: '#01358b',
            animation: 'spin 1s linear infinite',
            margin: '0 auto 1rem auto'
          }} />
          <p style={{ color: '#94A3B8', fontSize: '0.9rem', fontWeight: 500 }}>Initializing Neptune Administration...</p>
          <style dangerouslySetInnerHTML={{ __html: `@keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }` }} />
        </div>
      </div>
    );
  }

  if (!user) {
    return <AdminAuthScreen />;
  }

  return (
    <div className="admin-body">
      <div className="admin-layout-container">
        <AdminSidebar />
        <div className="admin-main-wrapper">
          <AdminHeader />
          <main className="admin-content">
            {children}
          </main>
        </div>
      </div>
    </div>
  );
}

export default function AdminLayoutClient({ children }: { children: React.ReactNode }) {
  return (
    <AdminProvider>
      <AdminLayoutInner>{children}</AdminLayoutInner>
    </AdminProvider>
  );
}
