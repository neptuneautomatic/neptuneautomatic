import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { authenticateRequest } from '@/lib/auth';
import { createAuditLog } from '@/lib/audit';
import { revalidateSite } from '@/lib/revalidateSite';
import {
  getGoogleIntegrationConfig,
  getValidGoogleAccessToken,
  getAccessTokenForPlatform,
  listGscSites,
  inspectGscUrl,
  syncSearchConsoleData,
  syncGa4Data,
  syncGoogleAdsData,
  GoogleRange,
} from '@/lib/integrations/googleClient';

export const dynamic = 'force-dynamic';

const ALLOWED_CONFIG_KEYS = new Set([
  'google_analytics_oauth_client_id',
  'google_analytics_oauth_client_secret',
  'google_analytics_oauth_redirect_uri',
  'gsc_site_url',
  'gsc_verification_code',
  'ga4_property_id',
  'ga4_measurement_id',
  'gtm_id',
  'google_ads_developer_token',
  'google_ads_customer_id',
  'google_ads_login_customer_id',
  'google_ads_api_version',
  'google_ads_conversion_id',
  'google_sync_interval_hours',
]);

const PUBLIC_TRACKING_TAG_KEYS = new Set([
  'ga4_measurement_id',
  'gtm_id',
  'gsc_verification_code',
  'google_ads_conversion_id',
]);

function normalizeRange(raw: string | null): GoogleRange {
  if (raw === '7d' || raw === '28d' || raw === '30d' || raw === '90d') return raw;
  return '30d';
}

