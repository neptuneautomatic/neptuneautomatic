import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { authenticateRequest } from '@/lib/auth';
import { FEATURE_INVENTORY } from '@/lib/tracking/eventRegistry';

export const dynamic = 'force-dynamic';

function getRangeDates(range: string, customStart?: string | null, customEnd?: string | null): { start: Date; end: Date } {
  const now = new Date();
  const end = customEnd ? new Date(customEnd) : now;

  if (range === 'today') {
    const start = new Date(now);
    start.setHours(0, 0, 0, 0);
    return { start, end };
  }
  if (range === 'yesterday') {
    const start = new Date(now);
    start.setDate(start.getDate() - 1);
    start.setHours(0, 0, 0, 0);
    const yesterdayEnd = new Date(start);
    yesterdayEnd.setHours(23, 59, 59, 999);
    return { start, end: yesterdayEnd };
  }
  if (range === '7d') {
    const start = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    return { start, end };
  }
  if (range === '14d') {
    const start = new Date(now.getTime() - 14 * 24 * 60 * 60 * 1000);
    return { start, end };
  }
  if (range === '30d') {
    const start = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    return { start, end };
  }
  if (range === '90d') {
    const start = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);
    return { start, end };
  }
  if (range === 'this_month') {
    const start = new Date(now.getFullYear(), now.getMonth(), 1);
    return { start, end };
  }
  if (range === 'prev_month') {
    const start = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const prevEnd = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59, 999);
    return { start, end: prevEnd };
  }
  if (customStart) {
    return { start: new Date(customStart), end };
  }

  // Default to 30 days
  const start = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
  return { start, end };
}

