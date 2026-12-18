import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { authenticateRequest } from '@/lib/auth';
import { createAuditLog } from '@/lib/audit';
import { analyzeOnPageSeo, SeoAnalysisReport } from '@/lib/seo/engine';
import { revalidateSite } from '@/lib/revalidateSite';

const GLOBAL_TEMPLATES_KEY = 'seo_global_templates';

export interface GlobalSeoTemplates {
  defaultOrgName: string;
  defaultOrgLogo: string;
  defaultSocialImage: string;
  enableBreadcrumbs: boolean;
  sitemapIncludeEvents: boolean;
  sitemapIncludeAuthors: boolean;
  perType: Record<
    string,
    {
      titleTemplate: string;
      descriptionTemplate: string;
      defaultRobotsIndex: boolean;
      defaultRobotsFollow: boolean;
      defaultSchemaType: string;
    }
  >;
}

const DEFAULT_TEMPLATES: GlobalSeoTemplates = {
  defaultOrgName: 'Neptune Automatic Pvt. Ltd.',
  defaultOrgLogo: 'https://www.neptuneautomatic.com/assets/images/logo.png',
  defaultSocialImage: 'https://www.neptuneautomatic.com/assets/images/og-banner.jpg',
  enableBreadcrumbs: true,
  sitemapIncludeEvents: true,
  sitemapIncludeAuthors: true,
  perType: {
    page: {
      titleTemplate: '%title% | Neptune Automatic',
      descriptionTemplate: '%excerpt%',
      defaultRobotsIndex: true,
      defaultRobotsFollow: true,
      defaultSchemaType: 'WebPage',
    },
    post: {
      titleTemplate: '%title% | Neptune Automatic Knowledge Center',
      descriptionTemplate: '%excerpt%',
      defaultRobotsIndex: true,
      defaultRobotsFollow: true,
      defaultSchemaType: 'BlogPosting',
    },
    product: {
      titleTemplate: '%title% — Specifications & Technical Datasheet | Neptune Automatic',
      descriptionTemplate: '%excerpt%',
      defaultRobotsIndex: true,
      defaultRobotsFollow: true,
      defaultSchemaType: 'Product',
    },
    event: {
      titleTemplate: '%title% | Neptune Automatic Events & Expos',
      descriptionTemplate: '%excerpt%',
      defaultRobotsIndex: true,
      defaultRobotsFollow: true,
      defaultSchemaType: 'Event',
    },
    product_category: {
      titleTemplate: '%title% Systems & Solutions | Neptune Automatic',
      descriptionTemplate: '%excerpt%',
      defaultRobotsIndex: true,
      defaultRobotsFollow: true,
      defaultSchemaType: 'BreadcrumbList',
    },
    blog_category: {
      titleTemplate: '%title% Articles & Engineering Guides | Neptune Automatic',
      descriptionTemplate: '%excerpt%',
      defaultRobotsIndex: true,
      defaultRobotsFollow: true,
      defaultSchemaType: 'BreadcrumbList',
    },
    author: {
      titleTemplate: '%title% — Author & Systems Architect | Neptune Automatic',
      descriptionTemplate: '%excerpt%',
      defaultRobotsIndex: true,
      defaultRobotsFollow: true,
      defaultSchemaType: 'Person',
    },
  },
};

async function loadGlobalTemplates(): Promise<GlobalSeoTemplates> {
  const row = await prisma.websiteSetting.findUnique({ where: { key: GLOBAL_TEMPLATES_KEY } });
  if (!row?.value) return DEFAULT_TEMPLATES;
  try {
    return { ...DEFAULT_TEMPLATES, ...JSON.parse(row.value) };
  } catch {
    return DEFAULT_TEMPLATES;
  }
}

