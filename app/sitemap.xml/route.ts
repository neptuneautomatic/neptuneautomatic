import { NextRequest, NextResponse } from 'next/server';
import { getCrawlFilesState } from '@/lib/seo/crawlFiles';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const origin = new URL(request.url).origin;
    const state = await getCrawlFilesState(origin);
    return new NextResponse(state.sitemap.content, {
      status: 200,
      headers: {
        'Content-Type': 'application/xml; charset=utf-8',
        'Cache-Control': 'no-store, must-revalidate',
      },
    });
  } catch (err: any) {
    return new NextResponse(
      '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"></urlset>',
      {
        status: 200,
        headers: {
          'Content-Type': 'application/xml; charset=utf-8',
        },
      }
    );
  }
}
