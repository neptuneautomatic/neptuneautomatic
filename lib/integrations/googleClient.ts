import { prisma } from '@/lib/prisma';
import crypto from 'crypto';

export type GooglePlatform = 'gsc' | 'ga4' | 'ads';
export type GoogleRange = '7d' | '28d' | '30d' | '90d';

export interface GoogleIntegrationConfig {
  oauthClientId: string;
  oauthClientSecret: string;
  oauthRedirectUri: string;
  refreshToken: string;
  accessToken: string;
  tokenExpiresAt: number;
  connectedEmail: string;
  gscSiteUrl: string;
  gscVerificationCode: string;
  ga4PropertyId: string;
  ga4MeasurementId: string;
  gtmId: string;
  adsDeveloperToken: string;
  adsCustomerId: string;
  adsLoginCustomerId: string;
  adsApiVersion: string;
  adsConversionId: string;
  serviceAccountJson: string;
  serviceAccountEmail: string;
  serviceAccountProject: string;
}

export const GOOGLE_SETTING_KEYS = [
  'google_analytics_oauth_client_id',
  'google_analytics_oauth_client_secret',
  'google_analytics_oauth_redirect_uri',
  'google_analytics_refresh_token',
  'google_analytics_access_token',
  'google_analytics_token_expires_at',
  'google_analytics_connected_email',
  'google_client_id',
  'google_client_secret',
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
  'google_service_account_json',
  'google_service_account_email',
  'google_service_account_project',
  'google_sync_interval_hours',
] as const;

export async function getGoogleIntegrationConfig(): Promise<GoogleIntegrationConfig> {
  const rows = await prisma.websiteSetting.findMany({
    where: { key: { in: [...GOOGLE_SETTING_KEYS] } },
  });
  const map = new Map(rows.map((r) => [r.key, r.value]));

  return {
    oauthClientId:
      map.get('google_analytics_oauth_client_id') ||
      process.env.GOOGLE_ANALYTICS_CLIENT_ID ||
      map.get('google_client_id') ||
      process.env.GOOGLE_CLIENT_ID ||
      '',
    oauthClientSecret:
      map.get('google_analytics_oauth_client_secret') ||
      process.env.GOOGLE_ANALYTICS_CLIENT_SECRET ||
      map.get('google_client_secret') ||
      process.env.GOOGLE_CLIENT_SECRET ||
      '',
    oauthRedirectUri:
      map.get('google_analytics_oauth_redirect_uri') ||
      process.env.GOOGLE_ANALYTICS_REDIRECT_URI ||
      'http://localhost:8080/api/integrations/google/callback',
    refreshToken:
      map.get('google_analytics_refresh_token') ||
      process.env.GOOGLE_ANALYTICS_REFRESH_TOKEN ||
      '',
    accessToken: map.get('google_analytics_access_token') || '',
    tokenExpiresAt: Number(map.get('google_analytics_token_expires_at') || '0') || 0,
    connectedEmail: map.get('google_analytics_connected_email') || '',
    gscSiteUrl: map.get('gsc_site_url') || '',
    gscVerificationCode: map.get('gsc_verification_code') || '',
    ga4PropertyId: map.get('ga4_property_id') || '',
    ga4MeasurementId: map.get('ga4_measurement_id') || '',
    gtmId: map.get('gtm_id') || '',
    adsDeveloperToken:
      map.get('google_ads_developer_token') ||
      process.env.GOOGLE_ADS_DEVELOPER_TOKEN ||
      '',
    adsCustomerId: (map.get('google_ads_customer_id') || '').replace(/-/g, ''),
    adsLoginCustomerId: (map.get('google_ads_login_customer_id') || '').replace(/-/g, ''),
    adsApiVersion: map.get('google_ads_api_version') || 'v26',
    adsConversionId: map.get('google_ads_conversion_id') || '',
    serviceAccountJson: map.get('google_service_account_json') || '',
    serviceAccountEmail: map.get('google_service_account_email') || '',
    serviceAccountProject: map.get('google_service_account_project') || '',
  };
}

function base64UrlEncode(input: Buffer | string): string {
  const buf = Buffer.isBuffer(input) ? input : Buffer.from(input, 'utf8');
  return buf.toString('base64').replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');
}

