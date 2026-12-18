import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { authenticateRequest } from '@/lib/auth';
import { createAuditLog } from '@/lib/audit';
import { broadcastNewBlogToSubscribers } from '@/lib/newsletter';
import { revalidateSite } from '@/lib/revalidateSite';
import { runScheduledPublishingIfDue } from '@/lib/cms/scheduler';
import { canPublishContent } from '@/lib/security/roles';
import { syncLlmsTxtIfAutoMode } from '@/lib/seo/llmsTxt';

export async function GET(request: NextRequest) {
  const user = await authenticateRequest(request);
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  await runScheduledPublishingIfDue();

  const { searchParams } = new URL(request.url);
  const search = searchParams.get('search') || '';
  const category = searchParams.get('category') || '';
  const status = searchParams.get('status') || '';
  const limit = Math.min(300, Math.max(1, parseInt(searchParams.get('limit') || '100', 10)));
  const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10));
  const skip = (page - 1) * limit;

  const where: any = {};
  if (status && status !== 'all') {
    where.status = status;
  } else {
    where.deletedAt = null;
    where.status = { not: 'trash' };
  }
  if (search) {
    where.OR = [
      { title: { contains: search } },
      { excerpt: { contains: search } },
      { slug: { contains: search } },
      { authorName: { contains: search } },
    ];
  }
  if (category && category !== 'all') {
    where.categories = { some: { category: { slug: category } } };
  }

  try {
    const [posts, total, allActivePosts, seoMetaRows] = await Promise.all([
      prisma.post.findMany({
        where,
        skip,
        take: limit,
        orderBy: [{ publishedAt: 'desc' }, { createdAt: 'desc' }],
        include: {
          categories: { include: { category: true } },
          tags: { include: { tag: true } },
          author: { select: { id: true, name: true, email: true } },
          authorProfile: { select: { id: true, slug: true, displayName: true, photoUrl: true } },
          _count: { select: { comments: true } },
        },
      }),
      prisma.post.count({ where }),
      prisma.post.findMany({
        where: { deletedAt: null, status: { not: 'trash' } },
        select: { slug: true, status: true, featuredImage: true, seoScore: true, seoStatus: true },
      }),
      prisma.seoMetadata.findMany({
        where: { entityType: 'post' },
        select: { entitySlug: true, focusKeyword: true },
      }),
    ]);

    const kwMap = new Map(seoMetaRows.map((s) => [s.entitySlug || '', s.focusKeyword || '']));

    const enrichedPosts = posts.map((p) => ({
      ...p,
      focusKeyword: kwMap.get(p.slug) || '',
    }));

    return NextResponse.json({
      posts: enrichedPosts,
      stats: {
        total: allActivePosts.length,
        published: allActivePosts.filter((p) => p.status === 'published').length,
        draft: allActivePosts.filter((p) => p.status === 'draft').length,
        scheduled: allActivePosts.filter((p) => p.status === 'scheduled').length,
        pendingReview: allActivePosts.filter((p) => p.status === 'pending_review').length,
        missingFeaturedImage: allActivePosts.filter((p) => !p.featuredImage).length,
        missingFocusKeyword: allActivePosts.filter((p) => !kwMap.get(p.slug)).length,
        seoErrorsCount: allActivePosts.filter((p) => p.seoScore !== null && p.seoScore < 60).length,
      },
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    });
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
      excerpt = '',
      contentHtml = '',
      content,
      contentJson,
      keyTakeaways,
      featuredImage,
      readTime,
      readingTime,
      status = 'published',
      scheduledAt,
      categoryIds = [],
      tags = [],
      authorName,
      authorProfileId,
      faqs = [],
      relatedProductSlugs = [],
      relatedPostSlugs = [],
      downloads = [],
      customFields = {},
      seo,
    } = body;

    const finalHtml = contentHtml || content || '';
    const plainText = finalHtml.replace(/<[^>]*>?/gm, '').trim();
    const wordCount = plainText ? plainText.split(/\s+/).length : 0;
    const finalReadTime =
      readTime ||
      (readingTime ? `${readingTime} min read` : undefined) ||
      `${Math.max(1, Math.ceil(wordCount / 200))} min read`;

    if (!title) {
      return NextResponse.json({ error: 'Post title is required' }, { status: 400 });
    }

    const finalSlug = (slug || title)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');

    const existing = await prisma.post.findUnique({ where: { slug: finalSlug } });
    if (existing) {
      return NextResponse.json(
        { error: `An article with URL slug "${finalSlug}" already exists.` },
        { status: 400 }
      );
    }

    let resolvedStatus = status;
    if ((resolvedStatus === 'published' || resolvedStatus === 'scheduled') && !canPublishContent(user)) {
      resolvedStatus = 'pending_review';
    }

    const parsedSchedule = scheduledAt ? new Date(scheduledAt) : null;
    if (resolvedStatus === 'scheduled' && (!parsedSchedule || isNaN(parsedSchedule.getTime()))) {
      return NextResponse.json({ error: 'Valid scheduled date/time required.' }, { status: 400 });
    }

    let resolvedAuthorName = authorName || user.name || 'Neptune Editorial';
    if (authorProfileId) {
      const ap = await prisma.authorProfile.findUnique({ where: { id: authorProfileId } });
      if (ap) resolvedAuthorName = ap.displayName;
    }

    const post = await prisma.post.create({
      data: {
        title,
        slug: finalSlug,
        excerpt,
        contentHtml: finalHtml,
        contentJson: contentJson ? (typeof contentJson === 'string' ? contentJson : JSON.stringify(contentJson)) : null,
        keyTakeaways: typeof keyTakeaways === 'string' ? keyTakeaways : keyTakeaways ? JSON.stringify(keyTakeaways) : null,
        featuredImage,
        readTime: finalReadTime,
        status: resolvedStatus,
        scheduledAt: resolvedStatus === 'scheduled' ? parsedSchedule : null,
        publishedAt: resolvedStatus === 'published' ? new Date() : null,
        authorName: resolvedAuthorName,
        authorProfileId: authorProfileId || null,
        authorId: user.id,
        faqsJson: Array.isArray(faqs) && faqs.length > 0 ? JSON.stringify(faqs) : null,
        relatedPostSlugsJson: Array.isArray(relatedPostSlugs) ? JSON.stringify(relatedPostSlugs) : null,
        relatedProductSlugsJson: Array.isArray(relatedProductSlugs) ? JSON.stringify(relatedProductSlugs) : null,
        downloadsJson: Array.isArray(downloads) ? JSON.stringify(downloads) : null,
        customFieldsJson: JSON.stringify(customFields || {}),
        seoScore: null,
        seoStatus: wordCount < 30 ? 'insufficient_content' : 'not_analyzed',
        lastEditorName: user.name,
      },
    });

    if (Array.isArray(categoryIds) && categoryIds.length > 0) {
      for (const catId of categoryIds) {
        await prisma.postCategory.create({ data: { postId: post.id, categoryId: catId } });
      }
    }

    if (Array.isArray(tags) && tags.length > 0) {
      for (const tagName of tags) {
        const cleanTag = String(tagName || '').trim();
        if (!cleanTag) continue;
        const tagSlug = cleanTag.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
        if (!tagSlug) continue;
        const tag = await prisma.tag.upsert({
          where: { slug: tagSlug },
          update: {},
          create: { name: cleanTag, slug: tagSlug },
        });
        await prisma.postTag.create({ data: { postId: post.id, tagId: tag.id } });
      }
    }

    await prisma.postRevision.create({
      data: {
        postId: post.id,
        title: post.title,
        contentHtml: post.contentHtml,
        contentJson: post.contentJson,
        authorId: user.id,
        revisionNumber: 1,
      },
    });

    if (seo) {
      await prisma.seoMetadata.upsert({
        where: { entityType_entitySlug: { entityType: 'post', entitySlug: post.slug } },
        update: {
          title: seo.title || post.title,
          description: seo.description || post.excerpt || '',
          focusKeyword: seo.focusKeyword || '',
          canonicalUrl: seo.canonicalUrl || `/blogs/${post.slug}/`,
          robotsIndex: seo.robotsIndex !== false,
          robotsFollow: seo.robotsFollow !== false,
          ogTitle: seo.ogTitle || post.title,
          ogDescription: seo.ogDescription || seo.description || '',
          ogImage: seo.ogImage || post.featuredImage,
          ogType: 'article',
          schemaType: seo.schemaType || 'BlogPosting',
          schemaJson: seo.schemaJson || null,
        },
        create: {
          entityType: 'post',
          entityId: post.id,
          entitySlug: post.slug,
          title: seo.title || post.title,
          description: seo.description || post.excerpt || '',
          focusKeyword: seo.focusKeyword || '',
          canonicalUrl: seo.canonicalUrl || `/blogs/${post.slug}/`,
          robotsIndex: seo.robotsIndex !== false,
          robotsFollow: seo.robotsFollow !== false,
          ogTitle: seo.ogTitle || post.title,
          ogDescription: seo.ogDescription || seo.description || '',
          ogImage: seo.ogImage || post.featuredImage,
          ogType: 'article',
          schemaType: seo.schemaType || 'BlogPosting',
          schemaJson: seo.schemaJson || null,
        },
      });
    }

    await createAuditLog({
      userId: user.id,
      userName: user.name,
      action: 'CREATE_POST',
      entityType: 'post',
      entityId: post.id,
      details: { title: post.title, slug: post.slug, status: post.status },
    });

    if (post.status === 'published') {
      broadcastNewBlogToSubscribers({
        slug: post.slug,
        title: post.title,
        excerpt: post.excerpt || '',
        category: 'Engineering Insights',
        readTime: post.readTime || '5 min read',
        image: post.featuredImage || '/assets/images/product-boom-barrier.jpg',
        date: new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' }),
      }).catch((err) => console.error('[Newsletter] Broadcast error:', err));
    }

    revalidateSite(['/blogs', `/blogs/${post.slug}`]);
    if (post.status === 'published') {
      await syncLlmsTxtIfAutoMode(request.nextUrl.origin);
    }
    return NextResponse.json({ success: true, post });
  } catch (error: any) {
    console.error('Create post error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
