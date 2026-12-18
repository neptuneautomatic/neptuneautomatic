import { NextRequest } from 'next/server';
import crypto from 'crypto';
import { prisma } from '@/lib/prisma';

const OTP_SECRET = process.env.JWT_SECRET || 'neptune-automatic-jwt-secret-key-2026';

export function extractClientIp(request: NextRequest): string {
  const candidates = [
    request.headers.get('cf-connecting-ip'),
    request.headers.get('x-forwarded-for')?.split(',')[0]?.trim(),
    request.headers.get('x-real-ip'),
    request.headers.get('x-client-ip'),
  ];

  for (const candidate of candidates) {
    if (candidate && candidate.trim()) {
      const normalized = candidate.trim().replace(/^::ffff:/, '');
      return normalized;
    }
  }
  return '127.0.0.1';
}

function isPrivateOrLocalIp(ip: string): boolean {
  if (!ip) return true;
  if (ip === '127.0.0.1' || ip === '::1' || ip === 'localhost') return true;
  if (ip.startsWith('10.') || ip.startsWith('192.168.') || ip.startsWith('169.254.')) return true;
  if (/^172\.(1[6-9]|2\d|3[01])\./.test(ip)) return true;
  if (ip.startsWith('fc') || ip.startsWith('fd') || ip.startsWith('fe80:')) return true;
  return false;
}

export async function resolveIpLocation(
  request: NextRequest,
  ipAddress: string,
  clientHintLocation?: string | null
): Promise<string> {
  // Check reverse-proxy geolocation headers if hosted behind Cloudflare / Vercel
  const cfCity = request.headers.get('cf-ipcity');
  const cfCountry = request.headers.get('cf-ipcountry');
  if (cfCity || cfCountry) {
    return [cfCity, cfCountry].filter(Boolean).join(', ');
  }

  const vercelCity = request.headers.get('x-vercel-ip-city');
  const vercelRegion = request.headers.get('x-vercel-ip-country-region');
  const vercelCountry = request.headers.get('x-vercel-ip-country');
  if (vercelCity || vercelCountry) {
    return [vercelCity, vercelRegion, vercelCountry]
      .filter(Boolean)
      .map((s) => decodeURIComponent(s as string))
      .join(', ');
  }

  if (isPrivateOrLocalIp(ipAddress)) {
    return clientHintLocation && clientHintLocation.trim()
      ? `Localhost / Internal Network (${clientHintLocation.trim()})`
      : 'Localhost / Internal Network';
  }

  // Resolve public IP location with tight timeout
  try {
    const res = await fetch(`https://ipwho.is/${encodeURIComponent(ipAddress)}`, {
      signal: AbortSignal.timeout(2500),
      cache: 'no-store',
    });
    if (res.ok) {
      const data = await res.json();
      if (data?.success) {
        const parts = [data.city, data.region, data.country].filter(Boolean);
        const isp = data.connection?.isp ? ` • ISP: ${data.connection.isp}` : '';
        if (parts.length > 0) {
          return `${parts.join(', ')}${isp}`;
        }
      }
    }
  } catch {
    // Non-fatal fallback
  }

  return clientHintLocation && clientHintLocation.trim()
    ? `Public Network (${clientHintLocation.trim()})`
    : 'Public Network (Location unavailable)';
}

export function hashLoginOtp(email: string, otp: string, salt: string): string {
  return crypto
    .createHmac('sha256', OTP_SECRET)
    .update(`admin-login:${email.toLowerCase().trim()}:${otp}:${salt}`)
    .digest('hex');
}

export function verifyLoginOtpHash(
  email: string,
  otp: string,
  salt: string,
  expectedHash: string
): boolean {
  const candidate = hashLoginOtp(email, otp, salt);
  const a = Buffer.from(candidate, 'hex');
  const b = Buffer.from(expectedHash, 'hex');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export async function recordLoginSecurityEvent(params: {
  email: string;
  userId?: string | null;
  status:
    | 'otp_sent'
    | 'otp_verified_login'
    | 'otp_failed'
    | 'failed_password'
    | 'blocked_unregistered'
    | 'blocked_inactive'
    | 'otp_delivery_failed'
    | 'admin_approved'
    | 'admin_rejected';
  ipAddress: string;
  location: string;
  userAgent?: string | null;
  otpSentTo?: string | null;
  details?: string | null;
}) {
  try {
    await prisma.loginSecurityLog.create({
      data: {
        email: params.email.toLowerCase().trim(),
        userId: params.userId || null,
        status: params.status,
        ipAddress: params.ipAddress,
        location: params.location,
        userAgent: params.userAgent || null,
        otpSentTo: params.otpSentTo || null,
        details: params.details || null,
      },
    });
  } catch (err) {
    console.error('[LoginSecurityLog] Failed to save record:', err);
  }
}

export async function getSecurityOtpRecipient(): Promise<string> {
  try {
    const setting = await prisma.websiteSetting.findUnique({
      where: { key: 'security_otp_recipient' },
    });
    const val = setting?.value?.trim();
    if (val && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val)) {
      return val;
    }
  } catch {
    // Fallback below
  }
  return process.env.SECURITY_OTP_EMAIL || 'digital@neptuneindia.com';
}
