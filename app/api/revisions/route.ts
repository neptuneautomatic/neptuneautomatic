import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { authenticateRequest } from '@/lib/auth';
import { createAuditLog } from '@/lib/audit';
import { revalidateSite } from '@/lib/revalidateSite';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const user = await authenticateRequest(request);
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const typeFilter = searchParams.get('type') || 'all';
    const limit = Math.min(100, Math.max(10, parseInt(searchParams.get('limit') || '50', 10)));

    const [pageRevs, postRevs, eventRevs, templateRevs, sysRevs] = await Promise.all([
      typeFilter === 'all' || typeFilter === 'page'
        ? prisma.pageRevision.findMany({
            take: limit,
            orderBy: { createdAt: 'desc' },
            include: { page: { select: { slug: true } }, author: { select: { name: true } } },
          })
        : Promise.resolve([]),
      typeFilter === 'all' || typeFilter === 'post'
        ? prisma.postRevision.findMany({
            take: limit,
            orderBy: { createdAt: 'desc' },
            include: { post: { select: { slug: true } }, author: { select: { name: true } } },
          })
        : Promise.resolve([]),
      typeFilter === 'all' || typeFilter === 'event'
        ? prisma.eventRevision.findMany({
            take: limit,
            orderBy: { createdAt: 'desc' },
            include: { event: { select: { slug: true } } },
          })
        : Promise.resolve([]),
      typeFilter === 'all' || typeFilter === 'template'
        ? prisma.builderTemplateRevision.findMany({
            take: limit,
            orderBy: { createdAt: 'desc' },
            include: { template: { select: { name: true, templateType: true } } },
          })
        : Promise.resolve([]),
      prisma.systemRevision.findMany({
        take: limit,
        where: typeFilter !== 'all' ? { entityType: typeFilter } : undefined,
        orderBy: { createdAt: 'desc' },
      }),
    ]);

    const revisions = [
      ...pageRevs.map((r) => ({
        id: r.id,
        source: 'pageRevision',
        entityType: 'page',
        entityId: r.pageId,
        title: r.title,
        slug: r.page?.slug || '',
        revisionNumber: r.revisionNumber,
        authorName: r.author?.name || 'Admin',
        summary: `Page revision #${r.revisionNumber}`,
        snapshot: { title: r.title, contentHtml: r.contentHtml, contentJson: r.contentJson },
        createdAt: r.createdAt,
      })),
      ...postRevs.map((r) => ({
        id: r.id,
        source: 'postRevision',
        entityType: 'post',
        entityId: r.postId,
        title: r.title,
        slug: r.post?.slug || '',
        revisionNumber: r.revisionNumber,
        authorName: r.author?.name || 'Admin',
        summary: `Blog revision #${r.revisionNumber}`,
        snapshot: { title: r.title, contentHtml: r.contentHtml, contentJson: r.contentJson },
        createdAt: r.createdAt,
      })),
      ...eventRevs.map((r) => ({
        id: r.id,
        source: 'eventRevision',
        entityType: 'event',
        entityId: r.eventId,
        title: r.title,
        slug: r.event?.slug || '',
        revisionNumber: r.revisionNumber,
        authorName: r.authorName || 'Admin',
        summary: `Event revision #${r.revisionNumber}`,
        snapshot: { title: r.title, description: r.description, overviewHtml: r.overviewHtml, contentJson: r.contentJson },
        createdAt: r.createdAt,
      })),
      ...templateRevs.map((r) => ({
        id: r.id,
        source: 'templateRevision',
        entityType: 'template',
        entityId: r.templateId,
        title: r.template?.name || 'Template',
        slug: r.template?.templateType || '',
        revisionNumber: r.revisionNumber,
        authorName: r.authorName || 'Admin',
        summary: `Template revision #${r.revisionNumber}`,
        snapshot: { contentJson: r.contentJson, cssContent: r.cssContent },
        createdAt: r.createdAt,
      })),
      ...sysRevs.map((r) => ({
        id: r.id,
        source: 'systemRevision',
        entityType: r.entityType,
        entityId: r.entityId,
        title: r.title,
        slug: '',
        revisionNumber: null,
        authorName: r.authorName || 'Admin',
        summary: r.changeSummary || `${r.entityType} update`,
        snapshot: { previousJson: r.previousJson, newJson: r.newJson },
        createdAt: r.createdAt,
      })),
    ].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    return NextResponse.json({ revisions: revisions.slice(0, 120) });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const user = await authenticateRequest(request);
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await request.json();
    const { source, revisionId } = body;
    if (!source || !revisionId) {
      return NextResponse.json({ error: 'Revision source and revisionId required' }, { status: 400 });
    }

    if (source === 'pageRevision') {
      const rev = await prisma.pageRevision.findUnique({ where: { id: revisionId } });
      if (!rev) return NextResponse.json({ error: 'Revision not found' }, { status: 404 });
      const cur = await prisma.page.findUnique({ where: { id: rev.pageId }, include: { _count: { select: { revisions: true } } } });
      if (!cur) return NextResponse.json({ error: 'Page not found' }, { status: 404 });

      await prisma.pageRevision.create({
        data: {
          pageId: cur.id,
          title: cur.title,
          contentHtml: cur.contentHtml,
          contentJson: cur.contentJson,
          authorId: user.id,
          revisionNumber: cur._count.revisions + 1,
        },
      });
      await prisma.page.update({
        where: { id: cur.id },
        data: {
          title: rev.title,
          contentHtml: rev.contentHtml,
          contentJson: rev.contentJson,
          lastEditorName: user.name,
        },
      });
      revalidateSite([`/${cur.slug}`, `/p/${cur.slug}`]);
    } else if (source === 'postRevision') {
      const rev = await prisma.postRevision.findUnique({ where: { id: revisionId } });
      if (!rev) return NextResponse.json({ error: 'Revision not found' }, { status: 404 });
      const cur = await prisma.post.findUnique({ where: { id: rev.postId }, include: { _count: { select: { revisions: true } } } });
      if (!cur) return NextResponse.json({ error: 'Post not found' }, { status: 404 });

      await prisma.postRevision.create({
        data: {
          postId: cur.id,
          title: cur.title,
          contentHtml: cur.contentHtml,
          contentJson: cur.contentJson,
          authorId: user.id,
          revisionNumber: cur._count.revisions + 1,
        },
      });
      await prisma.post.update({
        where: { id: cur.id },
        data: {
          title: rev.title,
          contentHtml: rev.contentHtml,
          contentJson: rev.contentJson,
          lastEditorName: user.name,
        },
      });
      revalidateSite(['/blogs', `/blogs/${cur.slug}`]);
    } else if (source === 'eventRevision') {
      const rev = await prisma.eventRevision.findUnique({ where: { id: revisionId } });
      if (!rev) return NextResponse.json({ error: 'Revision not found' }, { status: 404 });
      const cur = await prisma.event.findUnique({ where: { id: rev.eventId }, include: { _count: { select: { revisions: true } } } });
      if (!cur) return NextResponse.json({ error: 'Event not found' }, { status: 404 });

      await prisma.eventRevision.create({
        data: {
          eventId: cur.id,
          title: cur.title,
          description: cur.description,
          overviewHtml: cur.overviewHtml,
          contentJson: cur.contentJson,
          authorName: user.name,
          revisionNumber: cur._count.revisions + 1,
        },
      });
      await prisma.event.update({
        where: { id: cur.id },
        data: {
          title: rev.title,
          description: rev.description ?? cur.description,
          overviewHtml: rev.overviewHtml ?? cur.overviewHtml,
          contentJson: rev.contentJson,
        },
      });
      revalidateSite(['/events', `/events/${cur.slug}`]);
    } else if (source === 'templateRevision') {
      const rev = await prisma.builderTemplateRevision.findUnique({ where: { id: revisionId } });
      if (!rev) return NextResponse.json({ error: 'Revision not found' }, { status: 404 });
      const cur = await prisma.builderTemplate.findUnique({ where: { id: rev.templateId }, include: { _count: { select: { revisions: true } } } });
      if (!cur) return NextResponse.json({ error: 'Template not found' }, { status: 404 });

      await prisma.builderTemplateRevision.create({
        data: {
          templateId: cur.id,
          contentJson: cur.contentJson,
          cssContent: cur.cssContent,
          revisionNumber: cur._count.revisions + 1,
          authorName: user.name,
        },
      });
      await prisma.builderTemplate.update({
        where: { id: cur.id },
        data: {
          contentJson: rev.contentJson,
          cssContent: rev.cssContent,
        },
      });
      revalidateSite();
    } else {
      return NextResponse.json({ error: 'This revision entry is view-only audit history.' }, { status: 400 });
    }

    await createAuditLog({
      userId: user.id,
      userName: user.name,
      action: 'RESTORE_REVISION',
      entityType: source,
      entityId: revisionId,
    });

    return NextResponse.json({ success: true, message: 'Revision restored non-destructively (new snapshot saved).' });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
