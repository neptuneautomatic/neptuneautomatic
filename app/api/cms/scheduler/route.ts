import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { authenticateRequest } from '@/lib/auth';
import { runScheduledPublishingIfDue } from '@/lib/cms/scheduler';

export async function GET(request: NextRequest) {
  const user = await authenticateRequest(request);
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const [pages, posts, products, events] = await Promise.all([
    prisma.page.findMany({ where: { status: 'scheduled', deletedAt: null }, select: { id: true, title: true, slug: true, scheduledAt: true } }),
    prisma.post.findMany({ where: { status: 'scheduled', deletedAt: null }, select: { id: true, title: true, slug: true, scheduledAt: true } }),
    prisma.product.findMany({ where: { status: 'scheduled', deletedAt: null }, select: { id: true, name: true, slug: true, scheduledAt: true } }),
    prisma.event.findMany({ where: { status: 'scheduled', deletedAt: null }, select: { id: true, shortName: true, slug: true, scheduledAt: true } }),
  ]);

  return NextResponse.json({
    scheduled: { pages, posts, products, events },
  });
}

export async function POST(request: NextRequest) {
  const user = await authenticateRequest(request);
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const promoted = await runScheduledPublishingIfDue(true);
  return NextResponse.json({ success: true, promotedCount: promoted });
}
