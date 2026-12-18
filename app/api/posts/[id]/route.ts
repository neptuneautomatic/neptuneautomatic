import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { authenticateRequest } from '@/lib/auth';
import { createAuditLog } from '@/lib/audit';
import { broadcastNewBlogToSubscribers } from '@/lib/newsletter';
import { revalidateSite } from '@/lib/revalidateSite';
import { canPublishContent } from '@/lib/security/roles';

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const user = await authenticateRequest(request);
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const post = await prisma.post.findFirst({
      where: {
        OR: [{ id: params.id }, { slug: params.id }],
      },
      include: {
        categories: {
          include: { category: true },
        },
        tags: {
          include: { tag: true },
        },
        author: {
          select: { id: true, name: true, email: true },
        },
        authorProfile: true,
        revisions: {
          orderBy: { revisionNumber: 'desc' },
          take: 20,
        },
      },
    });

    if (!post) {
      return NextResponse.json({ error: 'Post not found' }, { status: 404 });
    }

    const seo = await prisma.seoMetadata.findUnique({
      where: {
        entityType_entitySlug: {
          entityType: 'post',
          entitySlug: post.slug,
        },
      },
    });

    return NextResponse.json({ post, seo });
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
      title,
      slug,
      excerpt,
      contentHtml,
      content,
      contentJson,
      keyTakeaways,
      featuredImage,
      readTime,
      readingTime,
      status,
      categoryIds,
      tags,
      authorName,
      authorProfileId,
      scheduledAt,
      faqs,
      relatedPostSlugs,
      relatedProductSlugs,
      downloads,
      customFields,
      seo,
    } = body;

    const targetContentHtml = contentHtml !== undefined ? contentHtml : (content !== undefined ? content : undefined);
    const targetReadTime = readTime !== undefined ? readTime : (readingTime !== undefined ? `${readingTime} min read` : undefined);

    const existingPost = await prisma.post.findUnique({
      where: { id: params.id },
      include: {
        _count: { select: { revisions: true } },
      },
    });

    if (!existingPost) {
      return NextResponse.json({ error: 'Post not found' }, { status: 404 });
    }

    // Save previous version to revisions
    const nextRevisionNum = existingPost._count.revisions + 1;
    await prisma.postRevision.create({
      data: {
        postId: existingPost.id,
        title: existingPost.title,
        contentHtml: existingPost.contentHtml,
        contentJson: existingPost.contentJson,
        authorId: user.id,
        revisionNumber: nextRevisionNum,
      },
    });

    // Handle slug uniqueness
    let finalSlug = existingPost.slug;
    if (slug && slug !== existingPost.slug) {
      const slugCheck = await prisma.post.findUnique({ where: { slug } });
      if (slugCheck && slugCheck.id !== existingPost.id) {
        return NextResponse.json({ error: 'Slug is already in use by another article' }, { status: 400 });
      }
      finalSlug = slug;
    }

    let targetStatus = status !== undefined ? status : existingPost.status;
    if ((targetStatus === 'published' || targetStatus === 'scheduled') && !canPublishContent(user)) {
      targetStatus = 'pending_review';
    }

    let resolvedAuthorName = authorName !== undefined ? authorName : existingPost.authorName;
    if (authorProfileId) {
      const ap = await prisma.authorProfile.findUnique({ where: { id: authorProfileId } });
      if (ap) resolvedAuthorName = ap.displayName;
    }

    const updated = await prisma.post.update({
      where: { id: existingPost.id },
      data: {
        title: title !== undefined ? title : existingPost.title,
        slug: finalSlug,
        excerpt: excerpt !== undefined ? excerpt : existingPost.excerpt,
        contentHtml: targetContentHtml !== undefined ? targetContentHtml : existingPost.contentHtml,
        contentJson: contentJson !== undefined ? (contentJson ? (typeof contentJson === 'string' ? contentJson : JSON.stringify(contentJson)) : null) : existingPost.contentJson,
        keyTakeaways: keyTakeaways !== undefined ? (typeof keyTakeaways === 'string' ? keyTakeaways : (keyTakeaways ? JSON.stringify(keyTakeaways) : null)) : existingPost.keyTakeaways,
        featuredImage: featuredImage !== undefined ? featuredImage : existingPost.featuredImage,
        readTime: targetReadTime !== undefined ? targetReadTime : existingPost.readTime,
        status: targetStatus,
        authorName: resolvedAuthorName,
        authorProfileId: authorProfileId !== undefined ? authorProfileId || null : existingPost.authorProfileId,
        faqsJson: faqs !== undefined ? JSON.stringify(faqs) : existingPost.faqsJson,
        relatedPostSlugsJson: relatedPostSlugs !== undefined ? JSON.stringify(relatedPostSlugs) : existingPost.relatedPostSlugsJson,
        relatedProductSlugsJson: relatedProductSlugs !== undefined ? JSON.stringify(relatedProductSlugs) : existingPost.relatedProductSlugsJson,
        downloadsJson: downloads !== undefined ? JSON.stringify(downloads) : existingPost.downloadsJson,
        customFieldsJson: customFields !== undefined ? JSON.stringify(customFields) : existingPost.customFieldsJson,
        scheduledAt: targetStatus === 'scheduled' && scheduledAt ? new Date(scheduledAt) : targetStatus === 'published' ? null : existingPost.scheduledAt,
        publishedAt: targetStatus === 'published' && existingPost.status !== 'published' ? new Date() : existingPost.publishedAt,
        deletedAt: targetStatus === 'trash' ? new Date() : targetStatus ? null : existingPost.deletedAt,
        lastEditorName: user.name,
      },
    });

    // Update categories if provided
    if (Array.isArray(categoryIds)) {
      await prisma.postCategory.deleteMany({ where: { postId: updated.id } });
      for (const catId of categoryIds) {
        await prisma.postCategory.create({
          data: { postId: updated.id, categoryId: catId },
        });
      }
    }

    // Update tags if provided
    if (Array.isArray(tags)) {
      await prisma.postTag.deleteMany({ where: { postId: updated.id } });
      for (const tagName of tags) {
        const tagSlug = tagName.toLowerCase().replace(/[^a-z0-9]+/g, '-');
        const tag = await prisma.tag.upsert({
          where: { slug: tagSlug },
          update: {},
          create: { name: tagName, slug: tagSlug },
        });

        await prisma.postTag.create({
          data: { postId: updated.id, tagId: tag.id },
        });
      }
    }

    // Update SEO
    if (seo) {
      await prisma.seoMetadata.upsert({
        where: {
          entityType_entitySlug: {
            entityType: 'post',
            entitySlug: updated.slug,
          },
        },
        update: {
          title: seo.title || updated.title,
          description: seo.description || updated.excerpt || '',
          focusKeyword: seo.focusKeyword || '',
          canonicalUrl: seo.canonicalUrl || `https://www.neptuneautomatic.com/blogs/${updated.slug}/`,
          robotsIndex: seo.robotsIndex !== false,
          robotsFollow: seo.robotsFollow !== false,
          ogTitle: seo.ogTitle || updated.title,
          ogDescription: seo.ogDescription || updated.excerpt || '',
          ogImage: seo.ogImage || updated.featuredImage,
          ogType: 'article',
          schemaType: seo.schemaType || 'BlogPosting',
          schemaJson: seo.schemaJson || null,
        },
        create: {
          entityType: 'post',
          entityId: updated.id,
          entitySlug: updated.slug,
          title: seo.title || updated.title,
          description: seo.description || updated.excerpt || '',
          focusKeyword: seo.focusKeyword || '',
          canonicalUrl: seo.canonicalUrl || `https://www.neptuneautomatic.com/blogs/${updated.slug}/`,
          robotsIndex: seo.robotsIndex !== false,
          robotsFollow: seo.robotsFollow !== false,
          ogTitle: seo.ogTitle || updated.title,
          ogDescription: seo.ogDescription || updated.excerpt || '',
          ogImage: seo.ogImage || updated.featuredImage,
          ogType: 'article',
          schemaType: seo.schemaType || 'BlogPosting',
          schemaJson: seo.schemaJson || null,
        },
      });
    }

    await createAuditLog({
      userId: user.id,
      userName: user.name,
      action: 'UPDATE_POST',
      entityType: 'post',
      entityId: updated.id,
      details: { title: updated.title, revision: nextRevisionNum },
    });

    if (updated.status === 'published' && existingPost.status !== 'published') {
      broadcastNewBlogToSubscribers({
        slug: updated.slug,
        title: updated.title,
        excerpt: updated.excerpt || '',
        category: 'Engineering Insights',
        readTime: updated.readTime || '5 min read',
        image: updated.featuredImage || '/assets/images/product-boom-barrier.jpg',
        date: new Date().toLocaleDateString('en-US', {
          year: 'numeric',
          month: 'short',
          day: 'numeric',
        }),
      }).catch((err) => console.error('[Newsletter] Broadcast error:', err));
    }

    revalidateSite([`/blogs/${updated.slug}`]);

    return NextResponse.json({ success: true, post: updated });
  } catch (error: any) {
    console.error('Update post error:', error);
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
    const post = await prisma.post.findUnique({ where: { id: params.id } });
    if (!post) {
      return NextResponse.json({ error: 'Post not found' }, { status: 404 });
    }

    await prisma.post.delete({ where: { id: params.id } });

    await createAuditLog({
      userId: user.id,
      userName: user.name,
      action: 'DELETE_POST',
      entityType: 'post',
      entityId: params.id,
      details: { title: post.title, slug: post.slug },
    });

    revalidateSite([`/blogs/${post.slug}`]);

    return NextResponse.json({ success: true, message: 'Post deleted successfully' });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
