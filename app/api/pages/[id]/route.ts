import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { authenticateRequest } from '@/lib/auth';
import { createAuditLog } from '@/lib/audit';
import { revalidateSite } from '@/lib/revalidateSite';
import { canPublishContent, isAdminOrSuperAdmin } from '@/lib/security/roles';
import { resolvePublicUrlForPageSlug, revalidateAndVerifyUrl } from '@/lib/cms/publishVerify';
import { syncLlmsTxtIfAutoMode } from '@/lib/seo/llmsTxt';

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const user = await authenticateRequest(request);
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const page = await prisma.page.findFirst({
      where: {
        OR: [{ id: params.id }, { slug: params.id }],
      },
      include: {
        author: { select: { id: true, name: true, email: true } },
        sections: { orderBy: { orderIndex: 'asc' } },
        revisions: {
          orderBy: { revisionNumber: 'desc' },
          take: 25,
          include: { author: { select: { id: true, name: true } } },
        },
      },
    });

    if (!page) {
      return NextResponse.json({ error: 'Page not found' }, { status: 404 });
    }

    const seo = await prisma.seoMetadata.findUnique({
      where: {
        entityType_entitySlug: { entityType: 'page', entitySlug: page.slug },
      },
    });

    const now = new Date();
    const hasConflictLock =
      Boolean(page.lockUserId) &&
      page.lockUserId !== user.id &&
      Boolean(page.lockExpiresAt && new Date(page.lockExpiresAt) > now);

    return NextResponse.json({
      page,
      seo,
      conflictLock: hasConflictLock
        ? {
            lockedByUserId: page.lockUserId,
            lockedByName: page.lockUserName || 'Another administrator',
            expiresAt: page.lockExpiresAt,
          }
        : null,
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const user = await authenticateRequest(request);
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await request.json();
    const {
      action,
      revisionId,
      forceOverwrite,
      title,
      slug,
      template,
      description,
      contentHtml,
      contentJson,
      customCss,
      customJs,
      featuredImage,
      parentId,
      headerVisible,
      footerVisible,
      sidebarVisible,
      contentWidth,
      fullWidth,
      backgroundConfig,
      cssClass,
      customFields,
      templateId,
      status,
      visibility,
      scheduledAt,
      seo,
    } = body;

    const existingPage = await prisma.page.findUnique({
      where: { id: params.id },
      include: { _count: { select: { revisions: true } } },
    });

    if (!existingPage) {
      return NextResponse.json({ error: 'Page not found' }, { status: 404 });
    }

    // Lock acquisition / release for multi-tab conflict detection (Module 1.4)
    if (action === 'acquire_lock') {
      const now = new Date();
      if (
        !forceOverwrite &&
        existingPage.lockUserId &&
        existingPage.lockUserId !== user.id &&
        existingPage.lockExpiresAt &&
        new Date(existingPage.lockExpiresAt) > now
      ) {
        return NextResponse.json(
          {
            error: `This page is currently being edited by ${existingPage.lockUserName || 'another user'}.`,
            conflict: true,
            lockedBy: existingPage.lockUserName,
            expiresAt: existingPage.lockExpiresAt,
          },
          { status: 409 }
        );
      }

      await prisma.page.update({
        where: { id: existingPage.id },
        data: {
          lockUserId: user.id,
          lockUserName: user.name,
          lockExpiresAt: new Date(Date.now() + 5 * 60 * 1000),
        },
      });
      return NextResponse.json({ success: true, lockAcquired: true });
    }

    if (action === 'release_lock') {
      if (existingPage.lockUserId === user.id || isAdminOrSuperAdmin(user)) {
        await prisma.page.update({
          where: { id: existingPage.id },
          data: { lockUserId: null, lockUserName: null, lockExpiresAt: null },
        });
      }
      return NextResponse.json({ success: true });
    }

    // Non-destructive revision restore (creates a new revision instead of erasing history)
    if (action === 'restore_revision' && revisionId) {
      const rev = await prisma.pageRevision.findUnique({ where: { id: revisionId } });
      if (!rev || rev.pageId !== existingPage.id) {
        return NextResponse.json({ error: 'Revision not found for this page.' }, { status: 404 });
      }

      const nextRevNum = existingPage._count.revisions + 1;
      await prisma.pageRevision.create({
        data: {
          pageId: existingPage.id,
          title: existingPage.title,
          contentHtml: existingPage.contentHtml,
          contentJson: existingPage.contentJson,
          authorId: user.id,
          revisionNumber: nextRevNum,
        },
      });

      const restored = await prisma.page.update({
        where: { id: existingPage.id },
        data: {
          title: rev.title,
          contentHtml: rev.contentHtml,
          contentJson: rev.contentJson,
          lastEditorName: user.name,
        },
      });

      await createAuditLog({
        userId: user.id,
        userName: user.name,
        action: 'RESTORE_PAGE_REVISION',
        entityType: 'page',
        entityId: existingPage.id,
        details: { restoredFromRevision: rev.revisionNumber, newSnapshot: nextRevNum },
      });

      revalidateSite([`/p/${restored.slug}`, `/${restored.slug}`]);
      return NextResponse.json({ success: true, page: restored });
    }

    // Check active edit lock conflict unless user holds lock or explicitly forces save
    const now = new Date();
    if (
      !forceOverwrite &&
      existingPage.lockUserId &&
      existingPage.lockUserId !== user.id &&
      existingPage.lockExpiresAt &&
      new Date(existingPage.lockExpiresAt) > now
    ) {
      return NextResponse.json(
        {
          error: `Edit conflict detected: "${existingPage.title}" was locked by ${existingPage.lockUserName}. Pass forceOverwrite to override.`,
          conflict: true,
        },
        { status: 409 }
      );
    }

    const nextRevisionNum = existingPage._count.revisions + 1;
    await prisma.pageRevision.create({
      data: {
        pageId: existingPage.id,
        title: existingPage.title,
        contentHtml: existingPage.contentHtml,
        contentJson: existingPage.contentJson,
        authorId: user.id,
        revisionNumber: nextRevisionNum,
      },
    });

    let finalSlug = existingPage.slug;
    if (slug && slug !== existingPage.slug) {
      const normalized = slug
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '');
      const slugCheck = await prisma.page.findUnique({ where: { slug: normalized } });
      if (slugCheck && slugCheck.id !== existingPage.id) {
        return NextResponse.json({ error: 'Slug is already in use by another page' }, { status: 400 });
      }
      finalSlug = normalized;
    }

    let targetStatus = status !== undefined ? status : existingPage.status;
    if ((targetStatus === 'published' || targetStatus === 'scheduled') && !canPublishContent(user)) {
      targetStatus = 'pending_review';
    }

    const serializedJson =
      contentJson !== undefined
        ? contentJson
          ? typeof contentJson === 'string'
            ? contentJson
            : JSON.stringify(contentJson)
          : null
        : existingPage.contentJson;

    const safeCustomJs =
      customJs !== undefined
        ? isAdminOrSuperAdmin(user)
          ? customJs
          : existingPage.customJs
        : existingPage.customJs;

    const parsedSchedule =
      scheduledAt !== undefined
        ? scheduledAt
          ? new Date(scheduledAt)
          : null
        : existingPage.scheduledAt;

    const updated = await prisma.page.update({
      where: { id: existingPage.id },
      data: {
        title: title !== undefined ? title : existingPage.title,
        slug: finalSlug,
        template: template !== undefined ? template : existingPage.template,
        description: description !== undefined ? description : existingPage.description,
        contentHtml: contentHtml !== undefined ? contentHtml : existingPage.contentHtml,
        contentJson: serializedJson,
        customCss: customCss !== undefined ? customCss : existingPage.customCss,
        customJs: safeCustomJs,
        featuredImage: featuredImage !== undefined ? featuredImage : existingPage.featuredImage,
        parentId: parentId !== undefined ? parentId || null : existingPage.parentId,
        headerVisible: headerVisible !== undefined ? Boolean(headerVisible) : existingPage.headerVisible,
        footerVisible: footerVisible !== undefined ? Boolean(footerVisible) : existingPage.footerVisible,
        sidebarVisible: sidebarVisible !== undefined ? Boolean(sidebarVisible) : existingPage.sidebarVisible,
        contentWidth: contentWidth !== undefined ? contentWidth : existingPage.contentWidth,
        fullWidth: fullWidth !== undefined ? Boolean(fullWidth) : existingPage.fullWidth,
        backgroundConfigJson:
          backgroundConfig !== undefined
            ? backgroundConfig
              ? typeof backgroundConfig === 'string'
                ? backgroundConfig
                : JSON.stringify(backgroundConfig)
              : null
            : existingPage.backgroundConfigJson,
        cssClass: cssClass !== undefined ? cssClass : existingPage.cssClass,
        customFieldsJson:
          customFields !== undefined
            ? customFields
              ? JSON.stringify(customFields)
              : null
            : existingPage.customFieldsJson,
        templateId: templateId !== undefined ? templateId || null : existingPage.templateId,
        status: targetStatus,
        visibility: visibility !== undefined ? visibility : existingPage.visibility,
        scheduledAt: targetStatus === 'scheduled' ? parsedSchedule : targetStatus === 'published' ? null : existingPage.scheduledAt,
        publishedAt:
          targetStatus === 'published' && existingPage.status !== 'published'
            ? new Date()
            : existingPage.publishedAt,
        deletedAt: targetStatus === 'trash' ? new Date() : null,
        lastEditorName: user.name,
        lockUserId: user.id,
        lockUserName: user.name,
        lockExpiresAt: new Date(Date.now() + 5 * 60 * 1000),
      },
    });

    const publicPath = resolvePublicUrlForPageSlug(updated.slug);

    if (seo) {
      await prisma.seoMetadata.upsert({
        where: {
          entityType_entitySlug: { entityType: 'page', entitySlug: updated.slug },
        },
        update: {
          entityId: updated.id,
          title: seo.title || updated.title,
          description: seo.description || updated.description || '',
          focusKeyword: seo.focusKeyword || '',
          canonicalUrl: seo.canonicalUrl || publicPath,
          robotsIndex: seo.robotsIndex !== false,
          robotsFollow: seo.robotsFollow !== false,
          ogTitle: seo.ogTitle || updated.title,
          ogDescription: seo.ogDescription || seo.description || '',
          ogImage: seo.ogImage || updated.featuredImage,
          schemaType: seo.schemaType || 'WebPage',
          schemaJson: seo.schemaJson || null,
        },
        create: {
          entityType: 'page',
          entityId: updated.id,
          entitySlug: updated.slug,
          title: seo.title || updated.title,
          description: seo.description || updated.description || '',
          focusKeyword: seo.focusKeyword || '',
          canonicalUrl: seo.canonicalUrl || publicPath,
          robotsIndex: seo.robotsIndex !== false,
          robotsFollow: seo.robotsFollow !== false,
          ogTitle: seo.ogTitle || updated.title,
          ogDescription: seo.ogDescription || seo.description || '',
          ogImage: seo.ogImage || updated.featuredImage,
          schemaType: seo.schemaType || 'WebPage',
          schemaJson: seo.schemaJson || null,
        },
      });
    }

    await createAuditLog({
      userId: user.id,
      userName: user.name,
      action: targetStatus === 'published' ? 'PUBLISH_PAGE' : 'UPDATE_PAGE',
      entityType: 'page',
      entityId: updated.id,
      details: { title: updated.title, status: updated.status, revision: nextRevisionNum },
    });

    const origin = new URL(request.url).origin;
    const verification =
      updated.status === 'published'
        ? await (async () => {
            await syncLlmsTxtIfAutoMode(origin);
            return revalidateAndVerifyUrl(
              origin,
              [`/p/${updated.slug}`, `/${updated.slug}`, `/p/${existingPage.slug}`, `/${existingPage.slug}`, '/'],
              publicPath
            );
          })()
        : (revalidateSite([`/p/${updated.slug}`, `/${updated.slug}`]),
          { revalidatedPaths: [], verified: true, httpStatus: null, message: `Updated (${updated.status}).` });

    return NextResponse.json({ success: true, page: updated, verification });
  } catch (error: any) {
    console.error('Update page error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const user = await authenticateRequest(request);
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const permanent = searchParams.get('permanent') === 'true';

    const page = await prisma.page.findUnique({ where: { id: params.id } });
    if (!page) {
      return NextResponse.json({ error: 'Page not found' }, { status: 404 });
    }

    if (permanent) {
      await prisma.page.delete({ where: { id: params.id } });
    } else {
      await prisma.page.update({
        where: { id: params.id },
        data: { status: 'trash', deletedAt: new Date(), lastEditorName: user.name },
      });
    }

    await createAuditLog({
      userId: user.id,
      userName: user.name,
      action: permanent ? 'PERMANENT_DELETE_PAGE' : 'TRASH_PAGE',
      entityType: 'page',
      entityId: params.id,
      details: { title: page.title, slug: page.slug },
    });

    revalidateSite([`/p/${page.slug}`, `/${page.slug}`]);

    return NextResponse.json({
      success: true,
      message: permanent ? 'Page permanently deleted' : 'Page moved to trash',
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
