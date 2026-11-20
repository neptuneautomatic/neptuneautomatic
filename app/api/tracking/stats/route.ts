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
  if (range === '30d') {
    const start = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    return { start, end };
  }
  if (range === '90d') {
    const start = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);
    return { start, end };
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

    const { start, end } = getRangeDates(range, customStart, customEnd);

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
        prisma.session.count({ where: { startedAt: { gte: start, lte: end } } }),
        prisma.visitor.count({ where: { lastSeenAt: { gte: start, lte: end } } }),
        prisma.visitor.count({ where: { firstSeenAt: { gte: start, lte: end }, visitorType: 'new' } }),
        prisma.visitor.count({ where: { lastSeenAt: { gte: start, lte: end }, visitorType: 'returning' } }),
        prisma.trackingEvent.count({ where: { timestamp: { gte: start, lte: end } } }),
        prisma.trackingEvent.count({ where: { timestamp: { gte: start, lte: end }, eventName: 'page_view' } }),
        prisma.session.count({ where: { startedAt: { gte: start, lte: end }, isBounce: true } }),
        prisma.conversionLog.count({ where: { createdAt: { gte: start, lte: end } } }),
        prisma.session.aggregate({
          where: { startedAt: { gte: start, lte: end } },
          _avg: { durationSeconds: true },
        }),
      ]);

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

      return NextResponse.json({
        view: 'journeys',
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
      const points = await prisma.clickHeatmapPoint.findMany({
        where: {
          pageUrl: targetUrl,
          createdAt: { gte: start, lte: end },
        },
        select: {
          xPercent: true,
          yPercent: true,
          elementTag: true,
          elementText: true,
          isDeadClick: true,
          deviceType: true,
        },
        take: 500,
      });

      // Distinct pages available for heatmap inspection
      const availablePages = await prisma.clickHeatmapPoint.groupBy({
        by: ['pageUrl'],
        _count: { pageUrl: true },
        orderBy: { _count: { pageUrl: 'desc' } },
        take: 15,
      });

      const deadClicksCount = points.filter((p) => p.isDeadClick).length;

      return NextResponse.json({
        view: 'heatmaps',
        targetPageUrl: targetUrl,
        totalPoints: points.length,
        deadClicksCount,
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

    return NextResponse.json({ error: `Unknown analytics view: ${view}` }, { status: 400 });
  } catch (err: any) {
    console.error('Error fetching analytics stats:', err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