export async function GET(request: NextRequest) {
  const user = await authenticateRequest(request);
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const range = normalizeRange(new URL(request.url).searchParams.get('range'));
    const [cfg, snapshotRows, syncLogs, intervalRow] = await Promise.all([
      getGoogleIntegrationConfig(),
      prisma.googleIntegrationSnapshot.findMany({
        where: { dateRange: range },
        orderBy: { fetchedAt: 'desc' },
      }),
      prisma.googleIntegrationSyncLog.findMany({
        orderBy: { startedAt: 'desc' },
        take: 25,
      }),
      prisma.websiteSetting.findUnique({ where: { key: 'google_sync_interval_hours' } }),
    ]);

    const snapshots: Record<string, Record<string, { data: any; fetchedAt: string }>> = {
      gsc: {},
      ga4: {},
      ads: {},
    };

    for (const row of snapshotRows) {
      if (!snapshots[row.platform]) snapshots[row.platform] = {};
      try {
        snapshots[row.platform][row.metricGroup] = {
          data: JSON.parse(row.payloadJson),
          fetchedAt: row.fetchedAt.toISOString(),
        };
      } catch {
        snapshots[row.platform][row.metricGroup] = {
          data: null,
          fetchedAt: row.fetchedAt.toISOString(),
        };
      }
    }

    return NextResponse.json({
      range,
      config: {
        oauthClientId: cfg.oauthClientId,
        oauthClientSecretSet: Boolean(cfg.oauthClientSecret),
        oauthRedirectUri: cfg.oauthRedirectUri,
        hasRefreshToken: Boolean(cfg.refreshToken),
        connectedEmail: cfg.connectedEmail,
        gscSiteUrl: cfg.gscSiteUrl,
        gscVerificationCode: cfg.gscVerificationCode,
        ga4PropertyId: cfg.ga4PropertyId,
        ga4MeasurementId: cfg.ga4MeasurementId,
        gtmId: cfg.gtmId,
        adsDeveloperTokenSet: Boolean(cfg.adsDeveloperToken),
        adsCustomerId: cfg.adsCustomerId,
        adsLoginCustomerId: cfg.adsLoginCustomerId,
        adsApiVersion: cfg.adsApiVersion,
        adsConversionId: cfg.adsConversionId,
        serviceAccountConfigured: Boolean(cfg.serviceAccountJson),
        serviceAccountEmail: cfg.serviceAccountEmail,
        serviceAccountProject: cfg.serviceAccountProject,
        syncIntervalHours: intervalRow?.value || '0',
      },
      snapshots,
      syncLogs,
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
    const action = String(body?.action || '').trim();

    // -------------------------------------------------------------------------
    // 1. SAVE CREDENTIALS & TRACKING TAG SETTINGS
    // -------------------------------------------------------------------------
    if (action === 'save_config') {
      const settingsObj = body?.settings || {};
      const updatedKeys: string[] = [];

      for (const [key, rawValue] of Object.entries(settingsObj)) {
        if (!ALLOWED_CONFIG_KEYS.has(key)) continue;
        if (typeof rawValue !== 'string' && typeof rawValue !== 'number') continue;
        const val = String(rawValue).trim();
        if (val === '••••••••' || val === '********') continue;

        const isPublic = PUBLIC_TRACKING_TAG_KEYS.has(key);
        await prisma.websiteSetting.upsert({
          where: { key },
          update: { value: val, group: 'integrations', isPublic },
          create: { key, value: val, group: 'integrations', isPublic },
        });
        updatedKeys.push(key);
      }

      await createAuditLog({
        userId: user.id,
        userName: user.name,
        action: 'UPDATE_GOOGLE_INTEGRATIONS',
        entityType: 'integrations',
        details: { updatedKeys },
      });

      revalidateSite();

      return NextResponse.json({ success: true, updatedKeys });
    }

    // -------------------------------------------------------------------------
    // 2. LIST VERIFIED SEARCH CONSOLE SITES
    // -------------------------------------------------------------------------
    if (action === 'list_gsc_sites') {
      const cfg = await getGoogleIntegrationConfig();
      const accessToken = await getAccessTokenForPlatform(cfg, 'gsc');
      const sites = await listGscSites(accessToken);
      return NextResponse.json({ success: true, sites });
    }

    if (action === 'test_connection') {
      const platform = String(body?.platform || 'gsc') as 'gsc' | 'ga4' | 'ads';
      const cfg = await getGoogleIntegrationConfig();
      try {
        const token = await getAccessTokenForPlatform(cfg, platform);
        if (platform === 'gsc') {
          const sites = await listGscSites(token);
          return NextResponse.json({
            success: true,
            platform,
            message: `Search Console connection verified (${sites.length} accessible site properties).`,
            sitesCount: sites.length,
          });
        }
        if (platform === 'ga4') {
          if (!cfg.ga4PropertyId) {
            return NextResponse.json({ success: false, error: 'Authentication OK, but GA4 Property ID is not set.' }, { status: 400 });
          }
          const res = await fetch(`https://analyticsdata.googleapis.com/v1beta/properties/${cfg.ga4PropertyId}/metadata`, {
            headers: { Authorization: `Bearer ${token}` },
          });
          if (!res.ok) {
            const err = await res.json().catch(() => ({}));
            return NextResponse.json({ success: false, error: err?.error?.message || 'GA4 Property permission denied.' }, { status: 400 });
          }
          return NextResponse.json({ success: true, platform, message: `GA4 Property ${cfg.ga4PropertyId} verified.` });
        }
        // Ads check
        if (!cfg.adsDeveloperToken || !cfg.adsCustomerId) {
          return NextResponse.json(
            { success: false, error: 'OAuth is ready, but Google Ads Developer Token and Customer ID are required.' },
            { status: 400 }
          );
        }
        return NextResponse.json({
          success: true,
          platform,
          message: `Google Ads OAuth & Customer ID (${cfg.adsCustomerId}) ready for live query sync.`,
        });
      } catch (e: any) {
        return NextResponse.json({ success: false, error: e?.message || 'Connection test failed.' }, { status: 400 });
      }
    }

    if (action === 'inspect_url') {
      const cfg = await getGoogleIntegrationConfig();
      const accessToken = await getAccessTokenForPlatform(cfg, 'gsc');
      const inspection = await inspectGscUrl(accessToken, cfg.gscSiteUrl, String(body?.inspectionUrl || ''));
      return NextResponse.json({ success: true, inspection });
    }

    if (action === 'disconnect_platform') {
      const target = String(body?.target || 'all');
      const keysToRemove: string[] = [];
      if (target === 'oauth' || target === 'all') {
        keysToRemove.push(
          'google_analytics_refresh_token',
          'google_analytics_access_token',
          'google_analytics_token_expires_at',
          'google_analytics_connected_email'
        );
      }
      if (target === 'service_account' || target === 'all') {
        keysToRemove.push(
          'google_service_account_json',
          'google_service_account_email',
          'google_service_account_project'
        );
      }
      if (keysToRemove.length > 0) {
        await prisma.websiteSetting.deleteMany({ where: { key: { in: keysToRemove } } });
      }
      await createAuditLog({
        userId: user.id,
        userName: user.name,
        action: 'DISCONNECT_GOOGLE_AUTH',
        entityType: 'integrations',
        details: { target },
      });
      return NextResponse.json({ success: true, target });
    }

    // -------------------------------------------------------------------------
    // 3. SYNC LIVE TELEMETRY FROM GSC / GA4 / GOOGLE ADS APIs
    // -------------------------------------------------------------------------
    if (action === 'sync') {
      const platform = String(body?.platform || 'all') as 'all' | 'gsc' | 'ga4' | 'ads';
      const range = normalizeRange(body?.range || null);

      const syncLog = await prisma.googleIntegrationSyncLog.create({
        data: {
          platform,
          status: 'partial',
          dateRange: range,
          syncedByUserId: user.id,
        },
      });

      try {
        const cfg = await getGoogleIntegrationConfig();

        const targets: ('gsc' | 'ga4' | 'ads')[] =
          platform === 'all' ? ['gsc', 'ga4', 'ads'] : [platform];

        const results: Record<string, any> = {};
        const errors: Record<string, string> = {};
        let totalRecords = 0;

        await Promise.all(
          targets.map(async (target) => {
            try {
              const token = await getAccessTokenForPlatform(cfg, target);
              if (target === 'gsc') {
                const res = await syncSearchConsoleData(token, cfg.gscSiteUrl, range);
                results.gsc = res;
                totalRecords += res.recordsCount || 0;
              } else if (target === 'ga4') {
                const res = await syncGa4Data(token, cfg.ga4PropertyId, range);
                results.ga4 = res;
                totalRecords += res.recordsCount || 0;
              } else if (target === 'ads') {
                const res = await syncGoogleAdsData(token, cfg, range);
                results.ads = res;
                totalRecords += res.recordsCount || 0;
              }
            } catch (e: any) {
              errors[target] = e?.message || `Failed syncing ${target}`;
            }
          })
        );

        const errorCount = Object.keys(errors).length;
        const finalStatus =
          errorCount === 0 ? 'success' : errorCount < targets.length ? 'partial' : 'error';

        await prisma.googleIntegrationSyncLog.update({
          where: { id: syncLog.id },
          data: {
            status: finalStatus,
            recordsFetched: totalRecords,
            errorMessage: errorCount > 0 ? JSON.stringify(errors) : null,
            completedAt: new Date(),
          },
        });

        await createAuditLog({
          userId: user.id,
          userName: user.name,
          action: 'SYNC_GOOGLE_APIS',
          entityType: 'integrations',
          details: { platform, range, status: finalStatus, totalRecords, errors },
        });

        return NextResponse.json({
          success: finalStatus !== 'error',
          status: finalStatus,
          range,
          totalRecords,
          results,
          errors,
        });
      } catch (err: any) {
        await prisma.googleIntegrationSyncLog.update({
          where: { id: syncLog.id },
          data: {
            status: 'error',
            errorMessage: err?.message || 'Google OAuth / Sync failed',
            completedAt: new Date(),
          },
        });
        return NextResponse.json(
          { error: err?.message || 'Google sync failed' },
          { status: 400 }
        );
      }
    }

    return NextResponse.json({ error: `Unsupported action: ${action}` }, { status: 400 });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  const user = await authenticateRequest(request);
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const target = new URL(request.url).searchParams.get('target') || 'snapshots';

    if (target === 'disconnect') {
      await prisma.websiteSetting.deleteMany({
        where: {
          key: {
            in: [
              'google_analytics_refresh_token',
              'google_analytics_access_token',
              'google_analytics_token_expires_at',
              'google_analytics_connected_email',
            ],
          },
        },
      });
    }

    await prisma.$transaction([
      prisma.googleIntegrationSnapshot.deleteMany({}),
      prisma.googleIntegrationSyncLog.deleteMany({}),
    ]);

    return NextResponse.json({ success: true, target });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
