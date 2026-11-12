import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { authenticateRequest } from '@/lib/auth';
import { createAuditLog } from '@/lib/audit';
import { analyzeOnPageSeo } from '@/lib/seo/engine';

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const type = searchParams.get('type');
  const slug = searchParams.get('slug');
  const section = searchParams.get('section'); // redirects, metadata, audit

  try {
    // ------------------------------------------------------------------------
    // 1. BULK ON-PAGE SEO AUDIT ACROSS ALL ENTITIES
    // ------------------------------------------------------------------------
    if (section === 'audit') {
      const [pages, products, posts, prodCats, blogCats, allSeo] = await Promise.all([
        prisma.page.findMany({
          select: { id: true, title: true, slug: true, contentHtml: true, updatedAt: true },
        }),
        prisma.product.findMany({
          select: { id: true, name: true, slug: true, description: true, shortDesc: true, updatedAt: true, categorySlug: true },
        }),
        prisma.post.findMany({
          select: { id: true, title: true, slug: true, contentHtml: true, excerpt: true, updatedAt: true },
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

      const auditRows: any[] = [];

      // Audit Pages
      for (const p of pages) {
        const seo = seoMap.get(`page:${p.slug}`) || {};
        const content = p.contentHtml || '';
        const rep = analyzeOnPageSeo({
          contentType: 'page',
          title: p.title,
          seoTitle: seo.title,
          slug: p.slug,
          description: seo.description,
          contentHtml: content,
          focusKeyword: seo.focusKeyword,
          canonicalUrl: seo.canonicalUrl,
          robotsIndex: seo.robotsIndex,
          robotsFollow: seo.robotsFollow,
          schemaType: seo.schemaType,
          schemaJson: seo.schemaJson,
        });

        auditRows.push({
          id: p.id,
          type: 'page',
          typeLabel: 'Page',
          title: p.title,
          slug: p.slug,
          url: `/${p.slug === 'home' ? '' : p.slug}`,
          overallScore: rep.overallScore,
          classification: rep.scoreClassification,
          color: rep.scoreColor,
          passedChecks: rep.counts.passed,
          warningChecks: rep.counts.warning,
          failedChecks: rep.counts.failed,
          wordCount: rep.wordCount,
          readabilityScore: rep.readabilityScore,
          focusKeyword: seo.focusKeyword || '—',
          hasSchema: Boolean(seo.schemaJson && seo.schemaJson !== '{}'),
          schemaType: seo.schemaType || 'None',
          updatedAt: p.updatedAt,
        });
      }

      // Audit Products
      for (const p of products) {
        const seo = seoMap.get(`product:${p.slug}`) || {};
        const content = p.description || p.shortDesc || '';
        const rep = analyzeOnPageSeo({
          contentType: 'product',
          title: p.name,
          seoTitle: seo.title,
          slug: p.slug,
          description: seo.description || p.shortDesc,
          contentHtml: content,
          focusKeyword: seo.focusKeyword,
          canonicalUrl: seo.canonicalUrl,
          robotsIndex: seo.robotsIndex,
          robotsFollow: seo.robotsFollow,
          schemaType: seo.schemaType,
          schemaJson: seo.schemaJson,
        });

        auditRows.push({
          id: p.id,
          type: 'product',
          typeLabel: 'Product',
          title: p.name,
          slug: p.slug,
          url: `/products/${p.categorySlug || 'solutions'}/${p.slug}`,
          overallScore: rep.overallScore,
          classification: rep.scoreClassification,
          color: rep.scoreColor,
          passedChecks: rep.counts.passed,
          warningChecks: rep.counts.warning,
          failedChecks: rep.counts.failed,
          wordCount: rep.wordCount,
          readabilityScore: rep.readabilityScore,
          focusKeyword: seo.focusKeyword || '—',
          hasSchema: Boolean(seo.schemaJson && seo.schemaJson !== '{}'),
          schemaType: seo.schemaType || 'None',
          updatedAt: p.updatedAt,
        });
      }

      // Audit Blog Posts
      for (const p of posts) {
        const seo = seoMap.get(`post:${p.slug}`) || {};
        const content = p.contentHtml || p.excerpt || '';
        const rep = analyzeOnPageSeo({
          contentType: 'post',
          title: p.title,
          seoTitle: seo.title,
          slug: p.slug,
          description: seo.description || p.excerpt,
          contentHtml: content,
          focusKeyword: seo.focusKeyword,
          canonicalUrl: seo.canonicalUrl,
          robotsIndex: seo.robotsIndex,
          robotsFollow: seo.robotsFollow,
          schemaType: seo.schemaType,
          schemaJson: seo.schemaJson,
        });

        auditRows.push({
          id: p.id,
          type: 'post',
          typeLabel: 'Blog Post',
          title: p.title,
          slug: p.slug,
          url: `/blogs/${p.slug}`,
          overallScore: rep.overallScore,
          classification: rep.scoreClassification,
          color: rep.scoreColor,
          passedChecks: rep.counts.passed,
          warningChecks: rep.counts.warning,
          failedChecks: rep.counts.failed,
          wordCount: rep.wordCount,
          readabilityScore: rep.readabilityScore,
          focusKeyword: seo.focusKeyword || '—',
          hasSchema: Boolean(seo.schemaJson && seo.schemaJson !== '{}'),
          schemaType: seo.schemaType || 'None',
          updatedAt: p.updatedAt,
        });
      }

      // Audit Product Categories
      for (const c of prodCats) {
        const seo = seoMap.get(`product_category:${c.slug}`) || {};
        const rep = analyzeOnPageSeo({
          contentType: 'product_category',
          title: c.name,
          seoTitle: seo.title,
          slug: c.slug,
          description: seo.description || c.description,
          contentHtml: c.description || '',
          focusKeyword: seo.focusKeyword,
          canonicalUrl: seo.canonicalUrl,
          robotsIndex: seo.robotsIndex,
          robotsFollow: seo.robotsFollow,
          schemaType: seo.schemaType,
          schemaJson: seo.schemaJson,
        });

        auditRows.push({
          id: c.id,
          type: 'product_category',
          typeLabel: 'Prod Category',
          title: c.name,
          slug: c.slug,
          url: `/products/${c.slug}`,
          overallScore: rep.overallScore,
          classification: rep.scoreClassification,
          color: rep.scoreColor,
          passedChecks: rep.counts.passed,
          warningChecks: rep.counts.warning,
          failedChecks: rep.counts.failed,
          wordCount: rep.wordCount,
          readabilityScore: rep.readabilityScore,
          focusKeyword: seo.focusKeyword || '—',
          hasSchema: Boolean(seo.schemaJson && seo.schemaJson !== '{}'),
          schemaType: seo.schemaType || 'None',
          updatedAt: c.updatedAt,
        });
      }

      // Audit Blog Categories
      for (const c of blogCats) {
        const seo = seoMap.get(`blog_category:${c.slug}`) || {};
        const rep = analyzeOnPageSeo({
          contentType: 'blog_category',
          title: c.name,
          seoTitle: seo.title,
          slug: c.slug,
          description: seo.description || c.description,
          contentHtml: c.description || '',
          focusKeyword: seo.focusKeyword,
          canonicalUrl: seo.canonicalUrl,
          robotsIndex: seo.robotsIndex,
          robotsFollow: seo.robotsFollow,
          schemaType: seo.schemaType,
          schemaJson: seo.schemaJson,
        });

        auditRows.push({
          id: c.id,
          type: 'blog_category',
          typeLabel: 'Blog Category',
          title: c.name,
          slug: c.slug,
          url: `/blog/category/${c.slug}`,
          overallScore: rep.overallScore,
          classification: rep.scoreClassification,
          color: rep.scoreColor,
          passedChecks: rep.counts.passed,
          warningChecks: rep.counts.warning,
          failedChecks: rep.counts.failed,
          wordCount: rep.wordCount,
          readabilityScore: rep.readabilityScore,
          focusKeyword: seo.focusKeyword || '—',
          hasSchema: Boolean(seo.schemaJson && seo.schemaJson !== '{}'),
          schemaType: seo.schemaType || 'None',
          updatedAt: c.updatedAt,
        });
      }

      const totalAudited = auditRows.length;
      const avgScore = totalAudited > 0
        ? Math.round(auditRows.reduce((acc, r) => acc + r.overallScore, 0) / totalAudited)
        : 0;

      const excellent = auditRows.filter((r) => r.overallScore >= 90).length;
      const good = auditRows.filter((r) => r.overallScore >= 80 && r.overallScore < 90).length;
      const needsImprovement = auditRows.filter((r) => r.overallScore >= 60 && r.overallScore < 80).length;
      const poor = auditRows.filter((r) => r.overallScore >= 40 && r.overallScore < 60).length;
      const critical = auditRows.filter((r) => r.overallScore < 40).length;

      return NextResponse.json({
        success: true,
        summary: {
          totalAudited,
          avgScore,
          excellent,
          good,
          needsImprovement,
          poor,
          critical,
          missingSchemaCount: auditRows.filter((r) => !r.hasSchema).length,
          missingKeywordCount: auditRows.filter((r) => r.focusKeyword === '—').length,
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

      return NextResponse.json({ success: true, redirect: res });
    }

    // Action: Delete Redirect
    if (action === 'delete_redirect' && redirect?.id) {
      await prisma.redirect.delete({ where: { id: redirect.id } });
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
