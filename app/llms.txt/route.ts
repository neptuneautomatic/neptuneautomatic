import { NextRequest, NextResponse } from 'next/server';
import prisma from '@/lib/prisma';
import {
  generateDynamicLlmsTxt,
  validateLlmsTxtMarkdown,
  getConfiguredBaseDomain,
} from '@/lib/seo/llmsTxt';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const latestPublished = await prisma.llmsTxtVersion.findFirst({
      where: { status: 'published' },
      orderBy: { versionNumber: 'desc' },
    });

    if (latestPublished && latestPublished.content) {
      return new NextResponse(latestPublished.content, {
        status: 200,
        headers: {
          'Content-Type': 'text/plain; charset=utf-8',
          'Cache-Control': 'public, max-age=60, must-revalidate',
          'X-Llms-Version': String(latestPublished.versionNumber),
        },
      });
    }

    const origin = new URL(request.url).origin;
    const generated = await generateDynamicLlmsTxt(origin);
    const val = validateLlmsTxtMarkdown(generated);

    // Seed initial version v1 in auto mode when accessed if empty
    const saved = await prisma.llmsTxtVersion
      .create({
        data: {
          versionNumber: 1,
          mode: 'auto',
          content: generated,
          sizeBytes: Buffer.byteLength(generated, 'utf8'),
          validationStatus: val.status,
          validationErrors: JSON.stringify(val.errors),
          status: 'published',
          liveUrl: `${await getConfiguredBaseDomain(origin)}/llms.txt`,
          publishedAt: new Date(),
          createdByName: 'System',
        },
      })
      .catch(() => null);

    return new NextResponse(generated, {
      status: 200,
      headers: {
        'Content-Type': 'text/plain; charset=utf-8',
        'Cache-Control': 'public, max-age=60, must-revalidate',
        'X-Llms-Version': String(saved?.versionNumber || 1),
      },
    });
  } catch {
    return new NextResponse('# Neptune Automatic Pvt. Ltd.\n\nWebsite: https://www.neptuneautomatic.com/\n', {
      status: 200,
      headers: {
        'Content-Type': 'text/plain; charset=utf-8',
      },
    });
  }
}
