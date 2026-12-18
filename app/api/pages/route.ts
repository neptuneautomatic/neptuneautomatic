import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { authenticateRequest } from '@/lib/auth';
import { createAuditLog } from '@/lib/audit';
import { revalidateSite } from '@/lib/revalidateSite';
import { canPublishContent, isAdminOrSuperAdmin } from '@/lib/security/roles';
import { runScheduledPublishingIfDue } from '@/lib/cms/scheduler';
import { resolvePublicUrlForPageSlug, revalidateAndVerifyUrl } from '@/lib/cms/publishVerify';

export async function GET(request: NextRequest) {
  const user = await authenticateRequest(request);
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  await runScheduledPublishingIfDue();

  const { searchParams } = new URL(request.url);
  const search = (searchParams.get('search') || '').trim();
  const status = searchParams.get('status') || '';
  const template = searchParams.get('template') || '';
  const includeTrash = searchParams.get('includeTrash') === 'true';

  const where: any = {};
  if (!includeTrash && status !== 'trash') {
    where.deletedAt = null;
    where.status = { not: 'trash' };
  }
  if (status && status !== 'all') where.status = status;
  if (template && template !== 'all') where.template = template;
  if (search) {
    where.OR = [
      { title: { contains: search } },
      { slug: { contains: search } },
      { description: { contains: search } },
    ];
  }

  try {
    const pages = await prisma.page.findMany({
      where,
      orderBy: [{ orderIndex: 'asc' }, { updatedAt: 'desc' }],
      include: {
        author: { select: { id: true, name: true, email: true } },
        parent: { select: { id: true, title: true, slug: true } },
        _count: { select: { revisions: true, sections: true } },
      },
    });

    return NextResponse.json({ pages });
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
    const {
      title,
      slug,
      template = 'default',
      description = '',
      contentHtml = '',
      contentJson,
      customCss,
      customJs,
      featuredImage,
      parentId,
      headerVisible = true,
      footerVisible = true,
      sidebarVisible = false,
      contentWidth = 'boxed',
      fullWidth = false,
      backgroundConfig,
      cssClass,
      customFields,
      templateId,
      status = 'published',
      visibility = 'public',
      scheduledAt,
      seo,
    } = body;

    if (!title) {
      return NextResponse.json({ error: 'Page title is required' }, { status: 400 });
    }

    const finalSlug = (slug || title)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');

    if (!finalSlug) {
      return NextResponse.json({ error: 'Valid URL slug is required' }, { status: 400 });
    }

    const existing = await prisma.page.findUnique({ where: { slug: finalSlug } });
    if (existing) {
      return NextResponse.json(
        { error: `A page with URL slug "${finalSlug}" already exists.` },
        { status: 400 }
      );
    }

    let targetStatus = status;
    if ((targetStatus === 'published' || targetStatus === 'scheduled') && !canPublishContent(user)) {
      targetStatus = 'pending_review';
    }

    const parsedSchedule = scheduledAt ? new Date(scheduledAt) : null;
    if (targetStatus === 'scheduled' && (!parsedSchedule || isNaN(parsedSchedule.getTime()))) {
      return NextResponse.json({ error: 'Valid scheduled date/time is required.' }, { status: 400 });
    }

    const serializedJson = contentJson
      ? typeof contentJson === 'string'
        ? contentJson
        : JSON.stringify(contentJson)
      : null;

    const safeCustomJs =
      customJs !== undefined && isAdminOrSuperAdmin(user) ? String(customJs) : null;

    const page = await prisma.page.create({
      data: {
        title,
        slug: finalSlug,
        template,
        description: description || null,
        contentHtml: contentHtml || '',
        contentJson: serializedJson,
        customCss: customCss || null,
        customJs: safeCustomJs,
        featuredImage: featuredImage || null,
        parentId: parentId || null,
        headerVisible: Boolean(headerVisible),
        footerVisible: Boolean(footerVisible),
        sidebarVisible: Boolean(sidebarVisible),
        contentWidth: contentWidth || 'boxed',
        fullWidth: Boolean(fullWidth),
        backgroundConfigJson: backgroundConfig
          ? typeof backgroundConfig === 'string'
            ? backgroundConfig
            : JSON.stringify(backgroundConfig)
          : null,
        cssClass: cssClass || null,
        customFieldsJson: customFields ? JSON.stringify(customFields) : null,
        templateId: templateId || null,
        status: targetStatus,
        visibility,
        scheduledAt: targetStatus === 'scheduled' ? parsedSchedule : null,
        publishedAt: targetStatus === 'published' ? new Date() : null,
        authorId: user.id,
        lastEditorName: user.name,
      },
    });

    await prisma.pageRevision.create({
      data: {
        pageId: page.id,
        title: page.title,
        contentHtml: page.contentHtml,
        contentJson: page.contentJson,
        authorId: user.id,
        revisionNumber: 1,
      },
    });

    const publicPath = resolvePublicUrlForPageSlug(page.slug);

    if (seo) {
      await prisma.seoMetadata.upsert({
        where: {
          entityType_entitySlug: { entityType: 'page', entitySlug: page.slug },
        },
        update: {
          entityId: page.id,
          title: seo.title || page.title,
          description: seo.description || page.description || '',
          focusKeyword: seo.focusKeyword || '',
          canonicalUrl: seo.canonicalUrl || publicPath,
          robotsIndex: seo.robotsIndex !== false,
          robotsFollow: seo.robotsFollow !== false,
          ogTitle: seo.ogTitle || page.title,
          ogDescription: seo.ogDescription || seo.description || '',
          ogImage: seo.ogImage || page.featuredImage,
          schemaType: seo.schemaType || 'WebPage',
          schemaJson: seo.schemaJson || null,
        },
        create: {
          entityType: 'page',
          entityId: page.id,
          entitySlug: page.slug,
          title: seo.title || page.title,
          description: seo.description || page.description || '',
          focusKeyword: seo.focusKeyword || '',
          canonicalUrl: seo.canonicalUrl || publicPath,
          robotsIndex: seo.robotsIndex !== false,
          robotsFollow: seo.robotsFollow !== false,
          ogTitle: seo.ogTitle || page.title,
          ogDescription: seo.ogDescription || seo.description || '',
          ogImage: seo.ogImage || page.featuredImage,
          schemaType: seo.schemaType || 'WebPage',
          schemaJson: seo.schemaJson || null,
        },
      });
    }

    await createAuditLog({
      userId: user.id,
      userName: user.name,
      action: 'CREATE_PAGE',
      entityType: 'page',
      entityId: page.id,
      details: { title: page.title, slug: page.slug, status: page.status },
    });

    const origin = new URL(request.url).origin;
    const verification =
      page.status === 'published'
        ? await revalidateAndVerifyUrl(origin, [`/p/${page.slug}`, `/${page.slug}`, '/'], publicPath)
        : (revalidateSite([`/p/${page.slug}`, `/${page.slug}`]),
          { revalidatedPaths: [], verified: true, httpStatus: null, message: `Saved as ${page.status}.` });

    return NextResponse.json({ success: true, page, verification }, { status: 201 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
