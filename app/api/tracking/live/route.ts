import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { authenticateRequest } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const user = await authenticateRequest(request);
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const activeThreshold = new Date(Date.now() - 15 * 60 * 1000); // Active in last 15 minutes

    // Fetch active sessions
    const activeSessions = await prisma.session.findMany({
      where: {
        lastActivityAt: { gte: activeThreshold },
      },
      include: {
        visitor: {
          select: {
            id: true,
            anonymousId: true,
            visitorType: true,
            deviceType: true,
            browser: true,
            os: true,
            initialReferrer: true,
          },
        },
      },
      orderBy: { lastActivityAt: 'desc' },
      take: 50,
    });

    // Recent 40 live events
    const recentEvents = await prisma.trackingEvent.findMany({
      where: {
        timestamp: { gte: activeThreshold },
      },
      orderBy: { timestamp: 'desc' },
      take: 40,
    });

    // Group active pages
    const activePagesMap: Record<string, { pageUrl: string; activeVisitors: number }> = {};
    for (const s of activeSessions) {
      const page = s.exitPage || s.landingPage || '/';
      if (!activePagesMap[page]) {
        activePagesMap[page] = { pageUrl: page, activeVisitors: 0 };
      }
      activePagesMap[page].activeVisitors++;
    }

    const activePages = Object.values(activePagesMap).sort((a, b) => b.activeVisitors - a.activeVisitors);

    // Active devices breakdown
    const devices = {
      desktop: activeSessions.filter((s) => s.deviceType === 'desktop').length,
      mobile: activeSessions.filter((s) => s.deviceType === 'mobile').length,
      tablet: activeSessions.filter((s) => s.deviceType === 'tablet').length,
    };

    return NextResponse.json({
      success: true,
      timestamp: new Date().toISOString(),
      activeVisitorsCount: activeSessions.length,
      devices,
      activePages,
      activeSessions: activeSessions.map((s) => ({
        id: s.id,
        sessionId: s.sessionId,
        visitorId: s.visitor.anonymousId,
        visitorType: s.visitor.visitorType,
        currentPage: s.exitPage || s.landingPage,
        landingPage: s.landingPage,
        trafficSource: s.trafficSource,
        deviceType: s.deviceType,
        browser: s.browser,
        os: s.os,
        pageViews: s.pageViewsCount,
        eventsCount: s.eventsCount,
        durationSeconds: s.durationSeconds,
        startedAt: s.startedAt,
        lastActivityAt: s.lastActivityAt,
        status: s.status,
      })),
      recentEvents: recentEvents.map((e) => ({
        id: e.id,
        eventName: e.eventName,
        eventCategory: e.eventCategory,
        label: e.eventLabel,
        pageUrl: e.pageUrl,
        elementText: e.elementText,
        deviceType: e.deviceType,
        timestamp: e.timestamp,
        status: e.status,
      })),
    });
  } catch (err: any) {
    console.error('Error in live activity endpoint:', err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