export async function getServiceAccountAccessToken(
  serviceAccountJson: string,
  scope: string
): Promise<string> {
  const sa = JSON.parse(serviceAccountJson);
  const nowSec = Math.floor(Date.now() / 1000);
  const header = base64UrlEncode(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const claim = base64UrlEncode(
    JSON.stringify({
      iss: sa.client_email,
      scope,
      aud: sa.token_uri || 'https://oauth2.googleapis.com/token',
      iat: nowSec,
      exp: nowSec + 3600,
    })
  );
  const unsigned = `${header}.${claim}`;
  const signer = crypto.createSign('RSA-SHA256');
  signer.update(unsigned);
  const signature = base64UrlEncode(signer.sign(sa.private_key));
  const assertion = `${unsigned}.${signature}`;

  const res = await fetch(sa.token_uri || 'https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion,
    }),
    cache: 'no-store',
  });
  const data = await res.json();
  if (!res.ok || !data.access_token) {
    throw new Error(data.error_description || data.error || 'Service Account token exchange failed.');
  }
  return data.access_token;
}

export async function getAccessTokenForPlatform(
  cfg: GoogleIntegrationConfig,
  platform: GooglePlatform
): Promise<string> {
  if (cfg.refreshToken && cfg.oauthClientId && cfg.oauthClientSecret) {
    return getValidGoogleAccessToken(cfg);
  }
  if (cfg.serviceAccountJson) {
    if (platform === 'ads') {
      throw new Error(
        'Google Ads API requires OAuth 2.0 User Authorization and a Developer Token; a Service Account JSON cannot authorize Google Ads alone.'
      );
    }
    const scope =
      platform === 'gsc'
        ? 'https://www.googleapis.com/auth/webmasters.readonly'
        : 'https://www.googleapis.com/auth/analytics.readonly';
    return getServiceAccountAccessToken(cfg.serviceAccountJson, scope);
  }
  throw new Error(
    platform === 'ads'
      ? 'Google Ads requires OAuth 2.0 authorization. Upload OAuth credentials and click Authorize Google APIs.'
      : 'No active Google credentials configured. Upload Service Account JSON or connect Google OAuth 2.0.'
  );
}

export async function getValidGoogleAccessToken(
  cfg: GoogleIntegrationConfig
): Promise<string> {
  if (cfg.accessToken && cfg.tokenExpiresAt > Date.now() + 60_000) {
    return cfg.accessToken;
  }

  if (!cfg.refreshToken) {
    throw new Error(
      'Google Marketing OAuth is not authorized yet. Click "Authorize Google Search Console, GA4 & Ads" first.'
    );
  }
  if (!cfg.oauthClientId || !cfg.oauthClientSecret) {
    throw new Error(
      'Google Cloud OAuth Client ID and Client Secret are required to refresh access tokens.'
    );
  }

  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      client_id: cfg.oauthClientId,
      client_secret: cfg.oauthClientSecret,
      refresh_token: cfg.refreshToken,
      grant_type: 'refresh_token',
    }),
    cache: 'no-store',
  });

  const data = await res.json();
  if (!res.ok || !data.access_token) {
    throw new Error(
      data.error_description || data.error || 'Failed to refresh Google OAuth access token.'
    );
  }

  const expiresAt = Date.now() + Number(data.expires_in || 3500) * 1000;
  await Promise.all([
    prisma.websiteSetting.upsert({
      where: { key: 'google_analytics_access_token' },
      update: { value: data.access_token, group: 'integrations', isPublic: false },
      create: {
        key: 'google_analytics_access_token',
        value: data.access_token,
        group: 'integrations',
        isPublic: false,
      },
    }),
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
  ]);

  return data.access_token;
}

function getDateWindow(range: GoogleRange): {
  days: number;
  startDate: string;
  endDate: string;
  gscStartDate: string;
  gscEndDate: string;
} {
  const days = range === '7d' ? 7 : range === '28d' ? 28 : range === '90d' ? 90 : 30;
  const now = new Date();
  const end = new Date(now);
  const start = new Date(now);
  start.setDate(start.getDate() - days);

  // Search Console has a ~2 day lag for finalized daily numbers
  const gscEnd = new Date(now);
  gscEnd.setDate(gscEnd.getDate() - 1);
  const gscStart = new Date(gscEnd);
  gscStart.setDate(gscStart.getDate() - days);

  const fmt = (d: Date) => d.toISOString().slice(0, 10);
  return {
    days,
    startDate: fmt(start),
    endDate: fmt(end),
    gscStartDate: fmt(gscStart),
    gscEndDate: fmt(gscEnd),
  };
}

