import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { authenticateRequest } from '@/lib/auth';

/**
 * GET /api/auth/google
 * Generates the Google OAuth authorization URL for the user to consent and authorize mailing
 */
export async function GET(request: NextRequest) {
  const user = await authenticateRequest(request);
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const clientIdParam = searchParams.get('clientId');
    const redirectUriParam = searchParams.get('redirectUri');

    // Retrieve from database settings if not supplied in query
    let clientId = clientIdParam;
    let redirectUri = redirectUriParam;

    if (!clientId || !redirectUri) {
      const settings = await prisma.websiteSetting.findMany({
        where: { key: { in: ['google_client_id', 'google_redirect_uri'] } },
      });
      const map = new Map(settings.map((s) => [s.key, s.value]));
      if (!clientId) clientId = map.get('google_client_id') || process.env.GOOGLE_CLIENT_ID || '';
      if (!redirectUri) {
        const reqProto = request.headers.get('x-forwarded-proto') || request.nextUrl.protocol.replace(':', '') || 'https';
        const reqHost = request.headers.get('host') || request.nextUrl.host;
        const dynamicOrigin = process.env.NEXT_PUBLIC_SITE_URL || (reqHost ? `${reqProto}://${reqHost}` : 'http://localhost:8080');
        redirectUri =
          map.get('google_redirect_uri') ||
          process.env.GOOGLE_REDIRECT_URI ||
          `${dynamicOrigin.replace(/\/$/, '')}/api/auth/google/callback`;
      }
    }

    if (!clientId) {
      return NextResponse.json(
        { error: 'Google Client ID is required to generate the authorization URL' },
        { status: 400 }
      );
    }

    if (redirectUri.toLowerCase().includes('wpmailsmtp.com')) {
      return NextResponse.json(
        {
          error:
            'Invalid Redirect URI: "https://connect.wpmailsmtp.com/google/" is exclusive to WordPress WP Mail SMTP and causes "The state parameter is empty". Please use your site callback: "http://localhost:8080/api/auth/google/callback" (or your production domain).',
        },
        { status: 400 }
      );
    }

    // Google OAuth2 scope for sending emails via Gmail API / SMTP
    const scopes = encodeURIComponent('https://mail.google.com/ https://www.googleapis.com/auth/gmail.send');
    const encodedRedirect = encodeURIComponent(redirectUri);

    // Secure state parameter to prevent empty state errors and enhance OAuth2 CSRF protection
    const stateObj = {
      source: 'neptune_admin_mailer',
      ts: Date.now(),
      nonce: Math.random().toString(36).substring(2, 10),
    };
    const state = Buffer.from(JSON.stringify(stateObj)).toString('base64url');

    const authUrl = `https://accounts.google.com/o/oauth2/v2/auth?client_id=${encodeURIComponent(
      clientId
    )}&redirect_uri=${encodedRedirect}&response_type=code&scope=${scopes}&access_type=offline&prompt=consent&state=${encodeURIComponent(
      state
    )}`;

    return NextResponse.json({
      success: true,
      authUrl,
      clientId,
      redirectUri,
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

/**
 * POST /api/auth/google
 * Exchanges authorization code for refresh token and access token, then saves in WebsiteSetting
 */
export async function POST(request: NextRequest) {
  const user = await authenticateRequest(request);
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await request.json();
    const { code, clientId: bodyClientId, clientSecret: bodyClientSecret, redirectUri: bodyRedirectUri } = body;

    if (!code) {
      return NextResponse.json({ error: 'Authorization code is required' }, { status: 400 });
    }

    // Load credentials from database settings if not in payload
    let clientId = bodyClientId;
    let clientSecret = bodyClientSecret;
    let redirectUri = bodyRedirectUri;

    if (!clientId || !clientSecret) {
      const settings = await prisma.websiteSetting.findMany({
        where: { key: { in: ['google_client_id', 'google_client_secret', 'google_redirect_uri'] } },
      });
      const map = new Map(settings.map((s) => [s.key, s.value]));
      if (!clientId) clientId = map.get('google_client_id') || process.env.GOOGLE_CLIENT_ID || '';
      if (!clientSecret) clientSecret = map.get('google_client_secret') || process.env.GOOGLE_CLIENT_SECRET || '';
      if (!redirectUri) {
        const reqProto = request.headers.get('x-forwarded-proto') || request.nextUrl.protocol.replace(':', '') || 'https';
        const reqHost = request.headers.get('host') || request.nextUrl.host;
        const dynamicOrigin = process.env.NEXT_PUBLIC_SITE_URL || (reqHost ? `${reqProto}://${reqHost}` : 'http://localhost:8080');
        redirectUri =
          map.get('google_redirect_uri') ||
          process.env.GOOGLE_REDIRECT_URI ||
          `${dynamicOrigin.replace(/\/$/, '')}/api/auth/google/callback`;
      }
    }

    if (!clientId || !clientSecret) {
      return NextResponse.json(
        { error: 'Google Client ID and Client Secret are required for token exchange' },
        { status: 400 }
      );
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
      return NextResponse.json(
        {
          error: tokenData.error_description || tokenData.error || 'Failed to exchange authorization code with Google',
          details: tokenData,
        },
        { status: 400 }
      );
    }

    // Persist tokens in database
    const updates: Promise<any>[] = [];

    if (tokenData.refresh_token) {
      updates.push(
        prisma.websiteSetting.upsert({
          where: { key: 'google_refresh_token' },
          update: { value: tokenData.refresh_token },
          create: { key: 'google_refresh_token', value: tokenData.refresh_token, group: 'email', isPublic: false },
        })
      );
    }

    if (tokenData.access_token) {
      updates.push(
        prisma.websiteSetting.upsert({
          where: { key: 'google_access_token' },
          update: { value: tokenData.access_token },
          create: { key: 'google_access_token', value: tokenData.access_token, group: 'email', isPublic: false },
        })
      );
    }

    // Ensure mailer_type is set to google_oauth2
    updates.push(
      prisma.websiteSetting.upsert({
        where: { key: 'mailer_type' },
        update: { value: 'google_oauth2' },
        create: { key: 'mailer_type', value: 'google_oauth2', group: 'email', isPublic: true },
      })
    );

    await Promise.all(updates);

    return NextResponse.json({
      success: true,
      message: 'Google Mailer successfully authorized and connected!',
      hasRefreshToken: !!tokenData.refresh_token,
      expiresIn: tokenData.expires_in,
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
