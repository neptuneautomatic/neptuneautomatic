import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { authenticateRequest } from '@/lib/auth';
import { getGoogleIntegrationConfig } from '@/lib/integrations/googleClient';

export const dynamic = 'force-dynamic';

const GOOGLE_MARKETING_SCOPES = [
  'https://www.googleapis.com/auth/webmasters.readonly',
  'https://www.googleapis.com/auth/analytics.readonly',
  'https://www.googleapis.com/auth/adwords',
  'https://www.googleapis.com/auth/userinfo.email',
].join(' ');

export async function GET(request: NextRequest) {
  const user = await authenticateRequest(request);
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const cfg = await getGoogleIntegrationConfig();
    const { searchParams } = new URL(request.url);
    const clientId = searchParams.get('clientId')?.trim() || cfg.oauthClientId;
    const redirectUri =
      searchParams.get('redirectUri')?.trim() ||
      cfg.oauthRedirectUri ||
      new URL('/api/integrations/google/callback', request.url).toString();

    if (!clientId) {
      return NextResponse.json(
        { error: 'Google Cloud OAuth Client ID is required before authorizing.' },
        { status: 400 }
      );
    }

    const stateObj = {
      source: 'neptune_google_integrations',
      userId: user.id,
      ts: Date.now(),
      nonce: Math.random().toString(36).slice(2, 10),
    };
    const state = Buffer.from(JSON.stringify(stateObj)).toString('base64url');

    const authUrl = `https://accounts.google.com/o/oauth2/v2/auth?client_id=${encodeURIComponent(
      clientId
    )}&redirect_uri=${encodeURIComponent(
      redirectUri
    )}&response_type=code&scope=${encodeURIComponent(
      GOOGLE_MARKETING_SCOPES
    )}&access_type=offline&prompt=consent&include_granted_scopes=true&state=${encodeURIComponent(
      state
    )}`;

    return NextResponse.json({
      success: true,
      authUrl,
      redirectUri,
      scopes: GOOGLE_MARKETING_SCOPES.split(' '),
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const user = await authenticateRequest(request);
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await request.json();
    const code = String(body?.code || '').trim();
    if (!code) {
      return NextResponse.json({ error: 'Authorization code is required' }, { status: 400 });
    }

    const cfg = await getGoogleIntegrationConfig();
    const clientId = String(body?.clientId || cfg.oauthClientId || '').trim();
    const clientSecret = String(body?.clientSecret || cfg.oauthClientSecret || '').trim();
    const redirectUri = String(body?.redirectUri || cfg.oauthRedirectUri || '').trim();

    if (!clientId || !clientSecret) {
      return NextResponse.json(
        { error: 'Google OAuth Client ID and Client Secret are required' },
        { status: 400 }
      );
    }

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
      cache: 'no-store',
    });

    const tokenData = await tokenResponse.json();
    if (!tokenResponse.ok || tokenData.error) {
      return NextResponse.json(
        {
          error:
            tokenData.error_description ||
            tokenData.error ||
            'Failed to exchange Google authorization code',
        },
        { status: 400 }
      );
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

    return NextResponse.json({
      success: true,
      connectedEmail,
      hasRefreshToken: !!tokenData.refresh_token,
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
