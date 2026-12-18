import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { authenticateRequest } from '@/lib/auth';
import { logAdminAudit } from '@/lib/audit';
import { EVENT_REGISTRY, FEATURE_INVENTORY } from '@/lib/tracking/eventRegistry';

export async function GET(request: NextRequest) {
  const user = await authenticateRequest(request);
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const settings = await prisma.trackingSetting.findMany();
    const settingsMap: Record<string, string> = {};
    settings.forEach((s) => {
      settingsMap[s.key] = s.value;
    });

    // Compute honest Tracking Coverage Monitor based on real DB activity & published pages
    const past7Days = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

    const [activeEventsList, lastEvent, publishedPagesCount, trackedPageUrls] = await Promise.all([
      prisma.trackingEvent.findMany({
        where: { timestamp: { gte: past7Days } },
        select: { eventName: true, metadataJson: true },
        distinct: ['eventName'],
      }),
      prisma.trackingEvent.findFirst({
        orderBy: { timestamp: 'desc' },
        select: { timestamp: true, eventName: true },
      }),
      prisma.page.count({ where: { status: 'published', deletedAt: null } }),
      prisma.trackingEvent.findMany({
        where: { eventName: 'page_view', timestamp: { gte: past7Days } },
        select: { pageUrl: true },
        distinct: ['pageUrl'],
      }),
    ]);

    const activeEventNames = new Set(activeEventsList.map((e) => e.eventName));

    const coverageReport = FEATURE_INVENTORY.map((feature) => {
      const isEventActive = activeEventNames.has(feature.expectedEvent);
      return {
        ...feature,
        trackedStatus: isEventActive ? 'Active (Events Recorded)' : 'Waiting for Visitor Events',
        healthScore: isEventActive ? 100 : 0,
      };
    });

    const overallCoveragePercent =
      coverageReport.length > 0
        ? Math.round((coverageReport.filter((c) => c.healthScore === 100).length / coverageReport.length) * 100)
        : 0;

    return NextResponse.json({
      settings: {
        tracking_enabled: settingsMap['tracking_enabled'] ?? 'true',
        session_timeout_minutes: settingsMap['session_timeout_minutes'] ?? '30',
        retention_days: settingsMap['retention_days'] ?? '365',
        anonymize_ip: settingsMap['anonymize_ip'] ?? 'true',
        excluded_paths: settingsMap['excluded_paths'] ?? '/admin*, /api/admin*',
        dead_click_threshold: settingsMap['dead_click_threshold'] ?? '2',
      },
      health: {
        trackingEnabled: (settingsMap['tracking_enabled'] ?? 'true') === 'true',
        lastEventReceivedAt: lastEvent?.timestamp || null,
        lastEventName: lastEvent?.eventName || null,
        publishedCmsPages: publishedPagesCount,
        observedTrackedUrls7d: trackedPageUrls.length,
      },
      eventsRegistry: Object.values(EVENT_REGISTRY),
      coverageReport,
      overallCoveragePercent,
    });
  } catch (err: any) {
    console.error('Error fetching tracking settings:', err);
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

    for (const [key, val] of Object.entries(body)) {
      await prisma.trackingSetting.upsert({
        where: { key },
        update: { value: String(val) },
        create: { key, value: String(val) },
      });
    }

    await logAdminAudit({
      req: request,
      userId: user.id,
      userName: user.name,
      action: 'TRACKING_CONFIG',
      entityType: 'tracking',
      details: body,
    });

    return NextResponse.json({ success: true, message: 'Tracking settings saved successfully.' });
  } catch (err: any) {
    console.error('Error saving tracking settings:', err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