export async function saveIntegrationSnapshot(
  platform: GooglePlatform,
  metricGroup: string,
  dateRange: string,
  payload: unknown
) {
  await prisma.googleIntegrationSnapshot.upsert({
    where: {
      platform_metricGroup_dateRange: {
        platform,
        metricGroup,
        dateRange,
      },
    },
    update: {
      payloadJson: JSON.stringify(payload),
      fetchedAt: new Date(),
    },
    create: {
      platform,
      metricGroup,
      dateRange,
      payloadJson: JSON.stringify(payload),
      fetchedAt: new Date(),
    },
  });
}

// ============================================================================
// 1. GOOGLE SEARCH CONSOLE API (webmasters v3)
// ============================================================================

export async function listGscSites(accessToken: string) {
  const res = await fetch('https://www.googleapis.com/webmasters/v3/sites', {
    headers: { Authorization: `Bearer ${accessToken}` },
    cache: 'no-store',
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error?.message || 'Failed to fetch Search Console verified sites');
  }
  return data.siteEntry || [];
}

async function queryGsc(
  accessToken: string,
  siteUrl: string,
  startDate: string,
  endDate: string,
  dimensions: string[],
  rowLimit = 50
) {
  const endpoint = `https://www.googleapis.com/webmasters/v3/sites/${encodeURIComponent(
    siteUrl
  )}/searchAnalytics/query`;

  const res = await fetch(endpoint, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      startDate,
      endDate,
      dimensions,
      rowLimit,
      dataState: 'all',
    }),
    cache: 'no-store',
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error?.message || `GSC query failed (${dimensions.join(',')})`);
  }
  return (data.rows || []).map((row: any) => ({
    keys: row.keys || [],
    clicks: Number(row.clicks || 0),
    impressions: Number(row.impressions || 0),
    ctr: Number((Number(row.ctr || 0) * 100).toFixed(2)),
    position: Number(Number(row.position || 0).toFixed(2)),
  }));
}

export async function syncSearchConsoleData(
  accessToken: string,
  siteUrl: string,
  range: GoogleRange
) {
  if (!siteUrl) {
    throw new Error('Search Console Property URL (gsc_site_url) is not configured.');
  }

  const { gscStartDate, gscEndDate } = getDateWindow(range);

  const [dailyRows, queryRows, pageRows, deviceRows, countryRows, appearanceRows, sitemapsRes] =
    await Promise.all([
      queryGsc(accessToken, siteUrl, gscStartDate, gscEndDate, ['date'], 100),
      queryGsc(accessToken, siteUrl, gscStartDate, gscEndDate, ['query'], 50),
      queryGsc(accessToken, siteUrl, gscStartDate, gscEndDate, ['page'], 50),
      queryGsc(accessToken, siteUrl, gscStartDate, gscEndDate, ['device'], 10),
      queryGsc(accessToken, siteUrl, gscStartDate, gscEndDate, ['country'], 25),
      queryGsc(accessToken, siteUrl, gscStartDate, gscEndDate, ['searchAppearance'], 15),
      fetch(
        `https://www.googleapis.com/webmasters/v3/sites/${encodeURIComponent(siteUrl)}/sitemaps`,
        { headers: { Authorization: `Bearer ${accessToken}` }, cache: 'no-store' }
      )
        .then((r) => r.json())
        .catch(() => ({ sitemap: [] })),
    ]);

  const totalClicks = dailyRows.reduce((s: number, r: any) => s + r.clicks, 0);
  const totalImpressions = dailyRows.reduce((s: number, r: any) => s + r.impressions, 0);
  const avgCtr =
    totalImpressions > 0 ? Number(((totalClicks / totalImpressions) * 100).toFixed(2)) : 0;
  const weightedPos =
    totalImpressions > 0
      ? Number(
          (
            dailyRows.reduce((s: number, r: any) => s + r.position * r.impressions, 0) /
            totalImpressions
          ).toFixed(2)
        )
      : 0;

  const overview = {
    siteUrl,
    startDate: gscStartDate,
    endDate: gscEndDate,
    totalClicks,
    totalImpressions,
    avgCtr,
    avgPosition: weightedPos,
  };

  const daily = dailyRows.map((r: any) => ({
    date: r.keys[0],
    clicks: r.clicks,
    impressions: r.impressions,
    ctr: r.ctr,
    position: r.position,
  }));

  const queries = queryRows.map((r: any) => ({
    query: r.keys[0],
    clicks: r.clicks,
    impressions: r.impressions,
    ctr: r.ctr,
    position: r.position,
  }));

  const pages = pageRows.map((r: any) => ({
    page: r.keys[0],
    clicks: r.clicks,
    impressions: r.impressions,
    ctr: r.ctr,
    position: r.position,
  }));

  const devices = deviceRows.map((r: any) => ({
    device: r.keys[0],
    clicks: r.clicks,
    impressions: r.impressions,
    ctr: r.ctr,
    position: r.position,
  }));

  const countries = countryRows.map((r: any) => ({
    country: r.keys[0],
    clicks: r.clicks,
    impressions: r.impressions,
    ctr: r.ctr,
    position: r.position,
  }));

  const searchAppearance = appearanceRows.map((r: any) => ({
    appearance: r.keys[0],
    clicks: r.clicks,
    impressions: r.impressions,
    ctr: r.ctr,
  }));

  const sitemaps = (sitemapsRes?.sitemap || []).map((sm: any) => ({
    path: sm.path,
    lastSubmitted: sm.lastSubmitted,
    isPending: sm.isPending,
    isSitemapsIndex: sm.isSitemapsIndex,
    warnings: Number(sm.warnings || 0),
    errors: Number(sm.errors || 0),
    contents: sm.contents || [],
  }));

  await Promise.all([
    saveIntegrationSnapshot('gsc', 'overview', range, overview),
    saveIntegrationSnapshot('gsc', 'daily', range, daily),
    saveIntegrationSnapshot('gsc', 'queries', range, queries),
    saveIntegrationSnapshot('gsc', 'pages', range, pages),
    saveIntegrationSnapshot('gsc', 'devices', range, devices),
    saveIntegrationSnapshot('gsc', 'countries', range, countries),
    saveIntegrationSnapshot('gsc', 'appearance', range, searchAppearance),
    saveIntegrationSnapshot('gsc', 'sitemaps', range, sitemaps),
  ]);

  return {
    overview,
    daily,
    queries,
    pages,
    devices,
    countries,
    appearance: searchAppearance,
    sitemaps,
    recordsCount:
      daily.length + queries.length + pages.length + devices.length + countries.length + sitemaps.length,
  };
}

