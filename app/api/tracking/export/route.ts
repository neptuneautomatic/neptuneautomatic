import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { authenticateRequest } from '@/lib/auth';
import { logAdminAudit } from '@/lib/audit';

export async function GET(request: NextRequest) {
  const user = await authenticateRequest(request);
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const type = searchParams.get('type') || 'events';
  const format = searchParams.get('format') || 'csv';

  try {
    let data: any[] = [];
    let filename = `neptune_${type}_${new Date().toISOString().split('T')[0]}`;

    if (type === 'visitors') {
      const visitors = await prisma.visitor.findMany({
        take: 2000,
        orderBy: { lastSeenAt: 'desc' },
      });
      data = visitors.map((v) => ({
        id: v.id,
        anonymousId: v.anonymousId,
        visitorType: v.visitorType,
        deviceType: v.deviceType,
        browser: v.browser || 'Unknown',
        os: v.os || 'Unknown',
        landingPage: v.initialLandingPage || '/',
        referrer: v.initialReferrer || 'Direct',
        firstSeenAt: v.firstSeenAt.toISOString(),
        lastSeenAt: v.lastSeenAt.toISOString(),
        totalSessions: v.totalSessions,
        totalEvents: v.totalEvents,
      }));
    } else if (type === 'sessions') {
      const sessions = await prisma.session.findMany({
        take: 2000,
        orderBy: { startedAt: 'desc' },
        include: { visitor: { select: { anonymousId: true, visitorType: true } } },
      });
      data = sessions.map((s) => ({
        sessionId: s.sessionId,
        visitorId: s.visitor.anonymousId,
        visitorType: s.visitor.visitorType,
        landingPage: s.landingPage,
        exitPage: s.exitPage || '/',
        trafficSource: s.trafficSource,
        deviceType: s.deviceType,
        browser: s.browser || 'Unknown',
        os: s.os || 'Unknown',
        pageViews: s.pageViewsCount,
        eventsCount: s.eventsCount,
        durationSeconds: s.durationSeconds,
        isBounce: s.isBounce ? 'Yes' : 'No',
        status: s.status,
        startedAt: s.startedAt.toISOString(),
      }));
    } else if (type === 'conversions') {
      const conversions = await prisma.conversionLog.findMany({
        take: 2000,
        orderBy: { createdAt: 'desc' },
      });
      data = conversions.map((c) => ({
        id: c.id,
        conversionKey: c.conversionKey,
        label: c.conversionLabel,
        pageUrl: c.pageUrl,
        createdAt: c.createdAt.toISOString(),
      }));
    } else {
      // Default: events
      const events = await prisma.trackingEvent.findMany({
        take: 3000,
        orderBy: { timestamp: 'desc' },
      });
      data = events.map((e) => ({
        eventId: e.eventId,
        eventName: e.eventName,
        category: e.eventCategory,
        action: e.eventAction,
        label: e.eventLabel || '',
        pageUrl: e.pageUrl,
        elementText: e.elementText || '',
        deviceType: e.deviceType || 'desktop',
        timestamp: e.timestamp.toISOString(),
      }));
    }

    // Log the export in Admin Audit Trail
    await logAdminAudit({
      req: request,
      userId: user.id,
      userName: user.name,
      action: 'EXPORT',
      entityType: 'report',
      details: { exportType: type, format, recordCount: data.length },
    });

    // Format as JSON, Excel (.xls), or CSV
    if (format === 'json') {
      return new NextResponse(JSON.stringify(data, null, 2), {
        status: 200,
        headers: {
          'Content-Type': 'application/json',
          'Content-Disposition': `attachment; filename="${filename}.json"`,
        },
      });
    }

    if (format === 'xls') {
      if (data.length === 0) {
        return new NextResponse('<table><tr><td>No records found</td></tr></table>', {
          status: 200,
          headers: {
            'Content-Type': 'application/vnd.ms-excel; charset=utf-8',
            'Content-Disposition': `attachment; filename="${filename}.xls"`,
          },
        });
      }
      const headers = Object.keys(data[0]);
      const esc = (v: any) =>
        String(v ?? '')
          .replace(/&/g, '&amp;')
          .replace(/</g, '&lt;')
          .replace(/>/g, '&gt;');
      const tableHtml = `<html><head><meta charset="utf-8"/></head><body><table border="1"><thead><tr>${headers
        .map((h) => `<th>${esc(h)}</th>`)
        .join('')}</tr></thead><tbody>${data
        .map((row) => `<tr>${headers.map((h) => `<td>${esc(row[h])}</td>`).join('')}</tr>`)
        .join('')}</tbody></table></body></html>`;
      return new NextResponse(tableHtml, {
        status: 200,
        headers: {
          'Content-Type': 'application/vnd.ms-excel; charset=utf-8',
          'Content-Disposition': `attachment; filename="${filename}.xls"`,
        },
      });
    }

    // Generate CSV
    if (data.length === 0) {
      return new NextResponse('No records found', { status: 200 });
    }

    const headers = Object.keys(data[0]);
    const csvRows = [
      headers.join(','),
      ...data.map((row) =>
        headers
          .map((fieldName) => {
            const val = row[fieldName] === null || row[fieldName] === undefined ? '' : String(row[fieldName]);
            return `"${val.replace(/"/g, '""')}"`;
          })
          .join(',')
      ),
    ];

    const csvContent = csvRows.join('\r\n');

    return new NextResponse(csvContent, {
      status: 200,
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="${filename}.csv"`,
      },
    });
  } catch (err: any) {
    console.error('Error generating export:', err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