export async function GET(request: NextRequest) {
  const user = await authenticateRequest(request);
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const view = searchParams.get('view') || 'overview';
    const range = searchParams.get('range') || '30d';
    const customStart = searchParams.get('startDate');
    const customEnd = searchParams.get('endDate');
    const limit = parseInt(searchParams.get('limit') || '50', 10);
    const page = parseInt(searchParams.get('page') || '1', 10);
    const targetPageUrl = searchParams.get('pageUrl');
    const deviceFilter = searchParams.get('deviceType');
    const browserFilter = searchParams.get('browser');
    const osFilter = searchParams.get('os');
    const sourceFilter = searchParams.get('trafficSource');
    const campaignFilter = searchParams.get('campaign');
    const landingFilter = searchParams.get('landingPage');
    const eventFilter = searchParams.get('eventName');
    const comparePrev = searchParams.get('comparePrev') === '1';

    const { start, end } = getRangeDates(range, customStart, customEnd);
    const periodMs = Math.max(60000, end.getTime() - start.getTime());
    const prevStart = new Date(start.getTime() - periodMs);
    const prevEnd = new Date(start.getTime());

    const sessionDimWhere: any = {};
    if (deviceFilter && deviceFilter !== 'all') sessionDimWhere.deviceType = deviceFilter;
    if (browserFilter && browserFilter !== 'all') sessionDimWhere.browser = browserFilter;
    if (osFilter && osFilter !== 'all') sessionDimWhere.os = osFilter;
    if (sourceFilter && sourceFilter !== 'all') sessionDimWhere.trafficSource = sourceFilter;
    if (campaignFilter && campaignFilter !== 'all') sessionDimWhere.utmCampaign = campaignFilter;
    if (landingFilter && landingFilter.trim()) sessionDimWhere.landingPage = { contains: landingFilter.trim() };

    const eventDimWhere: any = {};
    if (deviceFilter && deviceFilter !== 'all') eventDimWhere.deviceType = deviceFilter;
    if (eventFilter && eventFilter !== 'all') eventDimWhere.eventName = eventFilter;

    // -------------------------------------------------------------------------
    // 1. OVERVIEW VIEW
    // -------------------------------------------------------------------------
    if (view === 'overview') {
      const [
        totalSessions,
        totalVisitors,
        newVisitors,
        returningVisitors,
        totalEvents,
        pageViews,
        bouncedSessions,
        totalConversions,
        sessionsDurationAgg,
      ] = await Promise.all([
        prisma.session.count({ where: { startedAt: { gte: start, lte: end }, ...sessionDimWhere } }),
        prisma.visitor.count({ where: { lastSeenAt: { gte: start, lte: end } } }),
        prisma.visitor.count({ where: { firstSeenAt: { gte: start, lte: end }, visitorType: 'new' } }),
        prisma.visitor.count({ where: { lastSeenAt: { gte: start, lte: end }, visitorType: 'returning' } }),
        prisma.trackingEvent.count({ where: { timestamp: { gte: start, lte: end }, ...eventDimWhere } }),
        prisma.trackingEvent.count({ where: { timestamp: { gte: start, lte: end }, eventName: 'page_view', ...eventDimWhere } }),
        prisma.session.count({ where: { startedAt: { gte: start, lte: end }, isBounce: true, ...sessionDimWhere } }),
        prisma.conversionLog.count({ where: { createdAt: { gte: start, lte: end } } }),
        prisma.session.aggregate({
          where: { startedAt: { gte: start, lte: end }, ...sessionDimWhere },
          _avg: { durationSeconds: true },
        }),
      ]);

      let comparison: any = null;
      if (comparePrev) {
        const [prevSessions, prevViews, prevConversions] = await Promise.all([
          prisma.session.count({ where: { startedAt: { gte: prevStart, lte: prevEnd }, ...sessionDimWhere } }),
          prisma.trackingEvent.count({ where: { timestamp: { gte: prevStart, lte: prevEnd }, eventName: 'page_view', ...eventDimWhere } }),
          prisma.conversionLog.count({ where: { createdAt: { gte: prevStart, lte: prevEnd } } }),
        ]);
        comparison = {
          prevSessions,
          prevViews,
          prevConversions,
          sessionsDeltaPct: prevSessions > 0 ? Math.round(((totalSessions - prevSessions) / prevSessions) * 100) : null,
          viewsDeltaPct: prevViews > 0 ? Math.round(((pageViews - prevViews) / prevViews) * 100) : null,
        };
      }

      const avgDuration = Math.round(sessionsDurationAgg._avg.durationSeconds || 0);
      const bounceRate = totalSessions > 0 ? Math.round((bouncedSessions / totalSessions) * 100) : 0;
      const conversionRate = totalSessions > 0 ? Number(((totalConversions / totalSessions) * 100).toFixed(2)) : 0;
      const pagesPerSession = totalSessions > 0 ? Number((pageViews / totalSessions).toFixed(2)) : 0;

      // Top Pages
      const topPagesRaw = await prisma.trackingEvent.groupBy({
        by: ['pageUrl'],
        where: { timestamp: { gte: start, lte: end }, eventName: 'page_view' },
        _count: { pageUrl: true },
        orderBy: { _count: { pageUrl: 'desc' } },
        take: 8,
      });

      // Top Traffic Sources
      const trafficSourcesRaw = await prisma.session.groupBy({
        by: ['trafficSource'],
        where: { startedAt: { gte: start, lte: end } },
        _count: { trafficSource: true },
        orderBy: { _count: { trafficSource: 'desc' } },
      });

      // Device Breakdown
      const devicesRaw = await prisma.session.groupBy({
        by: ['deviceType'],
        where: { startedAt: { gte: start, lte: end } },
        _count: { deviceType: true },
      });

      // Recent 10 Conversions
      const recentConversions = await prisma.conversionLog.findMany({
        where: { createdAt: { gte: start, lte: end } },
        include: {
          session: {
            select: { sessionId: true, trafficSource: true, deviceType: true },
          },
        },
        orderBy: { createdAt: 'desc' },
        take: 10,
      });

      return NextResponse.json({
        view: 'overview',
        dateRange: { start, end, range },
        comparison,
        metrics: {
          totalVisitors,
          newVisitors,
          returningVisitors,
          totalSessions,
          pageViews,
          totalEvents,
          totalConversions,
          conversionRate,
          bounceRate,
          avgDuration,
          pagesPerSession,
        },
        topPages: topPagesRaw.map((p) => ({ pageUrl: p.pageUrl, views: p._count.pageUrl })),
        trafficSources: trafficSourcesRaw.map((s) => ({ source: s.trafficSource, count: s._count.trafficSource })),
        devices: devicesRaw.map((d) => ({ device: d.deviceType, count: d._count.deviceType })),
        recentConversions: recentConversions.map((c) => ({
          id: c.id,
          key: c.conversionKey,
          label: c.conversionLabel,
          pageUrl: c.pageUrl,
          createdAt: c.createdAt,
          trafficSource: c.session?.trafficSource || 'direct',
          deviceType: c.session?.deviceType || 'desktop',
        })),
      });
    }

    // -------------------------------------------------------------------------
    // 2. VISITORS VIEW
    // -------------------------------------------------------------------------
    if (view === 'visitors') {
      const skip = (page - 1) * limit;
      const visitorType = searchParams.get('visitorType');
      const search = searchParams.get('search');

      const whereClause: any = {
        lastSeenAt: { gte: start, lte: end },
      };

      if (visitorType && visitorType !== 'all') {
        whereClause.visitorType = visitorType;
      }
      if (search) {
        whereClause.OR = [
          { anonymousId: { contains: search } },
          { userEmail: { contains: search } },
          { initialLandingPage: { contains: search } },
          { browser: { contains: search } },
          { os: { contains: search } },
        ];
      }

      const [totalCount, visitors] = await Promise.all([
        prisma.visitor.count({ where: whereClause }),
        prisma.visitor.findMany({
          where: whereClause,
          include: {
            _count: {
              select: { sessions: true, events: true, conversions: true },
            },
          },
          orderBy: { lastSeenAt: 'desc' },
          skip,
          take: limit,
        }),
      ]);

      return NextResponse.json({
        view: 'visitors',
        totalCount,
        page,
        totalPages: Math.ceil(totalCount / limit),
        visitors: visitors.map((v) => ({
          id: v.id,
          anonymousId: v.anonymousId,
          userEmail: v.userEmail,
          visitorType: v.visitorType,
          deviceType: v.deviceType,
          browser: v.browser,
          os: v.os,
          initialLandingPage: v.initialLandingPage,
          initialReferrer: v.initialReferrer,
          totalSessions: v._count.sessions,
          totalEvents: v._count.events,
          totalConversions: v._count.conversions,
          firstSeenAt: v.firstSeenAt,
          lastSeenAt: v.lastSeenAt,
        })),
      });
    }

    // -------------------------------------------------------------------------
    // 3. SESSIONS VIEW
    // -------------------------------------------------------------------------
    if (view === 'sessions') {
      const skip = (page - 1) * limit;
      const statusFilter = searchParams.get('status');

      const whereClause: any = {
        startedAt: { gte: start, lte: end },
        ...sessionDimWhere,
      };
      if (statusFilter && statusFilter !== 'all') {
        whereClause.status = statusFilter;
      }

      const [totalCount, sessions] = await Promise.all([
        prisma.session.count({ where: whereClause }),
        prisma.session.findMany({
          where: whereClause,
          include: {
            visitor: {
              select: { anonymousId: true, visitorType: true },
            },
          },
          orderBy: { startedAt: 'desc' },
          skip,
          take: limit,
        }),
      ]);

      return NextResponse.json({
        view: 'sessions',
        totalCount,
        page,
        totalPages: Math.ceil(totalCount / limit),
        sessions: sessions.map((s) => ({
          id: s.id,
          sessionId: s.sessionId,
          visitorId: s.visitor.anonymousId,
          visitorType: s.visitor.visitorType,
          landingPage: s.landingPage,
          exitPage: s.exitPage,
          trafficSource: s.trafficSource,
          deviceType: s.deviceType,
          browser: s.browser,
          os: s.os,
          pageViewsCount: s.pageViewsCount,
          eventsCount: s.eventsCount,
          durationSeconds: s.durationSeconds,
          isBounce: s.isBounce,
          status: s.status,
          startedAt: s.startedAt,
          lastActivityAt: s.lastActivityAt,
        })),
      });
    }

    // -------------------------------------------------------------------------
    // 4. USER JOURNEYS & TIMELINE VIEW
    // -------------------------------------------------------------------------
    if (view === 'journeys') {
      const sessionIdFilter = searchParams.get('sessionId');
      const isConvertedFilter = searchParams.get('converted');

      const whereClause: any = {
        startedAt: { gte: start, lte: end },
      };
      if (sessionIdFilter) {
        whereClause.session = { sessionId: sessionIdFilter };
      }
      if (isConvertedFilter === 'true') {
        whereClause.isConverted = true;
      }

      const journeys = await prisma.userJourney.findMany({
        where: whereClause,
        include: {
          session: {
            select: {
              sessionId: true,
              trafficSource: true,
              deviceType: true,
              durationSeconds: true,
              isBounce: true,
            },
          },
          visitor: {
            select: { anonymousId: true, visitorType: true },
          },
        },
        orderBy: { startedAt: 'desc' },
        take: limit,
      });

      // Compute actual Page-to-Page navigation transitions across sessions
      const transitionCounts = new Map<string, number>();
      const commonPathCounts = new Map<string, { path: string; sessions: number; conversions: number }>();
      journeys.forEach((j) => {
        try {
          const pages: string[] = JSON.parse(j.pagesVisitedJson);
          for (let i = 0; i < pages.length - 1; i++) {
            const edge = `${pages[i]} → ${pages[i + 1]}`;
            transitionCounts.set(edge, (transitionCounts.get(edge) || 0) + 1);
          }
          if (pages.length > 0) {
            const key = pages.slice(0, 5).join(' → ');
            const cur = commonPathCounts.get(key) || { path: key, sessions: 0, conversions: 0 };
            cur.sessions += 1;
            if (j.isConverted) cur.conversions += 1;
            commonPathCounts.set(key, cur);
          }
        } catch {}
      });

      return NextResponse.json({
        view: 'journeys',
        pageFlows: Array.from(transitionCounts.entries())
          .map(([transition, count]) => ({ transition, count }))
          .sort((a, b) => b.count - a.count)
          .slice(0, 15),
        commonPaths: Array.from(commonPathCounts.values())
          .sort((a, b) => b.sessions - a.sessions)
          .slice(0, 10),
        journeys: journeys.map((j) => {
          let pages: string[] = [];
          let events: any[] = [];
          try {
            pages = JSON.parse(j.pagesVisitedJson);
          } catch {}
          try {
            events = JSON.parse(j.eventsSequenceJson);
          } catch {}

          return {
            id: j.id,
            sessionId: j.session.sessionId,
            visitorId: j.visitor.anonymousId,
            visitorType: j.visitor.visitorType,
            trafficSource: j.session.trafficSource,
            deviceType: j.session.deviceType,
            landingPage: j.landingPage,
            exitPage: j.exitPage,
            totalSteps: j.totalSteps,
            durationSeconds: j.session.durationSeconds,
            isConverted: j.isConverted,
            conversionType: j.conversionType,
            status: j.status,
            startedAt: j.startedAt,
            endedAt: j.endedAt,
            pagesVisited: pages,
            eventsSequence: events,
          };
        }),
      });
    }

    // -------------------------------------------------------------------------
    // 5. PAGE-LEVEL ANALYTICS
    // -------------------------------------------------------------------------
    if (view === 'pages') {
      const pageVisits = await prisma.pageVisit.groupBy({
        by: ['pageUrl'],
        where: { enteredAt: { gte: start, lte: end } },
        _count: { pageUrl: true },
        _avg: { dwellTimeSeconds: true, maxScrollDepth: true },
        orderBy: { _count: { pageUrl: 'desc' } },
        take: 40,
      });

      const pagesWithUnique = await Promise.all(
        pageVisits.map(async (pv) => {
          const uniqueVisitors = await prisma.pageVisit.findMany({
            where: { pageUrl: pv.pageUrl, enteredAt: { gte: start, lte: end } },
            distinct: ['visitorId'],
            select: { visitorId: true },
          });

          const entrySessions = await prisma.session.count({
            where: { landingPage: pv.pageUrl, startedAt: { gte: start, lte: end } },
          });

          const exitSessions = await prisma.session.count({
            where: { exitPage: pv.pageUrl, startedAt: { gte: start, lte: end } },
          });

          const bounces = await prisma.session.count({
            where: { landingPage: pv.pageUrl, isBounce: true, startedAt: { gte: start, lte: end } },
          });

          return {
            pageUrl: pv.pageUrl,
            views: pv._count.pageUrl,
            uniqueVisitors: uniqueVisitors.length,
            avgDwellSeconds: Math.round(pv._avg.dwellTimeSeconds || 0),
            avgScrollDepth: Math.round(pv._avg.maxScrollDepth || 0),
            entrySessions,
            exitSessions,
            bounceRate: entrySessions > 0 ? Math.round((bounces / entrySessions) * 100) : 0,
          };
        })
      );

      return NextResponse.json({
        view: 'pages',
        pages: pagesWithUnique,
      });
    }

    // -------------------------------------------------------------------------
    // 6. FEATURE USAGE ANALYTICS & INVENTORY
    // -------------------------------------------------------------------------
    if (view === 'features') {
      const featureEvents = await prisma.trackingEvent.findMany({
        where: {
          timestamp: { gte: start, lte: end },
          metadataJson: { contains: 'featureKey' },
        },
        select: { metadataJson: true, sessionId: true, eventName: true },
      });

      const featureCounts: Record<string, { interactions: number; uniqueSessions: Set<string>; conversions: number }> = {};
      for (const f of FEATURE_INVENTORY) {
        featureCounts[f.featureKey] = { interactions: 0, uniqueSessions: new Set(), conversions: 0 };
      }

      for (const e of featureEvents) {
        try {
          const meta = JSON.parse(e.metadataJson || '{}');
          if (meta.featureKey && featureCounts[meta.featureKey]) {
            featureCounts[meta.featureKey].interactions++;
            featureCounts[meta.featureKey].uniqueSessions.add(e.sessionId);
            if (e.eventName === 'form_submit' || e.eventName === 'file_download' || e.eventName === 'ai_lead_capture') {
              featureCounts[meta.featureKey].conversions++;
            }
          }
        } catch {}
      }

      const inventoryWithUsage = FEATURE_INVENTORY.map((f) => {
        const usage = featureCounts[f.featureKey] || { interactions: 0, uniqueSessions: new Set(), conversions: 0 };
        return {
          ...f,
          interactions: usage.interactions,
          uniqueSessionsCount: usage.uniqueSessions.size,
          conversionsCount: usage.conversions,
          conversionRate: usage.uniqueSessions.size > 0 ? Number(((usage.conversions / usage.uniqueSessions.size) * 100).toFixed(1)) : 0,
          status: usage.interactions > 0 ? 'Active & Tracked' : 'Configured / Idle',
        };
      });

      return NextResponse.json({
        view: 'features',
        features: inventoryWithUsage,
      });
    }

    // -------------------------------------------------------------------------
    // 7. FORM ANALYTICS & ABANDONMENT
    // -------------------------------------------------------------------------
    if (view === 'forms') {
      const formsAgg = await prisma.formAnalytics.groupBy({
        by: ['formSlug'],
        where: { startedAt: { gte: start, lte: end } },
        _count: { formSlug: true },
        _avg: { timeToCompleteSeconds: true },
      });

      const detailedForms = await Promise.all(
        formsAgg.map(async (f) => {
          const [starts, submits, abandons, errors] = await Promise.all([
            prisma.formAnalytics.count({ where: { formSlug: f.formSlug, startedAt: { gte: start, lte: end } } }),
            prisma.formAnalytics.count({ where: { formSlug: f.formSlug, isSubmitted: true, startedAt: { gte: start, lte: end } } }),
            prisma.formAnalytics.count({ where: { formSlug: f.formSlug, isAbandoned: true, startedAt: { gte: start, lte: end } } }),
            prisma.trackingEvent.count({ where: { eventName: 'form_validation_error', metadataJson: { contains: f.formSlug }, timestamp: { gte: start, lte: end } } }),
          ]);

          const completionRate = starts > 0 ? Math.round((submits / starts) * 100) : 0;
          const dropOffRate = starts > 0 ? Math.round((abandons / starts) * 100) : 0;

          // Drop-off fields
          const dropOffFieldsRaw = await prisma.formAnalytics.groupBy({
            by: ['lastInteractedField'],
            where: { formSlug: f.formSlug, isAbandoned: true, startedAt: { gte: start, lte: end } },
            _count: { lastInteractedField: true },
            orderBy: { _count: { lastInteractedField: 'desc' } },
            take: 4,
          });

          return {
            formSlug: f.formSlug,
            starts,
            submits,
            abandons,
            validationErrors: errors,
            completionRate,
            dropOffRate,
            avgTimeToCompleteSeconds: Math.round(f._avg.timeToCompleteSeconds || 0),
            topDropOffFields: dropOffFieldsRaw
              .filter((d) => d.lastInteractedField)
              .map((d) => ({ field: d.lastInteractedField, count: d._count.lastInteractedField })),
          };
        })
      );

      return NextResponse.json({
        view: 'forms',
        forms: detailedForms,
      });
    }

    // -------------------------------------------------------------------------
    // 8. SEARCH ANALYTICS
    // -------------------------------------------------------------------------
    if (view === 'search') {
      const topQueries = await prisma.searchAnalytics.groupBy({
        by: ['queryText'],
        where: { createdAt: { gte: start, lte: end } },
        _count: { queryText: true },
        _avg: { resultCount: true },
        orderBy: { _count: { queryText: 'desc' } },
        take: 20,
      });

      const zeroResultQueries = await prisma.searchAnalytics.groupBy({
        by: ['queryText'],
        where: { isZeroResult: true, createdAt: { gte: start, lte: end } },
        _count: { queryText: true },
        orderBy: { _count: { queryText: 'desc' } },
        take: 15,
      });

      const totalSearches = await prisma.searchAnalytics.count({ where: { createdAt: { gte: start, lte: end } } });
      const convertedSearches = await prisma.searchAnalytics.count({ where: { isConverted: true, createdAt: { gte: start, lte: end } } });

      return NextResponse.json({
        view: 'search',
        totalSearches,
        convertedSearches,
        searchConversionRate: totalSearches > 0 ? Number(((convertedSearches / totalSearches) * 100).toFixed(1)) : 0,
        topQueries: topQueries.map((q) => ({
          query: q.queryText,
          searches: q._count.queryText,
          avgResults: Math.round(q._avg.resultCount || 0),
        })),
        zeroResultQueries: zeroResultQueries.map((z) => ({
          query: z.queryText,
          count: z._count.queryText,
        })),
      });
    }

    // -------------------------------------------------------------------------
    // 9. AI ASSISTANT ANALYTICS
    // -------------------------------------------------------------------------
    if (view === 'ai') {
      const [
        totalOpens,
        totalMessages,
        leadsCaptured,
        recommendationClicks,
      ] = await Promise.all([
        prisma.trackingEvent.count({ where: { eventName: 'ai_chat_open', timestamp: { gte: start, lte: end } } }),
        prisma.trackingEvent.count({ where: { eventName: 'ai_chat_message', timestamp: { gte: start, lte: end } } }),
        prisma.trackingEvent.count({ where: { eventName: 'ai_lead_capture', timestamp: { gte: start, lte: end } } }),
        prisma.trackingEvent.count({ where: { eventName: 'ai_recommendation_click', timestamp: { gte: start, lte: end } } }),
      ]);

      const topRecommendations = await prisma.trackingEvent.groupBy({
        by: ['elementText'],
        where: { eventName: 'ai_recommendation_click', timestamp: { gte: start, lte: end } },
        _count: { elementText: true },
        orderBy: { _count: { elementText: 'desc' } },
        take: 8,
      });

      return NextResponse.json({
        view: 'ai',
        metrics: {
          totalOpens,
          totalMessages,
          leadsCaptured,
          recommendationClicks,
          leadConversionRate: totalOpens > 0 ? Number(((leadsCaptured / totalOpens) * 100).toFixed(1)) : 0,
        },
        topRecommendations: topRecommendations
          .filter((r) => r.elementText)
          .map((r) => ({ label: r.elementText, clicks: r._count.elementText })),
      });
    }

    // -------------------------------------------------------------------------
    // 10. CLICK & SCROLL HEATMAPS
    // -------------------------------------------------------------------------
    if (view === 'heatmaps') {
      const targetUrl = targetPageUrl || '/';
      const heatmapWhere: any = {
        pageUrl: targetUrl,
        createdAt: { gte: start, lte: end },
      };
      if (deviceFilter && deviceFilter !== 'all') {
        heatmapWhere.deviceType = deviceFilter;
      }

      const [points, scrollEvents, availablePages] = await Promise.all([
        prisma.clickHeatmapPoint.findMany({
          where: heatmapWhere,
          select: {
            xPercent: true,
            yPercent: true,
            elementTag: true,
            elementText: true,
            isDeadClick: true,
            deviceType: true,
          },
          take: 500,
        }),
        prisma.trackingEvent.findMany({
          where: {
            pageUrl: targetUrl,
            eventName: 'scroll_depth',
            timestamp: { gte: start, lte: end },
          },
          select: { metadataJson: true, sessionId: true },
        }),
        prisma.clickHeatmapPoint.groupBy({
          by: ['pageUrl'],
          _count: { pageUrl: true },
          orderBy: { _count: { pageUrl: 'desc' } },
          take: 20,
        }),
      ]);

      const milestoneCounts: Record<number, Set<string>> = { 25: new Set(), 50: new Set(), 75: new Set(), 90: new Set(), 100: new Set() };
      for (const se of scrollEvents) {
        try {
          const m = JSON.parse(se.metadataJson || '{}');
          const depth = Number(m.depth || m.percent || 0);
          [25, 50, 75, 90, 100].forEach((ms) => {
            if (depth >= ms) milestoneCounts[ms].add(se.sessionId);
          });
        } catch {}
      }

      const deadClicksCount = points.filter((p) => p.isDeadClick).length;

      return NextResponse.json({
        view: 'heatmaps',
        targetPageUrl: targetUrl,
        totalPoints: points.length,
        deadClicksCount,
        scrollMilestones: [25, 50, 75, 90, 100].map((m) => ({
          milestone: `${m}%`,
          sessions: milestoneCounts[m].size,
        })),
        availablePages: availablePages.map((p) => ({ pageUrl: p.pageUrl, pointsCount: p._count.pageUrl })),
        points,
      });
    }

    // -------------------------------------------------------------------------
    // 11. TECHNICAL ERROR MONITORING
    // -------------------------------------------------------------------------
    if (view === 'errors') {
      const errors = await prisma.technicalErrorLog.findMany({
        where: { createdAt: { gte: start, lte: end } },
        orderBy: [{ occurrenceCount: 'desc' }, { lastSeenAt: 'desc' }],
        take: limit,
      });

      const errorStats = await prisma.technicalErrorLog.groupBy({
        by: ['severity'],
        where: { createdAt: { gte: start, lte: end } },
        _count: { severity: true },
      });

      return NextResponse.json({
        view: 'errors',
        totalErrors: errors.length,
        severityBreakdown: errorStats.map((s) => ({ severity: s.severity, count: s._count.severity })),
        errors: errors.map((err) => ({
          id: err.id,
          type: err.errorType,
          severity: err.severity,
          message: err.message,
          pageUrl: err.pageUrl,
          occurrenceCount: err.occurrenceCount,
          statusCode: err.statusCode,
          resolved: err.resolved,
          lastSeenAt: err.lastSeenAt,
          createdAt: err.createdAt,
        })),
      });
    }

    // -------------------------------------------------------------------------
    // 12. CONVERSIONS & FUNNELS
    // -------------------------------------------------------------------------
    if (view === 'conversions') {
      const conversionsByKey = await prisma.conversionLog.groupBy({
        by: ['conversionKey'],
        where: { createdAt: { gte: start, lte: end } },
        _count: { conversionKey: true },
        orderBy: { _count: { conversionKey: 'desc' } },
      });

      // Calculate Real 5-Step Funnel:
      // 1. Landing Page -> 2. Product Page View -> 3. CTA Click -> 4. Form Started -> 5. Enquiry Submitted
      const [step1_Landing, step2_ProductView, step3_Cta, step4_FormStart, step5_FormSubmit] = await Promise.all([
        prisma.session.count({ where: { startedAt: { gte: start, lte: end } } }),
        prisma.trackingEvent.count({ where: { eventName: 'product_view', timestamp: { gte: start, lte: end } } }),
        prisma.trackingEvent.count({ where: { eventName: 'cta_click', timestamp: { gte: start, lte: end } } }),
        prisma.trackingEvent.count({ where: { eventName: 'form_start', timestamp: { gte: start, lte: end } } }),
        prisma.trackingEvent.count({ where: { eventName: 'form_submit', timestamp: { gte: start, lte: end } } }),
      ]);

      const funnel = [
        { step: 1, label: 'Website Landing & Discovery', count: step1_Landing, dropOff: 0, conversionRate: 100 },
        {
          step: 2,
          label: 'Hardware & Product Inspection',
          count: step2_ProductView,
          dropOff: Math.max(0, step1_Landing - step2_ProductView),
          conversionRate: step1_Landing > 0 ? Math.round((step2_ProductView / step1_Landing) * 100) : 0,
        },
        {
          step: 3,
          label: 'Quotation / Consultation CTA Clicked',
          count: step3_Cta,
          dropOff: Math.max(0, step2_ProductView - step3_Cta),
          conversionRate: step2_ProductView > 0 ? Math.round((step3_Cta / step2_ProductView) * 100) : 0,
        },
        {
          step: 4,
          label: 'Enquiry Form Started',
          count: step4_FormStart,
          dropOff: Math.max(0, step3_Cta - step4_FormStart),
          conversionRate: step3_Cta > 0 ? Math.round((step4_FormStart / step3_Cta) * 100) : 0,
        },
        {
          step: 5,
          label: 'Turnkey Enquiry / RFQ Submitted',
          count: step5_FormSubmit,
          dropOff: Math.max(0, step4_FormStart - step5_FormSubmit),
          conversionRate: step4_FormStart > 0 ? Math.round((step5_FormSubmit / step4_FormStart) * 100) : 0,
        },
      ];

      return NextResponse.json({
        view: 'conversions',
        conversionsSummary: conversionsByKey.map((c) => ({ key: c.conversionKey, count: c._count.conversionKey })),
        funnel,
      });
    }

    // -------------------------------------------------------------------------
    // 13. BEHAVIOURAL INSIGHTS ENGINE
    // -------------------------------------------------------------------------
    if (view === 'insights') {
      const [totalSessions, totalConversions, topExits, topEntries, topCtaClicks] = await Promise.all([
        prisma.session.count({ where: { startedAt: { gte: start, lte: end } } }),
        prisma.conversionLog.count({ where: { createdAt: { gte: start, lte: end } } }),
        prisma.session.groupBy({
          by: ['exitPage'],
          where: { startedAt: { gte: start, lte: end } },
          _count: { exitPage: true },
          orderBy: { _count: { exitPage: 'desc' } },
          take: 5,
        }),
        prisma.session.groupBy({
          by: ['landingPage'],
          where: { startedAt: { gte: start, lte: end } },
          _count: { landingPage: true },
          orderBy: { _count: { landingPage: 'desc' } },
          take: 5,
        }),
        prisma.trackingEvent.groupBy({
          by: ['elementText'],
          where: { eventName: 'cta_click', timestamp: { gte: start, lte: end } },
          _count: { elementText: true },
          orderBy: { _count: { elementText: 'desc' } },
          take: 5,
        }),
      ]);

      const insights: Array<{
        type: 'positive' | 'warning' | 'info';
        title: string;
        description: string;
        metric?: string;
        confidence: 'high' | 'medium' | 'preliminary';
        sampleSize: number;
      }> = [];

      // Insight 1: Sample size confidence
      if (totalSessions >= 20) {
        insights.push({
          type: 'info',
          title: 'Sufficient Traffic Sample Size',
          description: `Analysis derived from ${totalSessions} sessions and ${totalConversions} verified conversion events within the selected timeframe.`,
          metric: `${totalSessions} sessions`,
          confidence: 'high',
          sampleSize: totalSessions,
        });
      } else {
        insights.push({
          type: 'info',
          title: 'Preliminary Traffic Sample',
          description: `Data baseline currently tracking ${totalSessions} recorded sessions. Trend significance will increase as more organic and referral visits accumulate.`,
          metric: `${totalSessions} sessions`,
          confidence: 'preliminary',
          sampleSize: totalSessions,
        });
      }

      // Insight 2: Primary Entry Funnel
      if (topEntries.length > 0 && topEntries[0].landingPage) {
        insights.push({
          type: 'positive',
          title: 'Highest Traffic Entry Point',
          description: `"${topEntries[0].landingPage}" represents the primary entry gateway for incoming visitors, accounting for ${topEntries[0]._count.landingPage} session launches.`,
          metric: `${topEntries[0]._count.landingPage} entries`,
          confidence: totalSessions > 10 ? 'high' : 'medium',
          sampleSize: totalSessions,
        });
      }

      // Insight 3: Exit Concentration
      if (topExits.length > 0 && topExits[0].exitPage) {
        insights.push({
          type: 'warning',
          title: 'Highest Session Exit Concentration',
          description: `Visitors most frequently conclude their sessions on "${topExits[0].exitPage}" (${topExits[0]._count.exitPage} exits). Reviewing on-page CTAs or introducing an automated recommendation modal can preserve conversion momentum.`,
          metric: `${topExits[0]._count.exitPage} exits`,
          confidence: 'medium',
          sampleSize: totalSessions,
        });
      }

      // Insight 4: Top Performing Call to Action
      if (topCtaClicks.length > 0 && topCtaClicks[0].elementText) {
        insights.push({
          type: 'positive',
          title: 'Top Performing Call to Action',
          description: `The button label "${topCtaClicks[0].elementText}" generated ${topCtaClicks[0]._count.elementText} click interactions, demonstrating strong visitor resonance.`,
          metric: `${topCtaClicks[0]._count.elementText} clicks`,
          confidence: 'high',
          sampleSize: totalSessions,
        });
      }

      return NextResponse.json({
        view: 'insights',
        sampleSize: totalSessions,
        dateRange: { start, end, range },
        insights,
      });
    }

    // -------------------------------------------------------------------------
    // 14. HARDWARE / PRODUCT ANALYTICS VIEW
    // -------------------------------------------------------------------------
    if (view === 'products') {
      const productEvents = await prisma.trackingEvent.findMany({
        where: {
          timestamp: { gte: start, lte: end },
          OR: [
            { eventCategory: { in: ['product', 'download', 'conversion'] } },
            {
              eventName: {
                in: [
                  'product_view',
                  'category_view',
                  'datasheet_download',
                  'file_download',
                  'cart_add',
                  'rfq_submit',
                ],
              },
            },
          ],
        },
        select: {
          id: true,
          eventName: true,
          eventCategory: true,
          eventLabel: true,
          pageUrl: true,
          metadataJson: true,
          timestamp: true,
        },
        orderBy: { timestamp: 'desc' },
        take: 1000,
      });

      const productMap = new Map<
        string,
        {
          name: string;
          pageUrl: string;
          views: number;
          downloads: number;
          cartAdds: number;
          lastSeen: Date;
        }
      >();
      const categoryMap = new Map<string, { category: string; views: number; pageUrl: string }>();
      let totalProductViews = 0;
      let totalCategoryViews = 0;
      let totalDownloads = 0;
      let totalCartAdds = 0;

      for (const ev of productEvents) {
        let meta: Record<string, any> = {};
        if (ev.metadataJson) {
          try {
            meta = JSON.parse(ev.metadataJson);
          } catch {
            meta = {};
          }
        }

        const label =
          (typeof meta.productName === 'string' && meta.productName) ||
          (typeof meta.product === 'string' && meta.product) ||
          ev.eventLabel ||
          ev.pageUrl;

        if (ev.eventName === 'category_view') {
          totalCategoryViews += 1;
          const catName =
            (typeof meta.category === 'string' && meta.category) ||
            ev.eventLabel ||
            ev.pageUrl;
          const curCat = categoryMap.get(catName) || {
            category: catName,
            views: 0,
            pageUrl: ev.pageUrl,
          };
          curCat.views += 1;
          categoryMap.set(catName, curCat);
          continue;
        }

        const isView = ev.eventName === 'product_view';
        const isDownload =
          ev.eventName === 'datasheet_download' ||
          ev.eventName === 'file_download' ||
          ev.eventCategory === 'download';
        const isCartAdd = ev.eventName === 'cart_add';

        if (!isView && !isDownload && !isCartAdd) continue;

        if (isView) totalProductViews += 1;
        if (isDownload) totalDownloads += 1;
        if (isCartAdd) totalCartAdds += 1;

        const key = `${label}::${ev.pageUrl}`;
        const existing = productMap.get(key) || {
          name: label,
          pageUrl: ev.pageUrl,
          views: 0,
          downloads: 0,
          cartAdds: 0,
          lastSeen: ev.timestamp,
        };
        if (isView) existing.views += 1;
        if (isDownload) existing.downloads += 1;
        if (isCartAdd) existing.cartAdds += 1;
        if (ev.timestamp > existing.lastSeen) existing.lastSeen = ev.timestamp;
        productMap.set(key, existing);
      }

      const topProducts = Array.from(productMap.values())
        .sort((a, b) => b.views + b.downloads * 2 + b.cartAdds * 3 - (a.views + a.downloads * 2 + a.cartAdds * 3))
        .slice(0, 25);

      const topCategories = Array.from(categoryMap.values())
        .sort((a, b) => b.views - a.views)
        .slice(0, 15);

      return NextResponse.json({
        view: 'products',
        dateRange: { start, end, range },
        summary: {
          totalProductViews,
          totalCategoryViews,
          totalDownloads,
          totalCartAdds,
        },
        topProducts,
        topCategories,
      });
    }

    // -------------------------------------------------------------------------
    // 15. TRAFFIC SOURCES & ATTRIBUTION VIEW
    // -------------------------------------------------------------------------
    if (view === 'traffic') {
      const [
        totalSessions,
        bySource,
        byDevice,
        byBrowser,
        byOs,
        utmSessions,
        referrerSessions,
      ] = await Promise.all([
        prisma.session.count({ where: { startedAt: { gte: start, lte: end } } }),
        prisma.session.groupBy({
          by: ['trafficSource'],
          where: { startedAt: { gte: start, lte: end } },
          _count: { id: true },
          orderBy: { _count: { id: 'desc' } },
        }),
        prisma.session.groupBy({
          by: ['deviceType'],
          where: { startedAt: { gte: start, lte: end } },
          _count: { id: true },
          orderBy: { _count: { id: 'desc' } },
        }),
        prisma.session.groupBy({
          by: ['browser'],
          where: { startedAt: { gte: start, lte: end } },
          _count: { id: true },
          orderBy: { _count: { id: 'desc' } },
          take: 10,
        }),
        prisma.session.groupBy({
          by: ['os'],
          where: { startedAt: { gte: start, lte: end } },
          _count: { id: true },
          orderBy: { _count: { id: 'desc' } },
          take: 10,
        }),
        prisma.session.groupBy({
          by: ['utmSource', 'utmMedium', 'utmCampaign'],
          where: {
            startedAt: { gte: start, lte: end },
            utmSource: { not: null },
          },
          _count: { id: true },
          orderBy: { _count: { id: 'desc' } },
          take: 20,
        }),
        prisma.session.groupBy({
          by: ['referrer'],
          where: {
            startedAt: { gte: start, lte: end },
            referrer: { not: null },
          },
          _count: { id: true },
          orderBy: { _count: { id: 'desc' } },
          take: 15,
        }),
      ]);

      return NextResponse.json({
        view: 'traffic',
        dateRange: { start, end, range },
        totalSessions,
        sources: bySource.map((s) => ({
          source: s.trafficSource || 'direct',
          count: s._count.id,
        })),
        devices: byDevice.map((d) => ({
          device: d.deviceType || 'desktop',
          count: d._count.id,
        })),
        browsers: byBrowser.map((b) => ({
          browser: b.browser || 'Unknown',
          count: b._count.id,
        })),
        operatingSystems: byOs.map((o) => ({
          os: o.os || 'Unknown',
          count: o._count.id,
        })),
        campaigns: utmSessions.map((c) => ({
          utmSource: c.utmSource || 'unknown',
          utmMedium: c.utmMedium || '-',
          utmCampaign: c.utmCampaign || '-',
          count: c._count.id,
        })),
        referrers: referrerSessions
          .filter((r) => r.referrer && r.referrer.trim().length > 0)
          .map((r) => ({
            referrer: r.referrer as string,
            count: r._count.id,
          })),
      });
    }

    // -------------------------------------------------------------------------
    // 16. BROWSER & HARDWARE DIAGNOSTICS (Module 7.11 — Legitimate Capabilities Only)
    // -------------------------------------------------------------------------
    if (view === 'hardware') {
      const [sessions, pageViewEvents] = await Promise.all([
        prisma.session.findMany({
          where: { startedAt: { gte: start, lte: end }, ...sessionDimWhere },
          select: { deviceType: true, browser: true, os: true, visitorId: true },
        }),
        prisma.trackingEvent.findMany({
          where: {
            timestamp: { gte: start, lte: end },
            eventName: 'page_view',
            ...eventDimWhere,
          },
          select: { deviceType: true, metadataJson: true, sessionId: true },
          take: 1500,
        }),
      ]);

      const deviceMap = new Map<string, number>();
      const browserMap = new Map<string, number>();
      const osMap = new Map<string, number>();
      for (const s of sessions) {
        const dev = s.deviceType || 'desktop';
        deviceMap.set(dev, (deviceMap.get(dev) || 0) + 1);
        browserMap.set(s.browser || 'Unknown', (browserMap.get(s.browser || 'Unknown') || 0) + 1);
        osMap.set(s.os || 'Unknown', (osMap.get(s.os || 'Unknown') || 0) + 1);
      }

      const resMap = new Map<string, number>();
      const viewportMap = new Map<string, number>();
      const connMap = new Map<string, number>();
      const dprMap = new Map<string, number>();
      const memMap = new Map<string, number>();
      const cpuMap = new Map<string, number>();
      const loadByDevice = new Map<string, { sum: number; count: number }>();

      for (const ev of pageViewEvents) {
        try {
          const m = JSON.parse(ev.metadataJson || '{}');
          if (m.screenRes) resMap.set(String(m.screenRes), (resMap.get(String(m.screenRes)) || 0) + 1);
          if (m.viewport) viewportMap.set(String(m.viewport), (viewportMap.get(String(m.viewport)) || 0) + 1);
          if (m.connectionType) connMap.set(String(m.connectionType), (connMap.get(String(m.connectionType)) || 0) + 1);
          if (m.dpr) dprMap.set(`${m.dpr}x`, (dprMap.get(`${m.dpr}x`) || 0) + 1);
          if (m.deviceMemoryGb) memMap.set(`${m.deviceMemoryGb} GB`, (memMap.get(`${m.deviceMemoryGb} GB`) || 0) + 1);
          if (m.hardwareConcurrency) cpuMap.set(`${m.hardwareConcurrency} cores`, (cpuMap.get(`${m.hardwareConcurrency} cores`) || 0) + 1);
          if (typeof m.loadTimeMs === 'number' && m.loadTimeMs > 0 && m.loadTimeMs < 60000) {
            const dev = ev.deviceType || 'desktop';
            const cur = loadByDevice.get(dev) || { sum: 0, count: 0 };
            cur.sum += m.loadTimeMs;
            cur.count += 1;
            loadByDevice.set(dev, cur);
          }
        } catch {}
      }

      const toSortedArr = (m: Map<string, number>, limitCount = 10) =>
        Array.from(m.entries())
          .map(([label, count]) => ({ label, count }))
          .sort((a, b) => b.count - a.count)
          .slice(0, limitCount);

      return NextResponse.json({
        view: 'hardware',
        totalSessions: sessions.length,
        devices: toSortedArr(deviceMap),
        browsers: toSortedArr(browserMap),
        operatingSystems: toSortedArr(osMap),
        screenResolutions: toSortedArr(resMap),
        viewports: toSortedArr(viewportMap),
        connections: toSortedArr(connMap),
        devicePixelRatios: toSortedArr(dprMap),
        deviceMemory: toSortedArr(memMap),
        cpuConcurrency: toSortedArr(cpuMap),
        avgLoadTimeByDevice: Array.from(loadByDevice.entries()).map(([device, d]) => ({
          device,
          avgLoadMs: Math.round(d.sum / d.count),
          samples: d.count,
        })),
      });
    }

    return NextResponse.json({ error: `Unknown analytics view: ${view}` }, { status: 400 });
  } catch (err: any) {
    console.error('Error fetching analytics stats:', err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
  const user = await authenticateRequest(request);
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  try {
    const body = await request.json();
    const { id, resolved, severity } = body;
    if (!id) return NextResponse.json({ error: 'Error log ID required' }, { status: 400 });
    const updated = await prisma.technicalErrorLog.update({
      where: { id },
      data: {
        resolved: resolved !== undefined ? Boolean(resolved) : undefined,
        severity: severity || undefined,
      },
    });
    return NextResponse.json({ success: true, errorLog: updated });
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
    const includeSubmissions =
      request.nextUrl.searchParams.get('includeSubmissions') === 'true';

    await prisma.$transaction([
      prisma.trackingEvent.deleteMany({}),
      prisma.pageVisit.deleteMany({}),
      prisma.userJourney.deleteMany({}),
      prisma.conversionLog.deleteMany({}),
      prisma.formAnalytics.deleteMany({}),
      prisma.searchAnalytics.deleteMany({}),
      prisma.clickHeatmapPoint.deleteMany({}),
      prisma.technicalErrorLog.deleteMany({}),
      prisma.session.deleteMany({}),
      prisma.visitor.deleteMany({}),
      prisma.registeredFeature.updateMany({
        data: { totalInteractions: 0, lastUsedAt: null },
      }),
      ...(includeSubmissions ? [prisma.formSubmission.deleteMany({})] : []),
    ]);

    return NextResponse.json({
      success: true,
      clearedAt: new Date().toISOString(),
    });
  } catch (err: any) {
    console.error('Error clearing analytics data:', err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