// ============================================================================
// 2. GOOGLE ANALYTICS 4 DATA API (analyticsdata v1beta)
// ============================================================================

async function runGa4Report(
  accessToken: string,
  propertyId: string,
  body: Record<string, any>
) {
  const cleanId = propertyId.replace(/^properties\//, '').trim();
  const res = await fetch(
    `https://analyticsdata.googleapis.com/v1beta/properties/${encodeURIComponent(
      cleanId
    )}:runReport`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
      cache: 'no-store',
    }
  );
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error?.message || 'GA4 runReport failed');
  }
  return data;
}

async function runGa4Realtime(accessToken: string, propertyId: string) {
  const cleanId = propertyId.replace(/^properties\//, '').trim();
  const res = await fetch(
    `https://analyticsdata.googleapis.com/v1beta/properties/${encodeURIComponent(
      cleanId
    )}:runRealtimeReport`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        dimensions: [{ name: 'country' }, { name: 'deviceCategory' }],
        metrics: [{ name: 'activeUsers' }],
      }),
      cache: 'no-store',
    }
  );
  if (!res.ok) return null;
  const data = await res.json();
  const rows = (data.rows || []).map((r: any) => ({
    country: r.dimensionValues?.[0]?.value || 'Unknown',
    device: r.dimensionValues?.[1]?.value || 'desktop',
    activeUsers: Number(r.metricValues?.[0]?.value || 0),
  }));
  const totalActiveUsers = rows.reduce((s: number, r: any) => s + r.activeUsers, 0);
  return { totalActiveUsers, rows };
}

