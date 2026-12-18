import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import { prisma } from '@/lib/prisma';
import { authenticateRequest } from '@/lib/auth';
import { createAuditLog } from '@/lib/audit';

export const dynamic = 'force-dynamic';

export async function POST(request: NextRequest) {
  const user = await authenticateRequest(request);
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const contentType = request.headers.get('content-type') || '';
    let fileName = 'credentials.json';
    let fileMime = 'application/json';
    let rawJsonText = '';
    let targetIntegration = 'auto';

    if (contentType.includes('multipart/form-data')) {
      const formData = await request.formData();
      const file = formData.get('file') as File | null;
      targetIntegration = String(formData.get('targetIntegration') || 'auto');

      if (!file) {
        return NextResponse.json({ error: 'No JSON credential file uploaded.' }, { status: 400 });
      }
      fileName = file.name || 'credentials.json';
      fileMime = file.type || '';

      if (!fileName.toLowerCase().endsWith('.json')) {
        return NextResponse.json(
          { error: 'Invalid file extension. Only Google Cloud .json credential files are allowed.' },
          { status: 400 }
        );
      }

      const allowedMimes = ['', 'application/json', 'text/json', 'text/plain', 'application/octet-stream'];
      if (fileMime && !allowedMimes.includes(fileMime.toLowerCase())) {
        return NextResponse.json(
          { error: `Unsupported file MIME type (${fileMime}). Upload a valid JSON file.` },
          { status: 400 }
        );
      }

      if (file.size > 512 * 1024) {
        return NextResponse.json({ error: 'JSON file exceeds 512KB limit.' }, { status: 400 });
      }

      rawJsonText = await file.text();
    } else {
      const body = await request.json();
      rawJsonText = typeof body.rawJson === 'string' ? body.rawJson : JSON.stringify(body.credentials || '');
      targetIntegration = String(body.targetIntegration || 'auto');
    }

    let parsed: any = null;
    try {
      parsed = JSON.parse(rawJsonText);
    } catch {
      return NextResponse.json({ error: 'Invalid JSON file: syntax parse error.' }, { status: 400 });
    }

    if (!parsed || typeof parsed !== 'object') {
      return NextResponse.json({ error: 'Invalid JSON credential object.' }, { status: 400 });
    }

    // Case A: Google Cloud Service Account JSON
    if (parsed.type === 'service_account') {
      const requiredFields = ['project_id', 'private_key', 'client_email', 'token_uri'];
      const missing = requiredFields.filter((f) => !parsed[f] || typeof parsed[f] !== 'string');
      if (missing.length > 0) {
        return NextResponse.json(
          { error: `Missing required Service Account fields: ${missing.join(', ')}` },
          { status: 400 }
        );
      }

      // Validate private key cryptographic signing capability without storing broken keys
      try {
        const signer = crypto.createSign('RSA-SHA256');
        signer.update('neptune-validation-check');
        signer.sign(parsed.private_key, 'base64');
      } catch {
        return NextResponse.json(
          { error: 'Invalid Service Account private_key: PEM RSA format validation failed.' },
          { status: 400 }
        );
      }

      // Notice Ads limitation accurately!
      const warnings: string[] = [];
      if (targetIntegration === 'ads') {
        warnings.push(
          'Google Ads API generally requires OAuth 2.0 User Authorization + a Google Ads Developer Token rather than standalone Service Account auth.'
        );
      } else {
        warnings.push(
          `Service Account verified (${parsed.client_email}). Ensure this email is granted Viewer/Read permission inside your Search Console property and GA4 Property Access Management.`
        );
      }

      await Promise.all([
        prisma.websiteSetting.upsert({
          where: { key: 'google_service_account_json' },
          update: { value: JSON.stringify(parsed), group: 'integrations', isPublic: false },
          create: { key: 'google_service_account_json', value: JSON.stringify(parsed), group: 'integrations', isPublic: false },
        }),
        prisma.websiteSetting.upsert({
          where: { key: 'google_service_account_email' },
          update: { value: parsed.client_email, group: 'integrations', isPublic: false },
          create: { key: 'google_service_account_email', value: parsed.client_email, group: 'integrations', isPublic: false },
        }),
        prisma.websiteSetting.upsert({
          where: { key: 'google_service_account_project' },
          update: { value: parsed.project_id, group: 'integrations', isPublic: false },
          create: { key: 'google_service_account_project', value: parsed.project_id, group: 'integrations', isPublic: false },
        }),
      ]);

      await createAuditLog({
        userId: user.id,
        userName: user.name,
        action: 'UPLOAD_GOOGLE_SERVICE_ACCOUNT',
        entityType: 'integrations',
        details: { clientEmail: parsed.client_email, projectId: parsed.project_id },
      });

      return NextResponse.json({
        success: true,
        credentialType: 'service_account',
        requiresOAuth: targetIntegration === 'ads',
        clientEmail: parsed.client_email,
        projectId: parsed.project_id,
        warnings,
        message: `Service Account JSON validated cleanly for ${parsed.client_email}.`,
      });
    }

    // Case B: OAuth 2.0 Client JSON (`web` or `installed`)
    const oauthNode = parsed.web || parsed.installed;
    if (oauthNode && typeof oauthNode === 'object') {
      if (!oauthNode.client_id || !oauthNode.client_secret) {
        return NextResponse.json(
          { error: 'OAuth 2.0 JSON missing required client_id or client_secret.' },
          { status: 400 }
        );
      }

      const redirectUri =
        Array.isArray(oauthNode.redirect_uris) && oauthNode.redirect_uris.length > 0
          ? oauthNode.redirect_uris[0]
          : '';

      const ops = [
        prisma.websiteSetting.upsert({
          where: { key: 'google_analytics_oauth_client_id' },
          update: { value: String(oauthNode.client_id), group: 'integrations', isPublic: false },
          create: { key: 'google_analytics_oauth_client_id', value: String(oauthNode.client_id), group: 'integrations', isPublic: false },
        }),
        prisma.websiteSetting.upsert({
          where: { key: 'google_analytics_oauth_client_secret' },
          update: { value: String(oauthNode.client_secret), group: 'integrations', isPublic: false },
          create: { key: 'google_analytics_oauth_client_secret', value: String(oauthNode.client_secret), group: 'integrations', isPublic: false },
        }),
      ];

      if (redirectUri) {
        ops.push(
          prisma.websiteSetting.upsert({
            where: { key: 'google_analytics_oauth_redirect_uri' },
            update: { value: String(redirectUri), group: 'integrations', isPublic: false },
            create: { key: 'google_analytics_oauth_redirect_uri', value: String(redirectUri), group: 'integrations', isPublic: false },
          })
        );
      }

      await Promise.all(ops);

      await createAuditLog({
        userId: user.id,
        userName: user.name,
        action: 'UPLOAD_GOOGLE_OAUTH_CLIENT',
        entityType: 'integrations',
        details: { clientIdPrefix: String(oauthNode.client_id).slice(0, 18) },
      });

      return NextResponse.json({
        success: true,
        credentialType: parsed.web ? 'oauth_web' : 'oauth_installed',
        requiresOAuth: true,
        clientId: oauthNode.client_id,
        redirectUri: redirectUri || undefined,
        message: 'OAuth 2.0 Client JSON validated and stored securely (secret masked). Click "Authorize Google APIs (OAuth)" to complete login consent.',
      });
    }

    return NextResponse.json(
      {
        error:
          'Unsupported credential JSON structure. Upload a Google Cloud Service Account key ("type": "service_account") or OAuth 2.0 Client JSON ("web" / "installed").',
      },
      { status: 400 }
    );
  } catch (err: any) {
    return NextResponse.json({ error: err.message || 'Failed validating JSON credentials.' }, { status: 500 });
  }
}
