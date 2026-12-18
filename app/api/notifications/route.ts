import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { authenticateRequest } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const user = await authenticateRequest(request);
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const [notifications, unreadCount, pendingComments, pendingSubmissions, unresolvedErrors] =
      await Promise.all([
        prisma.notification.findMany({
          take: 35,
          orderBy: { createdAt: 'desc' },
        }),
        prisma.notification.count({ where: { isRead: false } }),
        prisma.blogComment.count({ where: { status: 'pending' } }),
        prisma.formSubmission.count({ where: { status: 'pending' } }),
        prisma.technicalErrorLog.count({ where: { resolved: false } }),
      ]);

    const liveAlerts: any[] = [];
    if (pendingComments > 0) {
      liveAlerts.push({
        id: 'live-pending-comments',
        title: `${pendingComments} Pending Blog Comment(s)`,
        message: 'Visitor comments awaiting administrator moderation approval.',
        type: 'comment',
        isRead: false,
        link: '/admin/comments',
        createdAt: new Date().toISOString(),
        synthetic: true,
      });
    }
    if (pendingSubmissions > 0) {
      liveAlerts.push({
        id: 'live-pending-enquiries',
        title: `${pendingSubmissions} Unreviewed Enquiries`,
        message: 'New RFQ or Contact Us submissions awaiting sales review.',
        type: 'inquiry',
        isRead: false,
        link: '/admin/submissions',
        createdAt: new Date().toISOString(),
        synthetic: true,
      });
    }
    if (unresolvedErrors > 0) {
      liveAlerts.push({
        id: 'live-unresolved-errors',
        title: `${unresolvedErrors} Unresolved Technical Error(s)`,
        message: 'Open technical telemetry incidents flagged on public routes.',
        type: 'warning',
        isRead: false,
        link: '/admin/analytics?tab=errors',
        createdAt: new Date().toISOString(),
        synthetic: true,
      });
    }

    return NextResponse.json({
      notifications: [...liveAlerts, ...notifications],
      unreadCount: unreadCount + liveAlerts.length,
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  const user = await authenticateRequest(request);
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await request.json().catch(() => ({}));
    if (body?.id && !String(body.id).startsWith('live-')) {
      await prisma.notification.update({
        where: { id: body.id },
        data: { isRead: body.isRead !== undefined ? Boolean(body.isRead) : true },
      });
      return NextResponse.json({ success: true });
    }

    await prisma.notification.updateMany({
      where: { isRead: false },
      data: { isRead: true },
    });

    return NextResponse.json({ success: true, message: 'All notifications marked as read' });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  const user = await authenticateRequest(request);
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const id = new URL(request.url).searchParams.get('id');
    if (id && !id.startsWith('live-')) {
      await prisma.notification.delete({ where: { id } });
    } else {
      await prisma.notification.deleteMany({ where: { isRead: true } });
    }
    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
