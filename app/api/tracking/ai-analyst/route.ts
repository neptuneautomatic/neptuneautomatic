import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { authenticateRequest } from '@/lib/auth';

export const dynamic = 'force-dynamic';

interface AiRecommendation {
  id: string;
  isAiGenerated: true;
  observation: string;
  supportingData: string;
  problemIdentified: string;
  suggestedImprovement: string;
  expectedImpact: string;
  confidenceLevel: 'High' | 'Medium' | 'Low';
  priority: 'Critical' | 'High' | 'Medium' | 'Low';
}

export async function POST(request: NextRequest) {
  const user = await authenticateRequest(request);
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await request.json();
    const question = String(body.question || 'What should I improve this month?').trim();
    const rangeDays = Number(body.rangeDays || 30);
    const pageUrlFilter = body.pageUrl ? String(body.pageUrl) : undefined;
    const since = new Date(Date.now() - Math.max(1, rangeDays) * 24 * 60 * 60 * 1000);

    const [
      totalSessions,
      bouncedSessions,
      totalPageViews,
      conversions,
      formStarts,
      formSubmits,
      formAbandons,
      errorsCount,
      pageGroups,
      sourceGroups,
      zeroSearches,
      productEvents,
      seoLowCount,
    ] = await Promise.all([
      prisma.session.count({ where: { startedAt: { gte: since } } }),
      prisma.session.count({ where: { startedAt: { gte: since }, isBounce: true } }),
      prisma.trackingEvent.count({
        where: {
          timestamp: { gte: since },
          eventName: 'page_view',
          ...(pageUrlFilter ? { pageUrl: pageUrlFilter } : {}),
        },
      }),
      prisma.conversionLog.count({ where: { createdAt: { gte: since } } }),
      prisma.formAnalytics.count({ where: { startedAt: { gte: since } } }),
      prisma.formAnalytics.count({ where: { startedAt: { gte: since }, isSubmitted: true } }),
      prisma.formAnalytics.count({ where: { startedAt: { gte: since }, isAbandoned: true } }),
      prisma.technicalErrorLog.count({ where: { lastSeenAt: { gte: since }, resolved: false } }),
      prisma.pageVisit.groupBy({
        by: ['pageUrl'],
        where: { enteredAt: { gte: since }, ...(pageUrlFilter ? { pageUrl: pageUrlFilter } : {}) },
        _count: { pageUrl: true },
        _avg: { dwellTimeSeconds: true, maxScrollDepth: true },
        orderBy: { _count: { pageUrl: 'desc' } },
        take: 10,
      }),
      prisma.session.groupBy({
        by: ['trafficSource'],
        where: { startedAt: { gte: since } },
        _count: { id: true },
        orderBy: { _count: { id: 'desc' } },
      }),
      prisma.searchAnalytics.groupBy({
        by: ['queryText'],
        where: { isZeroResult: true, createdAt: { gte: since } },
        _count: { queryText: true },
        orderBy: { _count: { queryText: 'desc' } },
        take: 5,
      }),
      prisma.trackingEvent.count({
        where: { timestamp: { gte: since }, eventName: { in: ['product_view', 'datasheet_download'] } },
      }),
      prisma.post.count({ where: { seoScore: { lt: 60 }, deletedAt: null } }),
    ]);

    const bounceRate = totalSessions > 0 ? Math.round((bouncedSessions / totalSessions) * 100) : 0;
    const convRate = totalSessions > 0 ? Number(((conversions / totalSessions) * 100).toFixed(2)) : 0;
    const formAbandonRate = formStarts > 0 ? Math.round((formAbandons / formStarts) * 100) : 0;
    const lowDwellPages = pageGroups.filter((p) => (p._avg.dwellTimeSeconds || 0) < 20 && p._count.pageUrl >= 1);

    const recommendations: AiRecommendation[] = [];

    if (totalSessions === 0) {
      recommendations.push({
        id: 'insufficient_telemetry',
        isAiGenerated: true,
        observation: `No live sessions were recorded within the last ${rangeDays} day(s).`,
        supportingData: `Sessions: 0, Page Views: ${totalPageViews}, Conversions: ${conversions}`,
        problemIdentified: 'Telemetry volume is currently insufficient to generate empirical behavioural recommendations.',
        suggestedImprovement:
          'Verify tracking is enabled in Settings & Coverage, browse public product/blog pages in a separate tab, and re-run this analysis.',
        expectedImpact: 'Unlocks empirically grounded funnel, CTA, and scroll-depth optimization.',
        confidenceLevel: 'High',
        priority: 'Medium',
      });
    } else {
      // Bounce rate observation
      recommendations.push({
        id: 'bounce_diagnostic',
        isAiGenerated: true,
        observation: `Recorded ${totalSessions} live sessions with ${bounceRate}% single-page bounce rate and ${convRate}% conversion rate.`,
        supportingData: `Bounced Sessions: ${bouncedSessions}/${totalSessions}, Total Conversions: ${conversions}`,
        problemIdentified:
          bounceRate > 55
            ? 'Above-target bounce rate indicates landing pages are not immediately routing visitors into deeper specifications or RFQ CTAs.'
            : 'Bounce rate is within healthy engagement limits, with room to raise micro-conversions.',
        suggestedImprovement:
          bounceRate > 55
            ? 'Move primary product specifications and "Request Technical Proposal" CTAs above the fold on top landing URLs.'
            : 'Add contextual datasheet download CTAs midway through high-traffic pages.',
        expectedImpact: 'AI Estimate: Improving internal click-through could raise multi-page exploration by 10–18%.',
        confidenceLevel: totalSessions >= 25 ? 'High' : 'Medium',
        priority: bounceRate > 65 ? 'High' : 'Medium',
      });

      // Form drop-off observation
      if (formStarts > 0) {
        recommendations.push({
          id: 'form_abandonment',
          isAiGenerated: true,
          observation: `${formStarts} visitor(s) began a form; ${formSubmits} submitted and ${formAbandons} abandoned (${formAbandonRate}% drop-off).`,
          supportingData: `Starts: ${formStarts}, Submissions: ${formSubmits}, Abandoned: ${formAbandons}`,
          problemIdentified:
            formAbandonRate > 35
              ? 'Significant abandonment occurs mid-form before submission.'
              : 'Form completion efficiency is positive relative to starts.',
          suggestedImprovement:
            'Inspect Form Analytics to shorten non-essential required fields and add clearer field help text on mobile devices.',
          expectedImpact: 'AI Estimate: Reducing mandatory fields commonly improves completion rate.',
          confidenceLevel: formStarts >= 10 ? 'High' : 'Low',
          priority: formAbandonRate > 40 ? 'High' : 'Low',
        });
      }

      // Low engagement pages
      if (lowDwellPages.length > 0) {
        recommendations.push({
          id: 'low_engagement_pages',
          isAiGenerated: true,
          observation: `Detected ${lowDwellPages.length} URL(s) averaging under 20s dwell time: ${lowDwellPages
            .slice(0, 3)
            .map((p) => p.pageUrl)
            .join(', ')}.`,
          supportingData: lowDwellPages
            .slice(0, 3)
            .map((p) => `${p.pageUrl}: ${Math.round(p._avg.dwellTimeSeconds || 0)}s / ${p._count.pageUrl} visits`)
            .join(' | '),
          problemIdentified: 'Visitors exit these URLs before scrolling through technical sections.',
          suggestedImprovement:
            'Open these pages in the Visual Builder to refine hero clarity, add spec comparison tables, and include related products.',
          expectedImpact: 'AI Estimate: Stronger visual hierarchy typically lengthens reading depth.',
          confidenceLevel: 'Medium',
          priority: 'High',
        });
      }

      // Unresolved technical errors
      if (errorsCount > 0) {
        recommendations.push({
          id: 'technical_errors',
          isAiGenerated: true,
          observation: `${errorsCount} unresolved client-side / API technical error(s) logged during visitor sessions.`,
          supportingData: `Unresolved TechnicalErrorLog entries in period: ${errorsCount}`,
          problemIdentified: 'Runtime errors disrupt form submissions, scripts, or asset loading for visitors.',
          suggestedImprovement: 'Review Technical Errors tab and resolve high-severity failures immediately.',
          expectedImpact: 'Directly eliminates avoidable conversion blockers.',
          confidenceLevel: 'High',
          priority: 'Critical',
        });
      }

      // Zero-result internal searches
      if (zeroSearches.length > 0) {
        recommendations.push({
          id: 'search_gaps',
          isAiGenerated: true,
          observation: `Visitors searched for ${zeroSearches.length} term(s) yielding zero results (top: "${zeroSearches[0].queryText}").`,
          supportingData: zeroSearches.map((z) => `"${z.queryText}" (${z._count.queryText}x)`).join(', '),
          problemIdentified: 'Catalog / article index does not match keywords buyers are typing.',
          suggestedImprovement: 'Publish technical articles or product tags matching these exact buyer search terms.',
          expectedImpact: 'Captures unmet high-intent product demand.',
          confidenceLevel: 'High',
          priority: 'Medium',
        });
      }

      // SEO & Product interest correlation
      recommendations.push({
        id: 'channel_and_seo',
        isAiGenerated: true,
        observation: `Primary traffic source: "${sourceGroups[0]?.trafficSource || 'direct'}" (${
          sourceGroups[0]?._count?.id || 0
        } sessions); ${productEvents} product/datasheet interactions recorded; ${seoLowCount} blog(s) score below 60 SEO.`,
        supportingData: `Product events: ${productEvents}, Low-SEO posts: ${seoLowCount}`,
        problemIdentified: seoLowCount > 0 ? 'Low on-page SEO scores limit organic reach to high-intent buyers.' : 'Organic foundation is solid.',
        suggestedImprovement:
          seoLowCount > 0
            ? 'Prioritize SEO Studio audits on posts scoring < 60 to boost organic search impressions.'
            : 'Expand top-performing product categories with comparison guides.',
        expectedImpact: 'AI Estimate: Higher organic visibility increases sustainable inbound enquiries.',
        confidenceLevel: 'Medium',
        priority: seoLowCount > 0 ? 'Medium' : 'Low',
      });
    }

    const answerSummary =
      totalSessions === 0
        ? `Analysis for "${question}" found 0 recorded sessions in the last ${rangeDays} days. Once live visitor events arrive, concrete observations and data-backed recommendations appear automatically.`
        : `Based on ${totalSessions} live sessions (${totalPageViews} page views, ${conversions} conversions, ${bounceRate}% bounce rate) over the last ${rangeDays} days regarding "${question}", prioritized AI-generated recommendations are listed below with their supporting database metrics.`;

    return NextResponse.json({
      isAiGenerated: true,
      question,
      rangeDays,
      generatedAt: new Date().toISOString(),
      answerSummary,
      snapshot: {
        totalSessions,
        totalPageViews,
        conversions,
        bounceRate,
        formStarts,
        formSubmits,
        formAbandonRate,
        unresolvedErrors: errorsCount,
      },
      recommendations,
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
