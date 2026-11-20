import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const code = searchParams.get('code');
  const error = searchParams.get('error');

  const adminSettingsUrl = new URL('/admin/settings', request.url);
  adminSettingsUrl.searchParams.set('tab', 'email');

  if (error) {
    adminSettingsUrl.searchParams.set('oauth_error', error);
    return NextResponse.redirect(adminSettingsUrl);
  }

  if (!code) {
    adminSettingsUrl.searchParams.set('oauth_error', 'No authorization code returned');
    return NextResponse.redirect(adminSettingsUrl);
  }

  try {
    const settings = await prisma.websiteSetting.findMany({
      where: { key: { in: ['google_client_id', 'google_client_secret', 'google_redirect_uri'] } },
    });
    const map = new Map(settings.map((s) => [s.key, s.value]));
    const clientId = map.get('google_client_id') || process.env.GOOGLE_CLIENT_ID || '';
    const clientSecret = map.get('google_client_secret') || process.env.GOOGLE_CLIENT_SECRET || '';
    const redirectUri =
      map.get('google_redirect_uri') ||
      process.env.GOOGLE_REDIRECT_URI ||
      new URL('/api/auth/google/callback', request.url).toString();

    if (!clientId || !clientSecret) {
      adminSettingsUrl.searchParams.set('oauth_error', 'Missing Client ID or Secret in settings');
      return NextResponse.redirect(adminSettingsUrl);
    }

    // Exchange code with Google
    const tokenResponse = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: redirectUri,
        grant_type: 'authorization_code',
      }),
    });

    const tokenData = await tokenResponse.json();

    if (!tokenResponse.ok || tokenData.error) {
      adminSettingsUrl.searchParams.set(
        'oauth_error',
        tokenData.error_description || tokenData.error || 'Token exchange failed'
      );
      return NextResponse.redirect(adminSettingsUrl);
    }

    if (tokenData.refresh_token) {
      await prisma.websiteSetting.upsert({
        where: { key: 'google_refresh_token' },
        update: { value: tokenData.refresh_token },
        create: { key: 'google_refresh_token', value: tokenData.refresh_token, group: 'email', isPublic: false },
      });
    }

    if (tokenData.access_token) {
      await prisma.websiteSetting.upsert({
        where: { key: 'google_access_token' },
        update: { value: tokenData.access_token },
        create: { key: 'google_access_token', value: tokenData.access_token, group: 'email', isPublic: false },
      });
    }

    await prisma.websiteSetting.upsert({
      where: { key: 'mailer_type' },
      update: { value: 'google_oauth2' },
      create: { key: 'mailer_type', value: 'google_oauth2', group: 'email', isPublic: true },
    });

    adminSettingsUrl.searchParams.set('google_connected', 'true');
    return NextResponse.redirect(adminSettingsUrl);
  } catch (err: any) {
    adminSettingsUrl.searchParams.set('oauth_error', err.message || 'OAuth error');
    return NextResponse.redirect(adminSettingsUrl);
  }
}
