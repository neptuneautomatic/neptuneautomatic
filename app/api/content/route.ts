import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { authenticateRequest } from '@/lib/auth';
import { createAuditLog } from '@/lib/audit';
import { revalidateSite } from '@/lib/revalidateSite';
import { runScheduledPublishingIfDue } from '@/lib/cms/scheduler';

export interface UnifiedContentRow {
  id: string;
  title: string;
  contentType: string;
  typeLabel: string;
  slug: string;
  url: string;
  featuredImage: string | null;
  category: string;
  author: string;
  status: string;
  publishedAt: string | null;
  updatedAt: string;
  seoScore: number | null;
  seoStatus: string;
  lastEditor: string;
  editHref: string;
  builderHref: string | null;
  isVirtual?: boolean;
}

const CORE_SITE_ROUTES = [
  { slug: 'home', title: 'Homepage (Landing Showcase)', url: '/', typeLabel: 'Static Page Override' },
  { slug: 'why-neptune', title: 'Why Neptune Automatic', url: '/why-neptune/', typeLabel: 'Static Page Override' },
  { slug: 'leadership', title: 'Executive Leadership', url: '/leadership/', typeLabel: 'Static Page Override' },
  { slug: 'contact', title: 'Contact Us & Regional Offices', url: '/contact/', typeLabel: 'Static Page Override' },
  { slug: 'careers', title: 'Careers & Talent Network', url: '/careers/', typeLabel: 'Static Page Override' },
  { slug: 'privacy-policy', title: 'Privacy Policy', url: '/privacy-policy/', typeLabel: 'Static Page Override' },
  { slug: 'terms-and-conditions', title: 'Terms & Conditions', url: '/terms-and-conditions/', typeLabel: 'Static Page Override' },
];

