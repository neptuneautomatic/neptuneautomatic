import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getGoogleIntegrationConfig } from '@/lib/integrations/googleClient';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const code = searchParams.get('code');
  const error = searchParams.get('error');

  const redirectTarget = new URL('/admin/integrations', request.url);

  if (error) {
    redirectTarget.searchParams.set('oauth_error', error);
    return NextResponse.redirect(redirectTarget);
  }

  if (!code) {
    redirectTarget.searchParams.set('oauth_error', 'No authorization code returned by Google');
    return NextResponse.redirect(redirectTarget);
  }

  try {
    const cfg = await getGoogleIntegrationConfig();
    const redirectUri =
      cfg.oauthRedirectUri ||
      new URL('/api/integrations/google/callback', request.url).toString();

    if (!cfg.oauthClientId || !cfg.oauthClientSecret) {
      redirectTarget.searchParams.set(
        'oauth_error',
        'Google OAuth Client ID and Client Secret are missing in settings'
      );
      return NextResponse.redirect(redirectTarget);
    }

    const tokenResponse = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code,
        client_id: cfg.oauthClientId,
        client_secret: cfg.oauthClientSecret,
        redirect_uri: redirectUri,
        grant_type: 'authorization_code',
      }),
      cache: 'no-store',
    });

    const tokenData = await tokenResponse.json();
    if (!tokenResponse.ok || tokenData.error) {
      redirectTarget.searchParams.set(
        'oauth_error',
        tokenData.error_description || tokenData.error || 'OAuth token exchange failed'
      );
      return NextResponse.redirect(redirectTarget);
    }

    let connectedEmail = '';
    if (tokenData.access_token) {
      const userRes = await fetch('https://www.googleapis.com/oauth2/v2/userinfo', {
        headers: { Authorization: `Bearer ${tokenData.access_token}` },
      }).catch(() => null);
      if (userRes && userRes.ok) {
        const u = await userRes.json();
        connectedEmail = u.email || '';
      }
    }

    const expiresAt = Date.now() + Number(tokenData.expires_in || 3500) * 1000;

    const ops: Promise<any>[] = [
      prisma.websiteSetting.upsert({
        where: { key: 'google_analytics_token_expires_at' },
        update: { value: String(expiresAt), group: 'integrations', isPublic: false },
        create: {
          key: 'google_analytics_token_expires_at',
          value: String(expiresAt),
          group: 'integrations',
          isPublic: false,
        },
      }),
    ];

    if (tokenData.refresh_token) {
      ops.push(
        prisma.websiteSetting.upsert({
          where: { key: 'google_analytics_refresh_token' },
          update: { value: tokenData.refresh_token, group: 'integrations', isPublic: false },
          create: {
            key: 'google_analytics_refresh_token',
            value: tokenData.refresh_token,
            group: 'integrations',
            isPublic: false,
          },
        })
      );
    }

    if (tokenData.access_token) {
      ops.push(
        prisma.websiteSetting.upsert({
          where: { key: 'google_analytics_access_token' },
          update: { value: tokenData.access_token, group: 'integrations', isPublic: false },
          create: {
            key: 'google_analytics_access_token',
            value: tokenData.access_token,
            group: 'integrations',
            isPublic: false,
          },
        })
      );
    }

    if (connectedEmail) {
      ops.push(
        prisma.websiteSetting.upsert({
          where: { key: 'google_analytics_connected_email' },
          update: { value: connectedEmail, group: 'integrations', isPublic: false },
          create: {
            key: 'google_analytics_connected_email',
            value: connectedEmail,
            group: 'integrations',
            isPublic: false,
          },
        })
      );
    }

    await Promise.all(ops);

    redirectTarget.searchParams.set('google_connected', 'true');
    return NextResponse.redirect(redirectTarget);
  } catch (err: any) {
    redirectTarget.searchParams.set('oauth_error', err.message || 'OAuth callback error');
    return NextResponse.redirect(redirectTarget);
  }
}
