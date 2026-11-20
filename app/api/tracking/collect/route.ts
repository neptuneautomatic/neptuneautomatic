import { NextRequest, NextResponse } from 'next/server';
import { processEventsBatch, IncomingEvent } from '@/lib/tracking/serverTracker';

export async function POST(request: NextRequest) {
  try {
    let body: any = null;
    const contentType = request.headers.get('content-type') || '';

    // Handle standard application/json or text/plain (used by navigator.sendBeacon)
    if (contentType.includes('application/json') || contentType.includes('text/plain')) {
      const text = await request.text();
      if (text) {
        body = JSON.parse(text);
      }
    } else {
      body = await request.json();
    }

    if (!body) {
      return NextResponse.json({ error: 'Empty payload' }, { status: 400 });
    }

    const events: IncomingEvent[] = Array.isArray(body.events)
      ? body.events
      : Array.isArray(body)
      ? body
      : [body];

    const userAgent = request.headers.get('user-agent') || '';
    const forwardedFor = request.headers.get('x-forwarded-for');
    const clientIp = forwardedFor ? forwardedFor.split(',')[0].trim() : request.headers.get('x-real-ip') || '127.0.0.1';

    const result = await processEventsBatch(events, userAgent, clientIp);

    return NextResponse.json({
      success: true,
      processed: result.processed,
      errors: result.errors.length > 0 ? result.errors : undefined,
    });
  } catch (err: any) {
    console.error('Tracking ingestion failed:', err);
    return NextResponse.json({ error: 'Ingestion failed', details: err.message }, { status: 500 });
  }
}

export async function GET() {
  return NextResponse.json({
    status: 'online',
    system: 'Neptune Website Intelligence & User Journey Ingestion Engine',
    version: '2.0.0',
    timestamp: new Date().toISOString(),
  });
}