export async function GET(request: NextRequest) {
  const user = await authenticateRequest(request);
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    await runScheduledPublishingIfDue();

    const { searchParams } = new URL(request.url);
    const search = (searchParams.get('search') || '').trim().toLowerCase();
    const contentTypeFilter = searchParams.get('type') || 'all';
    const statusFilter = searchParams.get('status') || 'all';
    const categoryFilter = (searchParams.get('category') || '').trim().toLowerCase();
    const seoRange = searchParams.get('seoRange') || 'all';
    const sortBy = searchParams.get('sortBy') || 'updatedAt';
    const sortDir = searchParams.get('sortDir') === 'asc' ? 1 : -1;
    const pageNum = Math.max(1, parseInt(searchParams.get('page') || '1', 10));
    const limit = Math.min(200, Math.max(5, parseInt(searchParams.get('limit') || '50', 10)));

    const [
      pages,
      posts,
      products,
      productCategories,
      blogCategories,
      tags,
      events,
      authors,
      templates,
      seoRuns,
    ] = await Promise.all([
      prisma.page.findMany({
        include: {
          author: { select: { name: true } },
        },
      }),
      prisma.post.findMany({
        include: {
          categories: { include: { category: true } },
          author: { select: { name: true } },
        },
      }),
      prisma.product.findMany({
        include: { category: { select: { name: true, slug: true } } },
      }),
      prisma.productCategory.findMany(),
      prisma.category.findMany(),
      prisma.tag.findMany(),
      prisma.event.findMany(),
      prisma.authorProfile.findMany(),
      prisma.builderTemplate.findMany(),
      prisma.seoAuditRun.findMany({
        orderBy: { createdAt: 'desc' },
        take: 400,
      }),
    ]);

    const latestSeoMap = new Map<string, { score: number | null; status: string }>();
    for (const r of seoRuns) {
      const k = `${r.entityType}:${r.entitySlug}`;
      if (!latestSeoMap.has(k)) {
        latestSeoMap.set(k, { score: r.overallScore ?? null, status: r.status });
      }
    }

    const rows: UnifiedContentRow[] = [];
    const existingPageSlugs = new Set<string>();

    // Pages (Dynamic, Landing, Static Override)
    for (const p of pages) {
      existingPageSlugs.add(p.slug);
      const isCore = CORE_SITE_ROUTES.some((r) => r.slug === p.slug);
      const cType =
        p.template === 'landing'
          ? 'landing_page'
          : isCore
            ? 'static_page'
            : 'dynamic_page';
      const seoInfo = latestSeoMap.get(`page:${p.slug}`);
      rows.push({
        id: p.id,
        title: p.title,
        contentType: cType,
        typeLabel:
          p.template === 'landing'
            ? 'Landing Page'
            : isCore
              ? 'Static Page Override'
              : 'Dynamic Page',
        slug: p.slug,
        url: isCore ? (p.slug === 'home' ? '/' : `/${p.slug}/`) : `/p/${p.slug}/`,
        featuredImage: p.featuredImage || null,
        category: p.template || 'default',
        author: (p as any).author?.name || 'Admin',
        status: p.status,
        publishedAt: p.publishedAt ? p.publishedAt.toISOString() : null,
        updatedAt: p.updatedAt.toISOString(),
        seoScore: seoInfo?.score ?? p.seoScore ?? null,
        seoStatus: seoInfo?.status || p.seoStatus || 'not_analyzed',
        lastEditor: p.lastEditorName || (p as any).author?.name || 'Admin',
        editHref: `/admin/pages?edit=${p.id}`,
        builderHref: `/admin/builder/page/${p.id}`,
      });
    }

    // Core static routes not yet overridden in DB
    for (const cr of CORE_SITE_ROUTES) {
      if (!existingPageSlugs.has(cr.slug)) {
        rows.push({
          id: `core:${cr.slug}`,
          title: cr.title,
          contentType: 'static_page',
          typeLabel: 'Core Website Page',
          slug: cr.slug,
          url: cr.url,
          featuredImage: null,
          category: 'core-route',
          author: 'Neptune System',
          status: 'published',
          publishedAt: null,
          updatedAt: new Date().toISOString(),
          seoScore: latestSeoMap.get(`page:${cr.slug}`)?.score ?? null,
          seoStatus: latestSeoMap.get(`page:${cr.slug}`)?.status || 'not_analyzed',
          lastEditor: 'System',
          editHref: `/admin/pages?createCore=${cr.slug}`,
          builderHref: null,
          isVirtual: true,
        });
      }
    }

    // Blog Posts
    for (const post of posts) {
      const seoInfo = latestSeoMap.get(`post:${post.slug}`);
      rows.push({
        id: post.id,
        title: post.title,
        contentType: 'post',
        typeLabel: 'Blog Post',
        slug: post.slug,
        url: `/blogs/${post.slug}/`,
        featuredImage: post.featuredImage || null,
        category: post.categories?.[0]?.category?.name || 'Uncategorized',
        author: post.authorName || post.author?.name || 'Neptune Editorial',
        status: post.status,
        publishedAt: post.publishedAt ? post.publishedAt.toISOString() : null,
        updatedAt: post.updatedAt.toISOString(),
        seoScore: seoInfo?.score ?? post.seoScore ?? null,
        seoStatus: seoInfo?.status || post.seoStatus || 'not_analyzed',
        lastEditor: post.lastEditorName || 'Admin',
        editHref: `/admin/posts?edit=${post.id}`,
        builderHref: null,
      });
    }

    // Products
    for (const prod of products) {
      const seoInfo = latestSeoMap.get(`product:${prod.slug}`);
      let thumb: string | null = null;
      try {
        const imgs = prod.imagesJson ? JSON.parse(prod.imagesJson) : [];
        if (Array.isArray(imgs) && imgs[0]) thumb = imgs[0];
      } catch {}
      rows.push({
        id: prod.id,
        title: prod.name,
        contentType: 'product',
        typeLabel: 'Product Page',
        slug: prod.slug,
        url: `/products/${prod.categorySlug}/${prod.slug}/`,
        featuredImage: thumb,
        category: prod.category?.name || prod.categorySlug,
        author: 'Catalog Team',
        status: prod.status,
        publishedAt: prod.publishedAt ? prod.publishedAt.toISOString() : null,
        updatedAt: prod.updatedAt.toISOString(),
        seoScore: seoInfo?.score ?? prod.seoScore ?? null,
        seoStatus: seoInfo?.status || prod.seoStatus || 'not_analyzed',
        lastEditor: prod.lastEditorName || 'Admin',
        editHref: `/admin/products?edit=${prod.id}`,
        builderHref: `/admin/builder/product/${prod.id}`,
      });
    }

    // Product Categories
    for (const pc of productCategories) {
      const seoInfo = latestSeoMap.get(`product_category:${pc.slug}`);
      rows.push({
        id: pc.id,
        title: pc.name,
        contentType: 'product_category',
        typeLabel: 'Product Category',
        slug: pc.slug,
        url: `/products/${pc.slug}/`,
        featuredImage: pc.heroImage || null,
        category: pc.division,
        author: 'Catalog Team',
        status: 'published',
        publishedAt: pc.createdAt.toISOString(),
        updatedAt: pc.updatedAt.toISOString(),
        seoScore: seoInfo?.score ?? pc.seoScore ?? null,
        seoStatus: seoInfo?.status || pc.seoStatus || 'not_analyzed',
        lastEditor: 'Admin',
        editHref: `/admin/categories?editProduct=${pc.id}`,
        builderHref: null,
      });
    }

    // Blog Categories
    for (const bc of blogCategories) {
      rows.push({
        id: bc.id,
        title: bc.name,
        contentType: 'blog_category',
        typeLabel: 'Blog Category',
        slug: bc.slug,
        url: `/blogs/category/${bc.slug}/`,
        featuredImage: bc.image || null,
        category: 'Blog Taxonomy',
        author: 'Editorial',
        status: 'published',
        publishedAt: bc.createdAt.toISOString(),
        updatedAt: bc.updatedAt.toISOString(),
        seoScore: latestSeoMap.get(`category:${bc.slug}`)?.score ?? null,
        seoStatus: latestSeoMap.get(`category:${bc.slug}`)?.status || 'not_analyzed',
        lastEditor: 'Admin',
        editHref: `/admin/categories?editBlog=${bc.id}`,
        builderHref: null,
      });
    }

    // Tags
    for (const t of tags) {
      rows.push({
        id: t.id,
        title: t.name,
        contentType: 'tag',
        typeLabel: 'Blog Tag',
        slug: t.slug,
        url: `/blogs/tag/${t.slug}/`,
        featuredImage: null,
        category: 'Tag Archive',
        author: 'Editorial',
        status: 'published',
        publishedAt: t.createdAt.toISOString(),
        updatedAt: t.updatedAt.toISOString(),
        seoScore: latestSeoMap.get(`tag:${t.slug}`)?.score ?? null,
        seoStatus: latestSeoMap.get(`tag:${t.slug}`)?.status || 'not_analyzed',
        lastEditor: 'Admin',
        editHref: `/admin/categories?tab=tags`,
        builderHref: null,
      });
    }

    // Events
    for (const ev of events) {
      const seoInfo = latestSeoMap.get(`event:${ev.slug}`);
      rows.push({
        id: ev.id,
        title: ev.shortName || ev.title,
        contentType: 'event',
        typeLabel: 'Event Page',
        slug: ev.slug,
        url: `/events/${ev.slug}/`,
        featuredImage: ev.featuredImage || null,
        category: ev.category,
        author: 'Events Team',
        status: ev.status,
        publishedAt: ev.publishedAt ? ev.publishedAt.toISOString() : null,
        updatedAt: ev.updatedAt.toISOString(),
        seoScore: seoInfo?.score ?? ev.seoScore ?? null,
        seoStatus: seoInfo?.status || ev.seoStatus || 'not_analyzed',
        lastEditor: ev.lastEditorName || 'Admin',
        editHref: `/admin/events?edit=${ev.id}`,
        builderHref: `/admin/builder/event/${ev.id}`,
      });
    }

    // Authors
    for (const au of authors) {
      rows.push({
        id: au.id,
        title: au.displayName,
        contentType: 'author',
        typeLabel: 'Author Page',
        slug: au.slug,
        url: `/author/${au.slug}/`,
        featuredImage: au.photoUrl || null,
        category: au.designation || 'Author',
        author: au.fullName,
        status: au.isActive ? 'published' : 'archived',
        publishedAt: au.createdAt.toISOString(),
        updatedAt: au.updatedAt.toISOString(),
        seoScore: latestSeoMap.get(`author:${au.slug}`)?.score ?? null,
        seoStatus: latestSeoMap.get(`author:${au.slug}`)?.status || 'not_analyzed',
        lastEditor: 'Admin',
        editHref: `/admin/authors?edit=${au.id}`,
        builderHref: null,
      });
    }

    // Visual Builder Templates / Header & Footer / Reusable Sections
    for (const tpl of templates) {
      const isHeaderFooter = tpl.templateType === 'header' || tpl.templateType === 'footer';
      rows.push({
        id: tpl.id,
        title: tpl.name,
        contentType: isHeaderFooter ? 'header_footer' : tpl.isGlobal ? 'reusable_section' : 'template',
        typeLabel: isHeaderFooter
          ? `${tpl.templateType.toUpperCase()} Template`
          : tpl.isGlobal
            ? 'Reusable Section'
            : `Template (${tpl.templateType})`,
        slug: tpl.slug,
        url: '#',
        featuredImage: tpl.thumbnailUrl || null,
        category: tpl.category,
        author: tpl.createdByName || 'Admin',
        status: tpl.status,
        publishedAt: tpl.createdAt.toISOString(),
        updatedAt: tpl.updatedAt.toISOString(),
        seoScore: null,
        seoStatus: 'not_applicable',
        lastEditor: tpl.createdByName || 'Admin',
        editHref: `/admin/builder/template/${tpl.id}`,
        builderHref: `/admin/builder/template/${tpl.id}`,
      });
    }

    // System Archive & Search Pages
    const archiveItems: UnifiedContentRow[] = [
      {
        id: 'archive:blogs',
        title: 'Blogs & Insights Archive',
        contentType: 'archive',
        typeLabel: 'Archive Page',
        slug: 'blogs',
        url: '/blogs/',
        featuredImage: null,
        category: 'Archive',
        author: 'Neptune System',
        status: 'published',
        publishedAt: null,
        updatedAt: new Date().toISOString(),
        seoScore: null,
        seoStatus: 'not_analyzed',
        lastEditor: 'System',
        editHref: '/admin/templates',
        builderHref: null,
        isVirtual: true,
      },
      {
        id: 'archive:products',
        title: 'Products Portfolio Archive',
        contentType: 'archive',
        typeLabel: 'Archive Page',
        slug: 'products',
        url: '/products/',
        featuredImage: null,
        category: 'Archive',
        author: 'Neptune System',
        status: 'published',
        publishedAt: null,
        updatedAt: new Date().toISOString(),
        seoScore: null,
        seoStatus: 'not_analyzed',
        lastEditor: 'System',
        editHref: '/admin/templates',
        builderHref: null,
        isVirtual: true,
      },
      {
        id: 'archive:events',
        title: 'Events Timeline Archive',
        contentType: 'archive',
        typeLabel: 'Archive Page',
        slug: 'events',
        url: '/events/',
        featuredImage: null,
        category: 'Archive',
        author: 'Neptune System',
        status: 'published',
        publishedAt: null,
        updatedAt: new Date().toISOString(),
        seoScore: null,
        seoStatus: 'not_analyzed',
        lastEditor: 'System',
        editHref: '/admin/templates',
        builderHref: null,
        isVirtual: true,
      },
      {
        id: 'archive:clientele',
        title: 'Clientele Deployments Showcase',
        contentType: 'archive',
        typeLabel: 'Archive Page',
        slug: 'clientele',
        url: '/clientele/',
        featuredImage: null,
        category: 'Showcase',
        author: 'Neptune System',
        status: 'published',
        publishedAt: null,
        updatedAt: new Date().toISOString(),
        seoScore: null,
        seoStatus: 'not_analyzed',
        lastEditor: 'System',
        editHref: '/admin/clients',
        builderHref: null,
        isVirtual: true,
      },
    ];
    rows.push(...archiveItems);

    // Filtering
    const filtered = rows.filter((r) => {
      if (statusFilter === 'all' && r.status === 'trash') return false;
      if (statusFilter !== 'all' && r.status !== statusFilter) return false;
      if (contentTypeFilter !== 'all' && r.contentType !== contentTypeFilter) return false;
      if (categoryFilter && !r.category.toLowerCase().includes(categoryFilter)) return false;

      if (seoRange === 'not_analyzed' && r.seoScore !== null) return false;
      if (seoRange === 'critical' && (r.seoScore === null || r.seoScore >= 50)) return false;
      if (seoRange === 'needs_work' && (r.seoScore === null || r.seoScore < 50 || r.seoScore >= 80)) return false;
      if (seoRange === 'excellent' && (r.seoScore === null || r.seoScore < 80)) return false;

      if (search) {
        const hay = `${r.title} ${r.slug} ${r.url} ${r.category} ${r.author} ${r.typeLabel}`.toLowerCase();
        if (!hay.includes(search)) return false;
      }
      return true;
    });

    // Sorting
    filtered.sort((a, b) => {
      if (sortBy === 'title') return a.title.localeCompare(b.title) * sortDir;
      if (sortBy === 'contentType') return a.typeLabel.localeCompare(b.typeLabel) * sortDir;
      if (sortBy === 'status') return a.status.localeCompare(b.status) * sortDir;
      if (sortBy === 'author') return a.author.localeCompare(b.author) * sortDir;
      if (sortBy === 'seoScore') return ((a.seoScore ?? -1) - (b.seoScore ?? -1)) * sortDir;
      if (sortBy === 'publishedAt') {
        const tA = a.publishedAt ? new Date(a.publishedAt).getTime() : 0;
        const tB = b.publishedAt ? new Date(b.publishedAt).getTime() : 0;
        return (tA - tB) * sortDir;
      }
      return (new Date(a.updatedAt).getTime() - new Date(b.updatedAt).getTime()) * sortDir;
    });

    const total = filtered.length;
    const start = (pageNum - 1) * limit;
    const paged = filtered.slice(start, start + limit);

    return NextResponse.json({
      items: paged,
      total,
      page: pageNum,
      totalPages: Math.max(1, Math.ceil(total / limit)),
      countsByStatus: {
        all: rows.filter((r) => r.status !== 'trash').length,
        published: rows.filter((r) => r.status === 'published').length,
        draft: rows.filter((r) => r.status === 'draft').length,
        scheduled: rows.filter((r) => r.status === 'scheduled').length,
        pending_review: rows.filter((r) => r.status === 'pending_review').length,
        trash: rows.filter((r) => r.status === 'trash').length,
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
    const { action, items, quickEditData } = body;

    if (action === 'duplicate' && body.id && body.contentType) {
      const { id, contentType } = body;
      const suffix = `-copy-${Date.now().toString(36).slice(-4)}`;

      if (contentType === 'dynamic_page' || contentType === 'landing_page' || contentType === 'static_page') {
        const src = await prisma.page.findUnique({ where: { id } });
        if (!src) return NextResponse.json({ error: 'Source page not found' }, { status: 404 });
        const copy = await prisma.page.create({
          data: {
            title: `${src.title} (Copy)`,
            slug: `${src.slug}${suffix}`,
            template: src.template,
            description: src.description,
            contentHtml: src.contentHtml,
            contentJson: src.contentJson,
            customCss: src.customCss,
            featuredImage: src.featuredImage,
            headerVisible: src.headerVisible,
            footerVisible: src.footerVisible,
            contentWidth: src.contentWidth,
            fullWidth: src.fullWidth,
            status: 'draft',
            authorId: user.id,
            lastEditorName: user.name,
          },
        });
        return NextResponse.json({ success: true, duplicatedId: copy.id, title: copy.title });
      }

      if (contentType === 'post') {
        const src = await prisma.post.findUnique({ where: { id } });
        if (!src) return NextResponse.json({ error: 'Source post not found' }, { status: 404 });
        const copy = await prisma.post.create({
          data: {
            title: `${src.title} (Copy)`,
            slug: `${src.slug}${suffix}`,
            excerpt: src.excerpt,
            contentHtml: src.contentHtml,
            contentJson: src.contentJson,
            keyTakeaways: src.keyTakeaways,
            featuredImage: src.featuredImage,
            readTime: src.readTime,
            authorName: src.authorName,
            status: 'draft',
            authorId: user.id,
            lastEditorName: user.name,
          },
        });
        return NextResponse.json({ success: true, duplicatedId: copy.id, title: copy.title });
      }

      if (contentType === 'product') {
        const src = await prisma.product.findUnique({ where: { id } });
        if (!src) return NextResponse.json({ error: 'Source product not found' }, { status: 404 });
        const copy = await prisma.product.create({
          data: {
            name: `${src.name} (Copy)`,
            slug: `${src.slug}${suffix}`,
            modelCode: src.modelCode,
            division: src.division,
            divisionSlug: src.divisionSlug,
            categorySlug: src.categorySlug,
            categoryId: src.categoryId,
            tagline: src.tagline,
            shortDesc: src.shortDesc,
            description: src.description,
            featuresJson: src.featuresJson,
            specsJson: src.specsJson,
            fastFactsJson: src.fastFactsJson,
            imagesJson: src.imagesJson,
            status: 'draft',
            lastEditorName: user.name,
          },
        });
        return NextResponse.json({ success: true, duplicatedId: copy.id, title: copy.name });
      }

      if (contentType === 'event') {
        const src = await prisma.event.findUnique({ where: { id } });
        if (!src) return NextResponse.json({ error: 'Source event not found' }, { status: 404 });
        const copy = await prisma.event.create({
          data: {
            slug: `${src.slug}${suffix}`,
            title: `${src.title} (Copy)`,
            shortName: `${src.shortName} (Copy)`,
            eventType: src.eventType,
            timelineType: src.timelineType,
            category: src.category,
            year: src.year,
            dateLabel: src.dateLabel,
            isoDate: src.isoDate,
            venueName: src.venueName,
            location: src.location,
            featuredImage: src.featuredImage,
            description: src.description,
            overviewHtml: src.overviewHtml,
            achievementsJson: src.achievementsJson,
            productsShowcaseJson: src.productsShowcaseJson,
            status: 'draft',
            lastEditorName: user.name,
          },
        });
        return NextResponse.json({ success: true, duplicatedId: copy.id, title: copy.shortName });
      }

      return NextResponse.json({ error: 'Duplicate not supported for this item type.' }, { status: 400 });
    }

    if (action === 'quick_edit' && quickEditData) {
      const { id, contentType, title, slug, status, scheduledAt } = quickEditData;
      const now = new Date();
      const scheduleDate = status === 'scheduled' && scheduledAt ? new Date(scheduledAt) : null;

      if (['dynamic_page', 'landing_page', 'static_page'].includes(contentType)) {
        await prisma.page.update({
          where: { id },
          data: {
            title,
            slug,
            status,
            scheduledAt: scheduleDate,
            publishedAt: status === 'published' ? now : undefined,
            deletedAt: status === 'trash' ? now : null,
            lastEditorName: user.name,
          },
        });
      } else if (contentType === 'post') {
        await prisma.post.update({
          where: { id },
          data: {
            title,
            slug,
            status,
            scheduledAt: scheduleDate,
            publishedAt: status === 'published' ? now : undefined,
            deletedAt: status === 'trash' ? now : null,
            lastEditorName: user.name,
          },
        });
      } else if (contentType === 'product') {
        await prisma.product.update({
          where: { id },
          data: {
            name: title,
            slug,
            status,
            scheduledAt: scheduleDate,
            publishedAt: status === 'published' ? now : undefined,
            deletedAt: status === 'trash' ? now : null,
            lastEditorName: user.name,
          },
        });
      } else if (contentType === 'event') {
        await prisma.event.update({
          where: { id },
          data: {
            shortName: title,
            slug,
            status,
            scheduledAt: scheduleDate,
            publishedAt: status === 'published' ? now : undefined,
            deletedAt: status === 'trash' ? now : null,
            lastEditorName: user.name,
          },
        });
      }

      revalidateSite();
      await createAuditLog({
        userId: user.id,
        userName: user.name,
        action: 'QUICK_EDIT_CONTENT',
        entityType: contentType,
        entityId: id,
        details: { title, status },
      });
      return NextResponse.json({ success: true });
    }

    // Bulk status changes (publish, draft, pending_review, trash, restore, permanent_delete)
    if (Array.isArray(items) && items.length > 0 && action) {
      let affected = 0;
      const now = new Date();

      for (const item of items) {
        const { id, contentType } = item as { id: string; contentType: string };
        if (!id || id.startsWith('core:') || id.startsWith('archive:')) continue;

        const targetStatus =
          action === 'publish'
            ? 'published'
            : action === 'restore'
              ? 'draft'
              : action;

        if (['dynamic_page', 'landing_page', 'static_page'].includes(contentType)) {
          if (action === 'permanent_delete') await prisma.page.delete({ where: { id } });
          else {
            await prisma.page.update({
              where: { id },
              data: { status: targetStatus, deletedAt: action === 'trash' ? now : null, lastEditorName: user.name },
            });
          }
          affected++;
        } else if (contentType === 'post') {
          if (action === 'permanent_delete') await prisma.post.delete({ where: { id } });
          else {
            await prisma.post.update({
              where: { id },
              data: { status: targetStatus, deletedAt: action === 'trash' ? now : null, lastEditorName: user.name },
            });
          }
          affected++;
        } else if (contentType === 'product') {
          if (action === 'permanent_delete') await prisma.product.delete({ where: { id } });
          else {
            await prisma.product.update({
              where: { id },
              data: { status: targetStatus, deletedAt: action === 'trash' ? now : null, lastEditorName: user.name },
            });
          }
          affected++;
        } else if (contentType === 'event') {
          if (action === 'permanent_delete') await prisma.event.delete({ where: { id } });
          else {
            await prisma.event.update({
              where: { id },
              data: { status: targetStatus, deletedAt: action === 'trash' ? now : null, lastEditorName: user.name },
            });
          }
          affected++;
        }
      }

      revalidateSite();
      await createAuditLog({
        userId: user.id,
        userName: user.name,
        action: `BULK_${String(action).toUpperCase()}`,
        entityType: 'content',
        details: { affected, itemsCount: items.length },
      });

      return NextResponse.json({ success: true, affected });
    }

    return NextResponse.json({ error: 'Invalid content action' }, { status: 400 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