export async function syncGa4Data(
  accessToken: string,
  propertyId: string,
  range: GoogleRange
) {
  if (!propertyId) {
    throw new Error('GA4 Numeric Property ID (ga4_property_id) is not configured.');
  }

  const { startDate, endDate } = getDateWindow(range);
  const dateRanges = [{ startDate, endDate }];

  const [dailyRaw, pagesRaw, channelsRaw, countriesRaw, devicesRaw, eventsRaw, realtime] =
    await Promise.all([
      runGa4Report(accessToken, propertyId, {
        dateRanges,
        dimensions: [{ name: 'date' }],
        metrics: [
          { name: 'activeUsers' },
          { name: 'newUsers' },
          { name: 'sessions' },
          { name: 'screenPageViews' },
          { name: 'averageSessionDuration' },
          { name: 'bounceRate' },
          { name: 'engagementRate' },
          { name: 'conversions' },
          { name: 'eventCount' },
        ],
        orderBys: [{ dimension: { dimensionName: 'date' } }],
        limit: 100,
      }),
      runGa4Report(accessToken, propertyId, {
        dateRanges,
        dimensions: [{ name: 'pagePath' }, { name: 'pageTitle' }],
        metrics: [
          { name: 'screenPageViews' },
          { name: 'activeUsers' },
          { name: 'averageSessionDuration' },
          { name: 'bounceRate' },
        ],
        orderBys: [{ metric: { metricName: 'screenPageViews' }, desc: true }],
        limit: 50,
      }),
      runGa4Report(accessToken, propertyId, {
        dateRanges,
        dimensions: [{ name: 'sessionDefaultChannelGroup' }, { name: 'sessionSourceMedium' }],
        metrics: [
          { name: 'sessions' },
          { name: 'activeUsers' },
          { name: 'engagementRate' },
          { name: 'conversions' },
        ],
        orderBys: [{ metric: { metricName: 'sessions' }, desc: true }],
        limit: 30,
      }),
      runGa4Report(accessToken, propertyId, {
        dateRanges,
        dimensions: [{ name: 'country' }, { name: 'city' }],
        metrics: [{ name: 'activeUsers' }, { name: 'sessions' }],
        orderBys: [{ metric: { metricName: 'activeUsers' }, desc: true }],
        limit: 30,
      }),
      runGa4Report(accessToken, propertyId, {
        dateRanges,
        dimensions: [{ name: 'deviceCategory' }, { name: 'browser' }],
        metrics: [{ name: 'activeUsers' }, { name: 'sessions' }],
        orderBys: [{ metric: { metricName: 'sessions' }, desc: true }],
        limit: 20,
      }),
      runGa4Report(accessToken, propertyId, {
        dateRanges,
        dimensions: [{ name: 'eventName' }],
        metrics: [{ name: 'eventCount' }, { name: 'totalUsers' }, { name: 'conversions' }],
        orderBys: [{ metric: { metricName: 'eventCount' }, desc: true }],
        limit: 40,
      }),
      runGa4Realtime(accessToken, propertyId),
    ]);

  const daily = (dailyRaw.rows || []).map((r: any) => {
    const rawDate = r.dimensionValues?.[0]?.value || '';
    const formattedDate =
      rawDate.length === 8
        ? `${rawDate.slice(0, 4)}-${rawDate.slice(4, 6)}-${rawDate.slice(6, 8)}`
        : rawDate;
    const m = r.metricValues || [];
    return {
      date: formattedDate,
      activeUsers: Number(m[0]?.value || 0),
      newUsers: Number(m[1]?.value || 0),
      sessions: Number(m[2]?.value || 0),
      pageViews: Number(m[3]?.value || 0),
      avgSessionDuration: Number(Number(m[4]?.value || 0).toFixed(1)),
      bounceRate: Number((Number(m[5]?.value || 0) * 100).toFixed(2)),
      engagementRate: Number((Number(m[6]?.value || 0) * 100).toFixed(2)),
      conversions: Number(m[7]?.value || 0),
      eventCount: Number(m[8]?.value || 0),
    };
  });

  const totals = daily.reduce(
    (acc: any, row: any) => {
      acc.activeUsers += row.activeUsers;
      acc.newUsers += row.newUsers;
      acc.sessions += row.sessions;
      acc.pageViews += row.pageViews;
      acc.conversions += row.conversions;
      acc.eventCount += row.eventCount;
      acc.weightedDuration += row.avgSessionDuration * row.sessions;
      acc.weightedBounce += row.bounceRate * row.sessions;
      acc.weightedEngagement += row.engagementRate * row.sessions;
      return acc;
    },
    {
      activeUsers: 0,
      newUsers: 0,
      sessions: 0,
      pageViews: 0,
      conversions: 0,
      eventCount: 0,
      weightedDuration: 0,
      weightedBounce: 0,
      weightedEngagement: 0,
    }
  );

  const overview = {
    propertyId,
    startDate,
    endDate,
    activeUsers: totals.activeUsers,
    newUsers: totals.newUsers,
    sessions: totals.sessions,
    pageViews: totals.pageViews,
    conversions: totals.conversions,
    eventCount: totals.eventCount,
    avgSessionDuration:
      totals.sessions > 0 ? Math.round(totals.weightedDuration / totals.sessions) : 0,
    bounceRate:
      totals.sessions > 0 ? Number((totals.weightedBounce / totals.sessions).toFixed(2)) : 0,
    engagementRate:
      totals.sessions > 0
        ? Number((totals.weightedEngagement / totals.sessions).toFixed(2))
        : 0,
    realtimeActiveUsers: realtime?.totalActiveUsers ?? 0,
  };

  const pages = (pagesRaw.rows || []).map((r: any) => ({
    pagePath: r.dimensionValues?.[0]?.value || '/',
    pageTitle: r.dimensionValues?.[1]?.value || '',
    pageViews: Number(r.metricValues?.[0]?.value || 0),
    activeUsers: Number(r.metricValues?.[1]?.value || 0),
    avgSessionDuration: Number(Number(r.metricValues?.[2]?.value || 0).toFixed(1)),
    bounceRate: Number((Number(r.metricValues?.[3]?.value || 0) * 100).toFixed(2)),
  }));

  const channels = (channelsRaw.rows || []).map((r: any) => ({
    channelGroup: r.dimensionValues?.[0]?.value || 'Direct',
    sourceMedium: r.dimensionValues?.[1]?.value || '(direct) / (none)',
    sessions: Number(r.metricValues?.[0]?.value || 0),
    activeUsers: Number(r.metricValues?.[1]?.value || 0),
    engagementRate: Number((Number(r.metricValues?.[2]?.value || 0) * 100).toFixed(2)),
    conversions: Number(r.metricValues?.[3]?.value || 0),
  }));

  const countries = (countriesRaw.rows || []).map((r: any) => ({
    country: r.dimensionValues?.[0]?.value || 'Unknown',
    city: r.dimensionValues?.[1]?.value || '-',
    activeUsers: Number(r.metricValues?.[0]?.value || 0),
    sessions: Number(r.metricValues?.[1]?.value || 0),
  }));

  const devices = (devicesRaw.rows || []).map((r: any) => ({
    device: r.dimensionValues?.[0]?.value || 'desktop',
    browser: r.dimensionValues?.[1]?.value || 'Unknown',
    activeUsers: Number(r.metricValues?.[0]?.value || 0),
    sessions: Number(r.metricValues?.[1]?.value || 0),
  }));

  const events = (eventsRaw.rows || []).map((r: any) => ({
    eventName: r.dimensionValues?.[0]?.value || 'unknown',
    eventCount: Number(r.metricValues?.[0]?.value || 0),
    totalUsers: Number(r.metricValues?.[1]?.value || 0),
    conversions: Number(r.metricValues?.[2]?.value || 0),
  }));

  await Promise.all([
    saveIntegrationSnapshot('ga4', 'overview', range, overview),
    saveIntegrationSnapshot('ga4', 'daily', range, daily),
    saveIntegrationSnapshot('ga4', 'pages', range, pages),
    saveIntegrationSnapshot('ga4', 'channels', range, channels),
    saveIntegrationSnapshot('ga4', 'countries', range, countries),
    saveIntegrationSnapshot('ga4', 'devices', range, devices),
    saveIntegrationSnapshot('ga4', 'events', range, events),
    saveIntegrationSnapshot('ga4', 'realtime', range, realtime || { totalActiveUsers: 0, rows: [] }),
  ]);

  return {
    overview,
    daily,
    pages,
    channels,
    countries,
    devices,
    events,
    realtime: realtime || { totalActiveUsers: 0, rows: [] },
    recordsCount:
      daily.length + pages.length + channels.length + countries.length + devices.length + events.length,
  };
}

