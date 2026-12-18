import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { authenticateRequest } from '@/lib/auth';
import { createAuditLog } from '@/lib/audit';
import { revalidateSite } from '@/lib/revalidateSite';

const SENSITIVE_SETTING_KEYS = new Set([
  'google_client_id',
  'google_client_secret',
  'google_refresh_token',
  'google_access_token',
  'google_redirect_uri',
  'mailer_type',
  'smtp_host',
  'smtp_port',
  'smtp_secure',
  'smtp_user',
  'smtp_pass',
  'smtp_sender_email',
  'smtp_sender_name',
  'mail_from_address',
  'mail_from_name',
  'mail_internal_recipient',
  'email_notifications_enabled',
  'email_user_confirmation_enabled',
  'ga4_measurement_id',
  'gtm_id',
  'recaptcha_site_key',
  'google_analytics_oauth_client_id',
  'google_analytics_oauth_client_secret',
  'google_analytics_oauth_redirect_uri',
  'google_analytics_refresh_token',
  'google_analytics_access_token',
  'google_analytics_token_expires_at',
  'google_analytics_connected_email',
  'google_ads_developer_token',
  'google_ads_customer_id',
  'google_ads_login_customer_id',
  'ga4_property_id',
  'gsc_site_url',
  'seo_robots_txt_mode',
  'seo_robots_txt_content',
  'seo_sitemap_xml_mode',
  'seo_sitemap_xml_content',
]);

export async function GET(request: NextRequest) {
  const user = await authenticateRequest(request);
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const group = searchParams.get('group');

  const where: any = {};
  if (group) where.group = group;

  try {
    const settings = await prisma.websiteSetting.findMany({ where });

    // Map into key-value dictionary as well as array
    const dictionary: Record<string, string> = {};
    for (const s of settings) {
      dictionary[s.key] = s.value;
    }

    return NextResponse.json({
      settings: dictionary,
      dictionary,
      list: settings,
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  const user = await authenticateRequest(request);
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await request.json();
    const { settings = {} } = body;

    const updatedKeys: string[] = [];

    for (const [key, value] of Object.entries(settings)) {
      if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
        const strVal = String(value);
        const isPrivate = SENSITIVE_SETTING_KEYS.has(key);
        await prisma.websiteSetting.upsert({
          where: { key },
          update: { value: strVal, isPublic: !isPrivate },
          create: {
            key,
            value: strVal,
            group: isPrivate ? 'email' : 'general',
            isPublic: !isPrivate,
          },
        });
        updatedKeys.push(key);
      }
    }

    await createAuditLog({
      userId: user.id,
      userName: user.name,
      action: 'UPDATE_SETTINGS',
      entityType: 'settings',
      details: { keys: updatedKeys },
    });

    revalidateSite();

    return NextResponse.json({ success: true, updatedKeys });
  } catch (error: any) {
    console.error('Update settings error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  return PUT(request);
}
