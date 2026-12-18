import { NextRequest, NextResponse } from 'next/server';
import { getCrawlFilesState } from '@/lib/seo/crawlFiles';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const origin = new URL(request.url).origin;
    const state = await getCrawlFilesState(origin);
    return new NextResponse(state.robots.content, {
      status: 200,
      headers: {
        'Content-Type': 'text/plain; charset=utf-8',
        'Cache-Control': 'no-store, must-revalidate',
      },
    });
  } catch (err: any) {
    return new NextResponse('User-Agent: *\nDisallow: /admin/\nDisallow: /api/\n', {
      status: 200,
      headers: {
        'Content-Type': 'text/plain; charset=utf-8',
      },
    });
  }
}
