'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import { adminFetch, setAdminToken } from '@/lib/adminApi';

export interface AdminUser {
  id: string;
  name: string;
  email: string;
  role: {
    id: string;
    name: string;
    slug: string;
    permissions?: string[];
  };
}

export interface LoginStepResult {
  requiresOtp?: boolean;
  challengeId?: string;
  email?: string;
  ipAddress?: string;
  location?: string;
  otpSentTo?: string;
  message?: string;
}

interface AdminContextType {
  user: AdminUser | null;
  loading: boolean;
  pendingCount: number;
  productEnquiryPendingCount: number;
  generalContactPendingCount: number;
  sidebarMinimized: boolean;
  toggleSidebar: () => void;
  setSidebarMinimized: (val: boolean) => void;
  login: (email: string, pass: string) => Promise<LoginStepResult>;
  verifyLoginOtp: (challengeId: string, email: string, otp: string) => Promise<void>;
  resendLoginOtp: (challengeId: string, email: string) => Promise<LoginStepResult>;
  logout: () => Promise<void>;
  refreshStats: () => Promise<void>;
}

const AdminContext = createContext<AdminContextType>({
  user: null,
  loading: true,
  pendingCount: 0,
  productEnquiryPendingCount: 0,
  generalContactPendingCount: 0,
  sidebarMinimized: true,
  toggleSidebar: () => {},
  setSidebarMinimized: () => {},
  login: async () => ({}),
  verifyLoginOtp: async () => {},
  resendLoginOtp: async () => ({}),
  logout: async () => {},
  refreshStats: async () => {},
});

export function AdminProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AdminUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [pendingCount, setPendingCount] = useState(0);
  const [productEnquiryPendingCount, setProductEnquiryPendingCount] = useState(0);
  const [generalContactPendingCount, setGeneralContactPendingCount] = useState(0);
  const [sidebarMinimized, setSidebarMinimizedState] = useState<boolean>(false);

  useEffect(() => {
    try {
      const stored = localStorage.getItem('admin_sidebar_minimized');
      if (stored !== null) {
        setSidebarMinimizedState(stored === 'true');
      } else {
        setSidebarMinimizedState(typeof window !== 'undefined' && window.innerWidth < 1100);
      }
    } catch {}
  }, []);

  const toggleSidebar = () => {
    setSidebarMinimizedState((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('admin_sidebar_minimized', String(next));
      } catch {}
      return next;
    });
  };

  const setSidebarMinimized = (val: boolean) => {
    setSidebarMinimizedState(val);
    try {
      localStorage.setItem('admin_sidebar_minimized', String(val));
    } catch {}
  };

  const checkAuth = async () => {
    try {
      const res = await adminFetch('/api/auth/me/');
      if (res.ok) {
        const data = await res.json();
        setUser(data.user);
      } else {
        setUser(null);
        setAdminToken(null);
      }
    } catch {
      setUser(null);
      setAdminToken(null);
    } finally {
      setLoading(false);
    }
  };

  const getClientLocationHint = () => {
    try {
      return Intl.DateTimeFormat().resolvedOptions().timeZone || '';
    } catch {
      return '';
    }
  };

  const login = async (email: string, pass: string): Promise<LoginStepResult> => {
    const res = await adminFetch('/api/auth/login/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'login',
        email,
        password: pass,
        clientLocation: getClientLocationHint(),
      }),
    });

    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Authentication failed');
    }

    if (data.requiresOtp) {
      return {
        requiresOtp: true,
        challengeId: data.challengeId,
        email: data.email,
        ipAddress: data.ipAddress,
        location: data.location,
        otpSentTo: data.otpSentTo,
        message: data.message,
      };
    }

    if (data.token) {
      setAdminToken(data.token);
    }
    setUser(data.user);
    return {};
  };

  const verifyLoginOtp = async (challengeId: string, email: string, otp: string) => {
    const res = await adminFetch('/api/auth/login/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'verify_otp',
        challengeId,
        email,
        otp,
        clientLocation: getClientLocationHint(),
      }),
    });

    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'OTP verification failed');
    }

    if (data.token) {
      setAdminToken(data.token);
    }
    setUser(data.user);
  };

  const resendLoginOtp = async (challengeId: string, email: string): Promise<LoginStepResult> => {
    const res = await adminFetch('/api/auth/login/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'resend_otp',
        challengeId,
        email,
        clientLocation: getClientLocationHint(),
      }),
    });

    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Failed to resend OTP');
    }

    return {
      requiresOtp: true,
      challengeId: data.challengeId,
      email: data.email,
      ipAddress: data.ipAddress,
      location: data.location,
      otpSentTo: data.otpSentTo,
      message: data.message,
    };
  };

  const logout = async () => {
    try {
      await adminFetch('/api/auth/logout/', { method: 'POST' });
    } catch (e) {
      console.error(e);
    } finally {
      setAdminToken(null);
      setUser(null);
    }
  };

  const refreshStats = async () => {
    try {
      const res = await adminFetch('/api/stats/');
      if (res.ok) {
        const data = await res.json();
        setPendingCount(data.counts?.submissions?.pending || data.counts?.submissionsPending || 0);
        setProductEnquiryPendingCount(data.counts?.productEnquiriesPending || 0);
        setGeneralContactPendingCount(data.counts?.generalContactsPending || 0);
      }
    } catch (e) {
      console.error('Failed to refresh stats', e);
    }
  };

  useEffect(() => {
    checkAuth();
  }, []);

  useEffect(() => {
    if (user) {
      refreshStats();
      const interval = setInterval(refreshStats, 10000); // 10s polling for real-time CRM updates
      return () => clearInterval(interval);
    }
  }, [user]);

  return (
    <AdminContext.Provider value={{
      user,
      loading,
      pendingCount,
      productEnquiryPendingCount,
      generalContactPendingCount,
      sidebarMinimized,
      toggleSidebar,
      setSidebarMinimized,
      login,
      verifyLoginOtp,
      resendLoginOtp,
      logout,
      refreshStats,
    }}>
      {children}
    </AdminContext.Provider>
  );
}

export const useAdmin = () => useContext(AdminContext);
