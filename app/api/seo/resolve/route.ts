import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const isInternalCheck = request.headers.get('x-internal-redirect-check') === '1';
  if (!isInternalCheck) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const { searchParams } = new URL(request.url);
  const rawPath = searchParams.get('path') || '';

  if (!rawPath || rawPath === '/') {
    return NextResponse.json({ redirect: null });
  }

  const normalized = rawPath.startsWith('/') ? rawPath : `/${rawPath}`;
  const withoutTrailing = normalized.length > 1 ? normalized.replace(/\/+$/, '') : normalized;
  const withTrailing = normalized.endsWith('/') ? normalized : `${normalized}/`;

  try {
    const match = await prisma.redirect.findFirst({
      where: {
        isActive: true,
        sourceUrl: { in: [normalized, withoutTrailing, withTrailing] },
      },
    });

    if (!match) {
      return NextResponse.json({ redirect: null });
    }

    // Increment hit count asynchronously without blocking redirect
    prisma.redirect
      .update({
        where: { id: match.id },
        data: { hitCount: { increment: 1 } },
      })
      .catch(() => {});

    return NextResponse.json({
      redirect: {
        targetUrl: match.targetUrl,
        statusCode: match.statusCode === 302 ? 302 : 301,
      },
    });
  } catch {
    return NextResponse.json({ redirect: null });
  }
}