// ============================================================================
// 3. GOOGLE ADS API (v26 GAQL REST Search)
// ============================================================================

async function queryGoogleAdsGaql(
  accessToken: string,
  cfg: GoogleIntegrationConfig,
  query: string
) {
  const version = cfg.adsApiVersion || 'v26';
  const customerId = cfg.adsCustomerId.replace(/-/g, '').trim();
  const headers: Record<string, string> = {
    Authorization: `Bearer ${accessToken}`,
    'developer-token': cfg.adsDeveloperToken,
    'Content-Type': 'application/json',
  };
  if (cfg.adsLoginCustomerId) {
    headers['login-customer-id'] = cfg.adsLoginCustomerId.replace(/-/g, '').trim();
  }

  const res = await fetch(
    `https://googleads.googleapis.com/${version}/customers/${encodeURIComponent(
      customerId
    )}/googleAds:search`,
    {
      method: 'POST',
      headers,
      body: JSON.stringify({ query }),
      cache: 'no-store',
    }
  );
  const data = await res.json();
  if (!res.ok) {
    const errDetail =
      data?.error?.details?.[0]?.errors?.[0]?.message ||
      data?.error?.message ||
      'Google Ads GAQL query failed';
    throw new Error(errDetail);
  }
  return data.results || [];
}