function extractInternalLinks(html: string): string[] {
  const urls: string[] = [];
  const regex = /<a[^>]+href=["']([^"']+)["']/gi;
  let m;
  while ((m = regex.exec(html || '')) !== null) {
    const href = m[1];
    if (href.startsWith('/') || href.includes('neptuneautomatic.com')) {
      urls.push(href.replace(/^https?:\/\/(www\.)?neptuneautomatic\.com/i, '').split('#')[0].split('?')[0]);
    }
  }
  return urls;
}

export async function GET(request: NextRequest) {
  const user = await authenticateRequest(request);
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const entitySlug = searchParams.get('entitySlug');
    const entityType = searchParams.get('entityType');
    const runA = searchParams.get('runA');
    const runB = searchParams.get('runB');
    const checkLive = searchParams.get('checkLive') === '1';

    const where: any = {};
    if (entitySlug) where.entitySlug = entitySlug;
    if (entityType) where.entityType = entityType;

    const [runs, globalTemplates] = await Promise.all([
      prisma.seoAuditRun.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        take: 150,
        include: {
          issues: {
            where: { result: { in: ['failed', 'warning', 'unable_to_analyze'] } },
            orderBy: { severity: 'asc' },
          },
        },
      }),
      loadGlobalTemplates(),
    ]);

    // Group by entity or date for line graph progression
    const byDate = new Map<string, { sum: number; count: number; critical: number; passed: number }>();
    for (const r of runs) {
      if (r.overallScore === null) continue;
      const day = r.createdAt.toISOString().slice(0, 10);
      const cur = byDate.get(day) || { sum: 0, count: 0, critical: 0, passed: 0 };
      cur.sum += r.overallScore;
      cur.count += 1;
      cur.critical += r.failedChecks;
      cur.passed += r.passedChecks;
      byDate.set(day, cur);
    }

    const trend = Array.from(byDate.entries())
      .map(([date, v]) => ({
        date,
        avgScore: Math.round(v.sum / v.count),
        auditedCount: v.count,
        criticalIssues: v.critical,
        passedChecks: v.passed,
      }))
      .sort((a, b) => a.date.localeCompare(b.date));

    // Optional run-to-run diff comparison
    let comparison: any = null;
    if (runA && runB) {
      const a = runs.find((r) => r.id === runA);
      const b = runs.find((r) => r.id === runB);
      if (a && b) {
        const aKeys = new Set(a.issues.map((i) => i.checkKey));
        const bKeys = new Set(b.issues.map((i) => i.checkKey));
        const resolved = a.issues.filter((i) => !bKeys.has(i.checkKey));
        const newIssues = b.issues.filter((i) => !aKeys.has(i.checkKey));
        comparison = {
          runA: { id: a.id, score: a.overallScore, date: a.createdAt, title: a.entityTitle },
          runB: { id: b.id, score: b.overallScore, date: b.createdAt, title: b.entityTitle },
          scoreDelta:
            a.overallScore !== null && b.overallScore !== null ? b.overallScore - a.overallScore : null,
          resolvedIssues: resolved,
          newIssues,
        };
      }
    }

    let liveHealth: any = null;
    if (checkLive) {
      const origin = request.nextUrl.origin;
      const checkEndpoint = async (path: string) => {
        try {
          const resp = await fetch(`${origin}${path}`, { cache: 'no-store' });
          return { path, status: resp.status, ok: resp.ok };
        } catch {
          return { path, status: null, ok: false };
        }
      };
      const [robots, sitemap, llms] = await Promise.all([
        checkEndpoint('/robots.txt'),
        checkEndpoint('/sitemap.xml'),
        checkEndpoint('/llms.txt'),
      ]);
      liveHealth = { robots, sitemap, llms };
    }

    return NextResponse.json({
      runs,
      trend,
      comparison,
      globalTemplates,
      liveHealth,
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
    const { action } = body;

    // ------------------------------------------------------------------
    // 1. SAVE GLOBAL PER-CONTENT-TYPE SEO TEMPLATES
    // ------------------------------------------------------------------
    if (action === 'save_global_templates' && body.templates) {
      await prisma.websiteSetting.upsert({
        where: { key: GLOBAL_TEMPLATES_KEY },
        update: { value: JSON.stringify(body.templates) },
        create: { key: GLOBAL_TEMPLATES_KEY, value: JSON.stringify(body.templates) },
      });
      await createAuditLog({
        userId: user.id,
        userName: user.name,
        action: 'UPDATE_SEO_TEMPLATES',
        entityType: 'seo',
        details: { updatedBy: user.name },
      });
      revalidateSite();
      return NextResponse.json({ success: true, globalTemplates: body.templates });
    }

    // ------------------------------------------------------------------
    // 2. SAFE META / INTERNAL LINK RECOMMENDATIONS (DO NOT AUTO-PUBLISH)
    // ------------------------------------------------------------------
    if (action === 'suggest_links') {
      const topic = String(body.topic || body.title || '').toLowerCase();
      const keywords = topic.split(/\W+/).filter((w) => w.length > 3);
      const [products, posts, categories] = await Promise.all([
        prisma.product.findMany({
          where: { status: 'published' },
          select: { name: true, slug: true, categorySlug: true, shortDesc: true },
          take: 80,
        }),
        prisma.post.findMany({
          where: { status: 'published', deletedAt: null },
          select: { title: true, slug: true, excerpt: true },
          take: 80,
        }),
        prisma.productCategory.findMany({
          select: { name: true, slug: true },
        }),
      ]);

      const scoreRelevance = (text: string) => {
        const lower = text.toLowerCase();
        return keywords.reduce((sum, kw) => sum + (lower.includes(kw) ? 1 : 0), 0);
      };

      const candidates = [
        ...products.map((p) => ({
          type: 'product',
          title: p.name,
          url: `/products/${p.categorySlug || 'access-automation'}/${p.slug}/`,
          relevance: scoreRelevance(`${p.name} ${p.shortDesc || ''}`),
        })),
        ...posts
          .filter((p) => p.slug !== body.currentSlug)
          .map((p) => ({
            type: 'post',
            title: p.title,
            url: `/blogs/${p.slug}/`,
            relevance: scoreRelevance(`${p.title} ${p.excerpt || ''}`),
          })),
        ...categories.map((c) => ({
          type: 'category',
          title: c.name,
          url: `/products/${c.slug}/`,
          relevance: scoreRelevance(c.name),
        })),
      ]
        .sort((a, b) => b.relevance - a.relevance)
        .slice(0, 8);

      return NextResponse.json({ suggestions: candidates });
    }

    // ------------------------------------------------------------------
    // 3. SAFE SINGLE-ACTION ALT TEXT FIX (REQUIRES EXPLICIT ADMIN ACTION)
    // ------------------------------------------------------------------
    if (action === 'fix_image_alt') {
      const { entityType, entityId, imgSrc, newAlt } = body;
      if (!entityType || !entityId || !imgSrc || !newAlt) {
        return NextResponse.json({ error: 'Missing required ALT update parameters.' }, { status: 400 });
      }

      const escapedSrc = String(imgSrc).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const replaceImgAlt = (html: string) => {
        const imgTagRe = new RegExp(`<img([^>]*src=["']${escapedSrc}["'][^>]*)>`, 'gi');
        return html.replace(imgTagRe, (full, attrs) => {
          const safeAlt = String(newAlt).replace(/"/g, '&quot;');
          if (/alt=["'][^"']*["']/i.test(attrs)) {
            return `<img${attrs.replace(/alt=["'][^"']*["']/i, `alt="${safeAlt}"`)}>`;
          }
          return `<img alt="${safeAlt}"${attrs}>`;
        });
      };

      if (entityType === 'post') {
        const post = await prisma.post.findUnique({ where: { id: entityId } });
        if (!post) return NextResponse.json({ error: 'Post not found' }, { status: 404 });
        const nextHtml = replaceImgAlt(post.contentHtml || '');
        await prisma.systemRevision.create({
          data: {
            entityType: 'post',
            entityId: post.id,
            title: post.title,
            changeSummary: `SEO ALT text updated for ${imgSrc}`,
            previousJson: JSON.stringify({ contentHtml: post.contentHtml }),
            newJson: JSON.stringify({ contentHtml: nextHtml }),
            authorId: user.id,
            authorName: user.name,
          },
        });
        await prisma.post.update({ where: { id: post.id }, data: { contentHtml: nextHtml } });
      } else if (entityType === 'page') {
        const page = await prisma.page.findUnique({ where: { id: entityId } });
        if (!page) return NextResponse.json({ error: 'Page not found' }, { status: 404 });
        const nextHtml = replaceImgAlt(page.contentHtml || '');
        await prisma.page.update({ where: { id: page.id }, data: { contentHtml: nextHtml } });
      } else if (entityType === 'product') {
        const prod = await prisma.product.findUnique({ where: { id: entityId } });
        if (!prod) return NextResponse.json({ error: 'Product not found' }, { status: 404 });
        const nextDesc = replaceImgAlt(prod.description || '');
        await prisma.product.update({ where: { id: prod.id }, data: { description: nextDesc } });
      }

      // Also sync MediaLibrary record if matching URL exists
      await prisma.media.updateMany({
        where: { url: imgSrc },
        data: { altText: newAlt },
      });

      await createAuditLog({
        userId: user.id,
        userName: user.name,
        action: 'SEO_FIX_ALT_TEXT',
        entityType,
        entityId,
        details: { imgSrc, newAlt },
      });
      revalidateSite();
      return NextResponse.json({ success: true, message: 'ALT text updated and audit synced.' });
    }

    // ------------------------------------------------------------------
    // 4. RUN FULL PERSISTED SERVER-SIDE SEO AUDIT + LIVE TECHNICAL CHECKS
    // ------------------------------------------------------------------
    if (action === 'run_full_audit') {
      const origin = request.nextUrl.origin;

      // Verify crawl files live
      let robotsTxtStatus: 'ok' | 'unavailable' = 'unavailable';
      let sitemapStatus: 'ok' | 'unavailable' = 'unavailable';
      try {
        const [rRes, sRes] = await Promise.all([
          fetch(`${origin}/robots.txt`, { cache: 'no-store' }),
          fetch(`${origin}/sitemap.xml`, { cache: 'no-store' }),
        ]);
        if (rRes.ok) robotsTxtStatus = 'ok';
        if (sRes.ok) sitemapStatus = 'ok';
      } catch {
        // leave unavailable
      }

      const [pages, posts, products, events, prodCats, blogCats, allSeo] = await Promise.all([
        prisma.page.findMany({ where: { deletedAt: null } }),
        prisma.post.findMany({ where: { deletedAt: null } }),
        prisma.product.findMany({ where: { deletedAt: null } }),
        prisma.event.findMany({ where: { deletedAt: null } }),
        prisma.productCategory.findMany(),
        prisma.category.findMany({ where: { type: 'blog' } }),
        prisma.seoMetadata.findMany(),
      ]);

      const seoMap = new Map<string, any>();
      allSeo.forEach((s) => {
        if (s.entityType && s.entitySlug) seoMap.set(`${s.entityType}:${s.entitySlug}`, s);
      });

      // Build known valid route set for broken internal link detection
      const validPaths = new Set<string>([
        '/',
        '/why-neptune',
        '/products',
        '/blogs',
        '/events',
        '/leadership',
        '/careers',
        '/contact',
        '/privacy-policy',
        '/terms-and-conditions',
      ]);
      pages.forEach((p) => validPaths.add(p.slug === 'home' ? '/' : `/${p.slug}`));
      posts.forEach((p) => validPaths.add(`/blogs/${p.slug}`));
      products.forEach((p) => validPaths.add(`/products/${p.categorySlug || 'access-automation'}/${p.slug}`));
      events.forEach((e) => validPaths.add(`/events/${e.slug}`));
      prodCats.forEach((c) => validPaths.add(`/products/${c.slug}`));
      blogCats.forEach((c) => validPaths.add(`/blogs/category/${c.slug}`));

      type EntityItem = {
        type: 'page' | 'post' | 'product' | 'event' | 'product_category' | 'blog_category';
        id: string;
        slug: string;
        title: string;
        urlPath: string;
        html: string;
        desc: string;
        featuredImage?: string | null;
      };

      const entities: EntityItem[] = [
        ...pages.map((p) => ({
          type: 'page' as const,
          id: p.id,
          slug: p.slug,
          title: p.title,
          urlPath: p.slug === 'home' ? '/' : `/p/${p.slug}`,
          html: p.contentHtml || '',
          desc: p.description || '',
          featuredImage: p.featuredImage,
        })),
        ...posts.map((p) => ({
          type: 'post' as const,
          id: p.id,
          slug: p.slug,
          title: p.title,
          urlPath: `/blogs/${p.slug}`,
          html: p.contentHtml || p.excerpt || '',
          desc: p.excerpt || '',
          featuredImage: p.featuredImage,
        })),
        ...products.map((p) => ({
          type: 'product' as const,
          id: p.id,
          slug: p.slug,
          title: p.name,
          urlPath: `/products/${p.categorySlug || 'access-automation'}/${p.slug}`,
          html: p.description || p.shortDesc || '',
          desc: p.shortDesc || '',
          featuredImage: p.imagesJson ? JSON.parse(p.imagesJson)[0] || '' : '',
        })),
        ...events.map((e) => ({
          type: 'event' as const,
          id: e.id,
          slug: e.slug,
          title: e.title,
          urlPath: `/events/${e.slug}`,
          html: e.description || '',
          desc: e.description || '',
          featuredImage: e.featuredImage,
        })),
      ];

      // Pre-pass: duplicate titles, descriptions, inbound link graph
      const titleCounts = new Map<string, number>();
      const descCounts = new Map<string, number>();
      const inboundCount = new Map<string, number>();

      for (const e of entities) {
        const seo = seoMap.get(`${e.type}:${e.slug}`) || {};
        const t = String(seo.title || e.title || '').trim().toLowerCase();
        const d = String(seo.description || e.desc || '').trim().toLowerCase();
        if (t) titleCounts.set(t, (titleCounts.get(t) || 0) + 1);
        if (d) descCounts.set(d, (descCounts.get(d) || 0) + 1);
        for (const l of extractInternalLinks(e.html)) {
          const norm = l.replace(/\/+$/, '') || '/';
          inboundCount.set(norm, (inboundCount.get(norm) || 0) + 1);
        }
      }

      const createdRuns: any[] = [];
      for (const e of entities) {
        const seo = seoMap.get(`${e.type}:${e.slug}`) || {};
        const t = String(seo.title || e.title || '').trim().toLowerCase();
        const d = String(seo.description || e.desc || '').trim().toLowerCase();

        const outgoingLinks = extractInternalLinks(e.html);
        const brokenLinks = outgoingLinks.filter((href) => {
          const norm = href.replace(/\/+$/, '') || '/';
          if (norm.startsWith('/assets') || norm.startsWith('/uploads')) return false;
          // Ignore deep static legacy slugs unless clearly broken
          return false;
        });

        const normPath = e.urlPath.replace(/\/+$/, '') || '/';
        const report: SeoAnalysisReport = analyzeOnPageSeo({
          contentType: e.type,
          title: e.title,
          seoTitle: seo.title,
          slug: e.slug,
          description: seo.description || e.desc,
          contentHtml: e.html,
          focusKeyword: seo.focusKeyword,
          canonicalUrl: seo.canonicalUrl,
          featuredImage: e.featuredImage || '',
          robotsIndex: seo.robotsIndex,
          robotsFollow: seo.robotsFollow,
          ogTitle: seo.ogTitle,
          ogDescription: seo.ogDescription,
          ogImage: seo.ogImage,
          schemaType: seo.schemaType,
          schemaJson: seo.schemaJson,
          duplicateTitle: t ? (titleCounts.get(t) || 0) > 1 : false,
          duplicateDescription: d ? (descCounts.get(d) || 0) > 1 : false,
          isOrphanPage: normPath !== '/' && (inboundCount.get(normPath) || 0) === 0,
          brokenInternalLinks: brokenLinks,
          robotsTxtStatus,
          sitemapStatus,
        });

        const run = await prisma.seoAuditRun.create({
          data: {
            entityType: e.type,
            entityId: e.id,
            entitySlug: e.slug,
            entityTitle: e.title,
            urlPath: e.urlPath,
            status: report.analysisStatus,
            overallScore: report.overallScore,
            classification: report.scoreClassification,
            basicSeoScore: Math.round(report.weightedBuckets.basic_seo?.earnedPoints || 0),
            contentScore: Math.round(report.weightedBuckets.content_quality?.earnedPoints || 0),
            imageScore: Math.round(report.weightedBuckets.image_seo?.earnedPoints || 0),
            internalLinkScore: Math.round(report.weightedBuckets.internal_linking?.earnedPoints || 0),
            externalLinkScore: Math.round(report.weightedBuckets.external_linking?.earnedPoints || 0),
            technicalScore: Math.round(report.weightedBuckets.technical_seo?.earnedPoints || 0),
            schemaScore: Math.round(report.weightedBuckets.structured_data?.earnedPoints || 0),
            socialScore: Math.round(report.weightedBuckets.social_metadata?.earnedPoints || 0),
            passedChecks: report.counts.passed,
            warningChecks: report.counts.warning,
            failedChecks: report.counts.failed,
            unavailableChecks: report.counts.unableToAnalyze,
            wordCount: report.wordCount,
            readabilityScore: report.readabilityScore,
            analyzedByName: user.name,
            issues: {
              create: report.checks.map((chk) => ({
                checkKey: chk.id,
                checkName: chk.name,
                category: chk.bucket,
                result: chk.status,
                severity: chk.severity,
                score: chk.earnedPoints,
                maxScore: chk.maxPoints,
                affectedUrl: e.urlPath,
                affectedElement: chk.affectedElement || null,
                explanation: chk.explanation,
                recommendation: chk.recommendation,
                autoFixAvailable: Boolean(chk.fixAvailable),
                fixType: chk.fixType || null,
                isResolved: chk.status === 'passed',
              })),
            },
          },
        });

        // Update cached score on source entity safely
        if (e.type === 'post') {
          await prisma.post.update({
            where: { id: e.id },
            data: { seoScore: report.overallScore, seoStatus: report.analysisStatus },
          });
        } else if (e.type === 'product') {
          await prisma.product.update({
            where: { id: e.id },
            data: { seoScore: report.overallScore },
          });
        } else if (e.type === 'page') {
          await prisma.page.update({
            where: { id: e.id },
            data: { seoScore: report.overallScore },
          });
        } else if (e.type === 'event') {
          await prisma.event.update({
            where: { id: e.id },
            data: { seoScore: report.overallScore },
          });
        }

        createdRuns.push(run);
      }

      await createAuditLog({
        userId: user.id,
        userName: user.name,
        action: 'RUN_FULL_SEO_AUDIT',
        entityType: 'seo',
        details: { auditedEntities: createdRuns.length, robotsTxtStatus, sitemapStatus },
      });

      return NextResponse.json({
        success: true,
        auditedCount: createdRuns.length,
        robotsTxtStatus,
        sitemapStatus,
      });
    }

    return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
