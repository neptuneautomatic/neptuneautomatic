import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { authenticateRequest } from '@/lib/auth';
import { createAuditLog } from '@/lib/audit';
import { analyzeOnPageSeo } from '@/lib/seo/engine';
import { revalidateSite } from '@/lib/revalidateSite';

export async function GET(request: NextRequest) {
  const user = await authenticateRequest(request);
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const type = searchParams.get('type');
  const slug = searchParams.get('slug');
  const section = searchParams.get('section'); // redirects, metadata, audit

  try {
    // ------------------------------------------------------------------------
    // 1. BULK ON-PAGE SEO AUDIT ACROSS ALL ENTITIES
    // ------------------------------------------------------------------------
    if (section === 'audit') {
      const [pages, products, posts, events, prodCats, blogCats, allSeo] = await Promise.all([
        prisma.page.findMany({
          where: { deletedAt: null },
          select: { id: true, title: true, slug: true, contentHtml: true, featuredImage: true, description: true, updatedAt: true },
        }),
        prisma.product.findMany({
          where: { deletedAt: null },
          select: { id: true, name: true, slug: true, description: true, shortDesc: true, imagesJson: true, updatedAt: true, categorySlug: true },
        }),
        prisma.post.findMany({
          where: { deletedAt: null },
          select: { id: true, title: true, slug: true, contentHtml: true, excerpt: true, featuredImage: true, updatedAt: true },
        }),
        prisma.event.findMany({
          where: { deletedAt: null },
          select: { id: true, title: true, slug: true, description: true, featuredImage: true, updatedAt: true },
        }),
        prisma.productCategory.findMany({
          select: { id: true, name: true, slug: true, description: true, updatedAt: true },
        }),
        prisma.category.findMany({
          where: { type: 'blog' },
          select: { id: true, name: true, slug: true, description: true, updatedAt: true },
        }),
        prisma.seoMetadata.findMany(),
      ]);

      const seoMap = new Map<string, any>();
      for (const s of allSeo) {
        if (s.entityType && s.entitySlug) {
          seoMap.set(`${s.entityType}:${s.entitySlug}`, s);
        }
      }

      // Detect duplicate titles & meta descriptions across entities
      const titleFreq = new Map<string, number>();
      const descFreq = new Map<string, number>();
      const registerMeta = (t: string, d: string) => {
        const nt = t.trim().toLowerCase();
        const nd = d.trim().toLowerCase();
        if (nt) titleFreq.set(nt, (titleFreq.get(nt) || 0) + 1);
        if (nd) descFreq.set(nd, (descFreq.get(nd) || 0) + 1);
      };

      pages.forEach((p) => {
        const s = seoMap.get(`page:${p.slug}`) || {};
        registerMeta(s.title || p.title, s.description || p.description || '');
      });
      products.forEach((p) => {
        const s = seoMap.get(`product:${p.slug}`) || {};
        registerMeta(s.title || p.name, s.description || p.shortDesc || '');
      });
      posts.forEach((p) => {
        const s = seoMap.get(`post:${p.slug}`) || {};
        registerMeta(s.title || p.title, s.description || p.excerpt || '');
      });

      const auditRows: any[] = [];
      const pushRow = (
        type: string,
        typeLabel: string,
        id: string,
        title: string,
        slug: string,
        url: string,
        updatedAt: Date,
        seo: any,
        rep: ReturnType<typeof analyzeOnPageSeo>,
        hasDuplicateMeta: boolean,
        hasMetaDesc: boolean
      ) => {
        auditRows.push({
          id,
          type,
          typeLabel,
          title,
          slug,
          url,
          analysisStatus: rep.analysisStatus,
          overallScore: rep.overallScore,
          classification: rep.scoreClassification,
          color: rep.scoreColor,
          passedChecks: rep.counts.passed,
          warningChecks: rep.counts.warning,
          failedChecks: rep.counts.failed,
          unableChecks: rep.counts.unableToAnalyze,
          wordCount: rep.wordCount,
          readabilityScore: rep.readabilityScore,
          focusKeyword: seo.focusKeyword || '—',
          hasSchema: Boolean(seo.schemaJson && seo.schemaJson !== '{}'),
          schemaType: seo.schemaType || 'None',
          hasMetaDesc,
          hasDuplicateMeta,
          missingAltCount: rep.imagesMissingAlt.length,
          imagesMissingAlt: rep.imagesMissingAlt,
          checks: rep.checks.filter((c) => c.status !== 'passed'),
          updatedAt,
        });
      };

      for (const p of pages) {
        const seo = seoMap.get(`page:${p.slug}`) || {};
        const t = (seo.title || p.title || '').trim().toLowerCase();
        const d = (seo.description || p.description || '').trim().toLowerCase();
        const dupT = t ? (titleFreq.get(t) || 0) > 1 : false;
        const dupD = d ? (descFreq.get(d) || 0) > 1 : false;
        const rep = analyzeOnPageSeo({
          contentType: 'page',
          title: p.title,
          seoTitle: seo.title,
          slug: p.slug,
          description: seo.description || p.description || '',
          contentHtml: p.contentHtml || '',
          featuredImage: p.featuredImage || '',
          focusKeyword: seo.focusKeyword,
          canonicalUrl: seo.canonicalUrl,
          robotsIndex: seo.robotsIndex,
          robotsFollow: seo.robotsFollow,
          schemaType: seo.schemaType,
          schemaJson: seo.schemaJson,
          duplicateTitle: dupT,
          duplicateDescription: dupD,
        });
        pushRow('page', 'Page', p.id, p.title, p.slug, `/${p.slug === 'home' ? '' : p.slug}`, p.updatedAt, seo, rep, dupT || dupD, Boolean(d));
      }

      for (const p of products) {
        const seo = seoMap.get(`product:${p.slug}`) || {};
        const t = (seo.title || p.name || '').trim().toLowerCase();
        const d = (seo.description || p.shortDesc || '').trim().toLowerCase();
        const dupT = t ? (titleFreq.get(t) || 0) > 1 : false;
        const dupD = d ? (descFreq.get(d) || 0) > 1 : false;
        let firstImg = '';
        try {
          firstImg = p.imagesJson ? JSON.parse(p.imagesJson)[0] || '' : '';
        } catch {}
        const rep = analyzeOnPageSeo({
          contentType: 'product',
          title: p.name,
          seoTitle: seo.title,
          slug: p.slug,
          description: seo.description || p.shortDesc || '',
          contentHtml: p.description || p.shortDesc || '',
          featuredImage: firstImg,
          focusKeyword: seo.focusKeyword,
          canonicalUrl: seo.canonicalUrl,
          robotsIndex: seo.robotsIndex,
          robotsFollow: seo.robotsFollow,
          schemaType: seo.schemaType,
          schemaJson: seo.schemaJson,
          duplicateTitle: dupT,
          duplicateDescription: dupD,
        });
        pushRow('product', 'Product', p.id, p.name, p.slug, `/products/${p.categorySlug || 'solutions'}/${p.slug}`, p.updatedAt, seo, rep, dupT || dupD, Boolean(d));
      }

      for (const p of posts) {
        const seo = seoMap.get(`post:${p.slug}`) || {};
        const t = (seo.title || p.title || '').trim().toLowerCase();
        const d = (seo.description || p.excerpt || '').trim().toLowerCase();
        const dupT = t ? (titleFreq.get(t) || 0) > 1 : false;
        const dupD = d ? (descFreq.get(d) || 0) > 1 : false;
        const rep = analyzeOnPageSeo({
          contentType: 'post',
          title: p.title,
          seoTitle: seo.title,
          slug: p.slug,
          description: seo.description || p.excerpt || '',
          contentHtml: p.contentHtml || p.excerpt || '',
          featuredImage: p.featuredImage || '',
          focusKeyword: seo.focusKeyword,
          canonicalUrl: seo.canonicalUrl,
          robotsIndex: seo.robotsIndex,
          robotsFollow: seo.robotsFollow,
          schemaType: seo.schemaType,
          schemaJson: seo.schemaJson,
          duplicateTitle: dupT,
          duplicateDescription: dupD,
        });
        pushRow('post', 'Blog Post', p.id, p.title, p.slug, `/blogs/${p.slug}`, p.updatedAt, seo, rep, dupT || dupD, Boolean(d));
      }

      for (const ev of events) {
        const seo = seoMap.get(`event:${ev.slug}`) || {};
        const d = (seo.description || ev.description || '').trim();
        const rep = analyzeOnPageSeo({
          contentType: 'event',
          title: ev.title,
          seoTitle: seo.title,
          slug: ev.slug,
          description: d,
          contentHtml: ev.description || '',
          featuredImage: ev.featuredImage || '',
          focusKeyword: seo.focusKeyword,
          canonicalUrl: seo.canonicalUrl,
          robotsIndex: seo.robotsIndex,
          robotsFollow: seo.robotsFollow,
          schemaType: seo.schemaType,
          schemaJson: seo.schemaJson,
        });
        pushRow('event', 'Event', ev.id, ev.title, ev.slug, `/events/${ev.slug}`, ev.updatedAt, seo, rep, false, Boolean(d));
      }

      for (const c of prodCats) {
        const seo = seoMap.get(`product_category:${c.slug}`) || {};
        const d = (seo.description || c.description || '').trim();
        const rep = analyzeOnPageSeo({
          contentType: 'product_category',
          title: c.name,
          seoTitle: seo.title,
          slug: c.slug,
          description: d,
          contentHtml: c.description || '',
          focusKeyword: seo.focusKeyword,
          canonicalUrl: seo.canonicalUrl,
          robotsIndex: seo.robotsIndex,
          robotsFollow: seo.robotsFollow,
          schemaType: seo.schemaType,
          schemaJson: seo.schemaJson,
        });
        pushRow('product_category', 'Prod Category', c.id, c.name, c.slug, `/products/${c.slug}`, c.updatedAt, seo, rep, false, Boolean(d));
      }

      for (const c of blogCats) {
        const seo = seoMap.get(`blog_category:${c.slug}`) || {};
        const d = (seo.description || c.description || '').trim();
        const rep = analyzeOnPageSeo({
          contentType: 'blog_category',
          title: c.name,
          seoTitle: seo.title,
          slug: c.slug,
          description: d,
          contentHtml: c.description || '',
          focusKeyword: seo.focusKeyword,
          canonicalUrl: seo.canonicalUrl,
          robotsIndex: seo.robotsIndex,
          robotsFollow: seo.robotsFollow,
          schemaType: seo.schemaType,
          schemaJson: seo.schemaJson,
        });
        pushRow('blog_category', 'Blog Category', c.id, c.name, c.slug, `/blogs/category/${c.slug}`, c.updatedAt, seo, rep, false, Boolean(d));
      }

      const analyzedRows = auditRows.filter((r) => typeof r.overallScore === 'number');
      const avgScore =
        analyzedRows.length > 0
          ? Math.round(analyzedRows.reduce((acc, r) => acc + r.overallScore, 0) / analyzedRows.length)
          : null;

      return NextResponse.json({
        success: true,
        summary: {
          totalAudited: auditRows.length,
          analyzedCount: analyzedRows.length,
          notAnalyzedCount: auditRows.length - analyzedRows.length,
          avgScore,
          excellent: analyzedRows.filter((r) => r.overallScore >= 90).length,
          good: analyzedRows.filter((r) => r.overallScore >= 80 && r.overallScore < 90).length,
          needsImprovement: analyzedRows.filter((r) => r.overallScore >= 60 && r.overallScore < 80).length,
          poor: analyzedRows.filter((r) => r.overallScore >= 40 && r.overallScore < 60).length,
          critical: analyzedRows.filter((r) => r.overallScore < 40).length,
          missingSchemaCount: auditRows.filter((r) => !r.hasSchema).length,
          missingKeywordCount: auditRows.filter((r) => r.focusKeyword === '—').length,
          missingMetaCount: auditRows.filter((r) => !r.hasMetaDesc).length,
          missingAltCount: auditRows.filter((r) => r.missingAltCount > 0).length,
          duplicateMetaCount: auditRows.filter((r) => r.hasDuplicateMeta).length,
        },
        items: auditRows,
      });
    }

    // ------------------------------------------------------------------------
    // 2. REDIRECTS LIST
    // ------------------------------------------------------------------------
    if (section === 'redirects') {
      const redirects = await prisma.redirect.findMany({
        orderBy: { createdAt: 'desc' },
      });
      return NextResponse.json({ redirects });
    }

    // ------------------------------------------------------------------------
    // 3. SINGLE ENTITY SEO
    // ------------------------------------------------------------------------
    if (type && slug) {
      const seo = await prisma.seoMetadata.findUnique({
        where: {
          entityType_entitySlug: {
            entityType: type,
            entitySlug: slug,
          },
        },
      });
      return NextResponse.json({ seo });
    }

    // ------------------------------------------------------------------------
    // 4. GENERAL OVERVIEW
    // ------------------------------------------------------------------------
    const [metadata, redirects, totalPages, totalPosts, totalProducts] = await Promise.all([
      prisma.seoMetadata.findMany({
        orderBy: { updatedAt: 'desc' },
        take: 100,
      }),
      prisma.redirect.findMany({
        orderBy: { createdAt: 'desc' },
      }),
      prisma.page.count(),
      prisma.post.count(),
      prisma.product.count(),
    ]);

    return NextResponse.json({
      metadata,
      redirects,
      audit: {
        totalPages,
        totalPosts,
        totalProducts,
        totalPagesWithSeo: metadata.length,
        totalActiveRedirects: redirects.filter((r) => r.isActive).length,
      },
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
    const body = await request.json();
    const { action, seo, redirect } = body;

    // Action: Update SEO entry
    if ((action === 'save_seo' || action === 'save_metadata') && seo) {
      const { entityType = 'global', entitySlug = 'site', title, description, focusKeyword, canonicalUrl, robotsIndex, robotsFollow, ogTitle, ogDescription, ogImage, schemaType, schemaJson } = seo;

      const updated = await prisma.seoMetadata.upsert({
        where: {
          entityType_entitySlug: {
            entityType,
            entitySlug,
          },
        },
        update: {
          title,
          description,
          focusKeyword,
          canonicalUrl,
          robotsIndex: robotsIndex !== undefined ? robotsIndex : true,
          robotsFollow: robotsFollow !== undefined ? robotsFollow : true,
          ogTitle,
          ogDescription,
          ogImage,
          schemaType: schemaType || null,
          schemaJson: schemaJson || null,
        },
        create: {
          entityType,
          entitySlug,
          title,
          description,
          focusKeyword,
          canonicalUrl,
          robotsIndex: robotsIndex !== undefined ? robotsIndex : true,
          robotsFollow: robotsFollow !== undefined ? robotsFollow : true,
          ogTitle,
          ogDescription,
          ogImage,
          schemaType: schemaType || null,
          schemaJson: schemaJson || null,
        },
      });

      revalidateSite();
      return NextResponse.json({ success: true, seo: updated });
    }

    // Action: Add / Update Redirect
    if (action === 'save_redirect' && redirect) {
      const { id, sourceUrl, targetUrl, statusCode = 301, isActive = true } = redirect;

      if (!sourceUrl || !targetUrl) {
        return NextResponse.json({ error: 'sourceUrl and targetUrl required' }, { status: 400 });
      }

      let res;
      if (id) {
        res = await prisma.redirect.update({
          where: { id },
          data: { sourceUrl, targetUrl, statusCode, isActive },
        });
      } else {
        res = await prisma.redirect.upsert({
          where: { sourceUrl },
          update: { targetUrl, statusCode, isActive },
          create: { sourceUrl, targetUrl, statusCode, isActive },
        });
      }

      await createAuditLog({
        userId: user.id,
        userName: user.name,
        action: 'UPDATE_REDIRECT',
        entityType: 'seo',
        details: { sourceUrl, targetUrl, statusCode },
      });

      revalidateSite();
      return NextResponse.json({ success: true, redirect: res });
    }

    // Action: Delete Redirect
    if (action === 'delete_redirect' && redirect?.id) {
      await prisma.redirect.delete({ where: { id: redirect.id } });
      revalidateSite();
      return NextResponse.json({ success: true, message: 'Redirect deleted' });
    }

    return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  return PUT(request);
}