function getAdsDateClause(range: GoogleRange): string {
  if (range === '7d') return 'segments.date DURING LAST_7_DAYS';
  if (range === '30d' || range === '28d') return 'segments.date DURING LAST_30_DAYS';
  const { startDate, endDate } = getDateWindow(range);
  return `segments.date BETWEEN '${startDate}' AND '${endDate}'`;
}

export async function syncGoogleAdsData(
  accessToken: string,
  cfg: GoogleIntegrationConfig,
  range: GoogleRange
) {
  if (!cfg.adsDeveloperToken || !cfg.adsCustomerId) {
    throw new Error(
      'Google Ads Developer Token and Customer ID are required to fetch campaign telemetry.'
    );
  }

  const dateClause = getAdsDateClause(range);

  const [campaignRows, dailyRows, adGroupRows, keywordRows, deviceRows] = await Promise.all([
    queryGoogleAdsGaql(
      accessToken,
      cfg,
      `SELECT campaign.id, campaign.name, campaign.status, campaign.advertising_channel_type, metrics.impressions, metrics.clicks, metrics.ctr, metrics.average_cpc, metrics.cost_micros, metrics.conversions, metrics.conversions_value, metrics.cost_per_conversion FROM campaign WHERE ${dateClause} ORDER BY metrics.cost_micros DESC LIMIT 50`
    ),
    queryGoogleAdsGaql(
      accessToken,
      cfg,
      `SELECT segments.date, metrics.impressions, metrics.clicks, metrics.cost_micros, metrics.conversions, metrics.conversions_value FROM customer WHERE ${dateClause} ORDER BY segments.date ASC`
    ),
    queryGoogleAdsGaql(
      accessToken,
      cfg,
      `SELECT ad_group.id, ad_group.name, ad_group.status, campaign.name, metrics.impressions, metrics.clicks, metrics.cost_micros, metrics.conversions FROM ad_group WHERE ${dateClause} ORDER BY metrics.impressions DESC LIMIT 50`
    ),
    queryGoogleAdsGaql(
      accessToken,
      cfg,
      `SELECT ad_group_criterion.keyword.text, ad_group_criterion.keyword.match_type, campaign.name, metrics.impressions, metrics.clicks, metrics.ctr, metrics.average_cpc, metrics.cost_micros, metrics.conversions FROM keyword_view WHERE ${dateClause} ORDER BY metrics.clicks DESC LIMIT 50`
    ).catch(() => []),
    queryGoogleAdsGaql(
      accessToken,
      cfg,
      `SELECT segments.device, metrics.impressions, metrics.clicks, metrics.cost_micros, metrics.conversions FROM customer WHERE ${dateClause}`
    ).catch(() => []),
  ]);

  const toCost = (micros: any) => Number((Number(micros || 0) / 1_000_000).toFixed(2));

  const campaigns = campaignRows.map((row: any) => ({
    id: row.campaign?.id,
    name: row.campaign?.name || 'Campaign',
    status: row.campaign?.status || 'UNKNOWN',
    channelType: row.campaign?.advertisingChannelType || 'SEARCH',
    impressions: Number(row.metrics?.impressions || 0),
    clicks: Number(row.metrics?.clicks || 0),
    ctr: Number((Number(row.metrics?.ctr || 0) * 100).toFixed(2)),
    avgCpc: toCost(row.metrics?.averageCpc),
    cost: toCost(row.metrics?.costMicros),
    conversions: Number(Number(row.metrics?.conversions || 0).toFixed(2)),
    conversionValue: Number(Number(row.metrics?.conversionsValue || 0).toFixed(2)),
    costPerConversion: toCost(row.metrics?.costPerConversion),
  }));

  const daily = dailyRows.map((row: any) => ({
    date: row.segments?.date,
    impressions: Number(row.metrics?.impressions || 0),
    clicks: Number(row.metrics?.clicks || 0),
    cost: toCost(row.metrics?.costMicros),
    conversions: Number(Number(row.metrics?.conversions || 0).toFixed(2)),
    conversionValue: Number(Number(row.metrics?.conversionsValue || 0).toFixed(2)),
  }));

  const adGroups = adGroupRows.map((row: any) => ({
    id: row.adGroup?.id,
    name: row.adGroup?.name || 'Ad Group',
    status: row.adGroup?.status || 'UNKNOWN',
    campaignName: row.campaign?.name || '',
    impressions: Number(row.metrics?.impressions || 0),
    clicks: Number(row.metrics?.clicks || 0),
    cost: toCost(row.metrics?.costMicros),
    conversions: Number(Number(row.metrics?.conversions || 0).toFixed(2)),
  }));

  const keywords = keywordRows.map((row: any) => ({
    keyword: row.adGroupCriterion?.keyword?.text || '',
    matchType: row.adGroupCriterion?.keyword?.matchType || 'BROAD',
    campaignName: row.campaign?.name || '',
    impressions: Number(row.metrics?.impressions || 0),
    clicks: Number(row.metrics?.clicks || 0),
    ctr: Number((Number(row.metrics?.ctr || 0) * 100).toFixed(2)),
    avgCpc: toCost(row.metrics?.averageCpc),
    cost: toCost(row.metrics?.costMicros),
    conversions: Number(Number(row.metrics?.conversions || 0).toFixed(2)),
  }));

  const devices = deviceRows.map((row: any) => ({
    device: row.segments?.device || 'UNKNOWN',
    impressions: Number(row.metrics?.impressions || 0),
    clicks: Number(row.metrics?.clicks || 0),
    cost: toCost(row.metrics?.costMicros),
    conversions: Number(Number(row.metrics?.conversions || 0).toFixed(2)),
  }));

  const totalImpressions = campaigns.reduce((s: number, c: any) => s + c.impressions, 0);
  const totalClicks = campaigns.reduce((s: number, c: any) => s + c.clicks, 0);
  const totalCost = Number(campaigns.reduce((s: number, c: any) => s + c.cost, 0).toFixed(2));
  const totalConversions = Number(
    campaigns.reduce((s: number, c: any) => s + c.conversions, 0).toFixed(2)
  );
  const totalConversionValue = Number(
    campaigns.reduce((s: number, c: any) => s + c.conversionValue, 0).toFixed(2)
  );

  const overview = {
    customerId: cfg.adsCustomerId,
    impressions: totalImpressions,
    clicks: totalClicks,
    ctr:
      totalImpressions > 0 ? Number(((totalClicks / totalImpressions) * 100).toFixed(2)) : 0,
    avgCpc: totalClicks > 0 ? Number((totalCost / totalClicks).toFixed(2)) : 0,
    cost: totalCost,
    conversions: totalConversions,
    conversionValue: totalConversionValue,
    costPerConversion:
      totalConversions > 0 ? Number((totalCost / totalConversions).toFixed(2)) : 0,
    roas: totalCost > 0 ? Number((totalConversionValue / totalCost).toFixed(2)) : 0,
  };

  await Promise.all([
    saveIntegrationSnapshot('ads', 'overview', range, overview),
    saveIntegrationSnapshot('ads', 'daily', range, daily),
    saveIntegrationSnapshot('ads', 'campaigns', range, campaigns),
    saveIntegrationSnapshot('ads', 'ad_groups', range, adGroups),
    saveIntegrationSnapshot('ads', 'keywords', range, keywords),
    saveIntegrationSnapshot('ads', 'devices', range, devices),
  ]);

  return {
    overview,
    daily,
    campaigns,
    adGroups,
    keywords,
    devices,
    recordsCount:
      daily.length + campaigns.length + adGroups.length + keywords.length + devices.length,
  };
}

export async function inspectGscUrl(
  accessToken: string,
  siteUrl: string,
  inspectionUrl: string
) {
  if (!siteUrl || !inspectionUrl) {
    throw new Error('Both Search Console property siteUrl and URL to inspect are required.');
  }
  const res = await fetch('https://searchconsole.googleapis.com/v1/urlInspection/index:inspect', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ inspectionUrl, siteUrl, languageCode: 'en-US' }),
    cache: 'no-store',
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error?.message || 'Search Console URL Inspection request failed.');
  }
  return data.inspectionResult || data;
}
