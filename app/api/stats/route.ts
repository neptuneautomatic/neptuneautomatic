import { NextRequest, NextResponse } from 'next/server';
import fs from 'fs';
import path from 'path';
import { prisma } from '@/lib/prisma';
import { authenticateRequest } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const user = await authenticateRequest(request);
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const fifteenMinsAgo = new Date(Date.now() - 15 * 60 * 1000);
    const todayMidnight = new Date();
    todayMidnight.setHours(0, 0, 0, 0);

    const [
      totalPages,
      publishedPages,
      draftPages,
      totalPosts,
      publishedPosts,
      draftPosts,
      totalProducts,
      publishedProducts,
      draftProducts,
      totalProductCategories,
      totalClients,
      totalMedia,
      totalUsers,
      totalSubmissions,
      pendingSubmissions,
      contactedSubmissions,
      convertedSubmissions,
      archivedSubmissions,
      spamSubmissions,
      totalProductEnquiries,
      pendingProductEnquiries,
      totalGeneralContacts,
      pendingGeneralContacts,
      recentSubmissions,
      recentPosts,
      recentProducts,
      recentAuditLogs,
      activeVisitorsNow,
      todaySessions,
      todayPageViews,
      totalVisitors,
      totalSessions,
      totalEvents,
    ] = await Promise.all([
      prisma.page.count(),
      prisma.page.count({ where: { status: 'published' } }),
      prisma.page.count({ where: { status: 'draft' } }),
      prisma.post.count(),
      prisma.post.count({ where: { status: 'published' } }),
      prisma.post.count({ where: { status: 'draft' } }),
      prisma.product.count(),
      prisma.product.count({ where: { status: 'published' } }),
      prisma.product.count({ where: { status: 'draft' } }),
      prisma.productCategory.count(),
      prisma.client.count(),
      prisma.media.count(),
      prisma.user.count(),
      prisma.formSubmission.count(),
      prisma.formSubmission.count({ where: { status: 'pending' } }),
      prisma.formSubmission.count({ where: { status: 'contacted' } }),
      prisma.formSubmission.count({ where: { status: 'converted' } }),
      prisma.formSubmission.count({ where: { status: 'archived' } }),
      prisma.formSubmission.count({ where: { status: 'spam' } }),
      prisma.formSubmission.count({
        where: {
          OR: [
            { formSlug: 'product-enquiry' },
            { formSlug: 'rfq_drawer' },
            { formSlug: 'rfq_cart' },
            { subject: { contains: 'Quotation' } },
            { subject: { contains: 'RFQ' } },
          ],
        },
      }),
      prisma.formSubmission.count({
        where: {
          status: 'pending',
          OR: [
            { formSlug: 'product-enquiry' },
            { formSlug: 'rfq_drawer' },
            { formSlug: 'rfq_cart' },
            { subject: { contains: 'Quotation' } },
            { subject: { contains: 'RFQ' } },
          ],
        },
      }),
      prisma.formSubmission.count({
        where: {
          formSlug: 'contact-general',
          NOT: {
            OR: [
              { subject: { contains: 'Quotation' } },
              { subject: { contains: 'RFQ' } },
            ],
          },
        },
      }),
      prisma.formSubmission.count({
        where: {
          status: 'pending',
          formSlug: 'contact-general',
          NOT: {
            OR: [
              { subject: { contains: 'Quotation' } },
              { subject: { contains: 'RFQ' } },
            ],
          },
        },
      }),
      prisma.formSubmission.findMany({
        take: 10,
        orderBy: { createdAt: 'desc' },
        include: {
          form: { select: { id: true, title: true, slug: true } },
        },
      }),
      prisma.post.findMany({
        take: 6,
        orderBy: { updatedAt: 'desc' },
        select: {
          id: true,
          title: true,
          slug: true,
          status: true,
          authorName: true,
          readTime: true,
          viewsCount: true,
          publishedAt: true,
          updatedAt: true,
        },
      }),
      prisma.product.findMany({
        take: 6,
        orderBy: { updatedAt: 'desc' },
        select: {
          id: true,
          name: true,
          slug: true,
          modelCode: true,
          imagesJson: true,
          status: true,
          category: { select: { id: true, name: true, slug: true } },
          updatedAt: true,
        },
      }),
      prisma.auditLog.findMany({
        take: 10,
        orderBy: { createdAt: 'desc' },
      }),
      prisma.session.count({ where: { lastActivityAt: { gte: fifteenMinsAgo } } }),
      prisma.session.count({ where: { startedAt: { gte: todayMidnight } } }),
      prisma.trackingEvent.count({ where: { timestamp: { gte: todayMidnight }, eventName: 'page_view' } }),
      prisma.visitor.count(),
      prisma.session.count(),
      prisma.trackingEvent.count(),
    ]);

    // Live Database file metrics
    let dbSizeBytes = 0;
    try {
      const dbPath = path.join(process.cwd(), 'prisma', 'dev.db');
      if (fs.existsSync(dbPath)) {
        dbSizeBytes = fs.statSync(dbPath).size;
      }
    } catch {}

    const totalRecords =
      totalPages +
      totalPosts +
      totalProducts +
      totalProductCategories +
      totalClients +
      totalMedia +
      totalUsers +
      totalSubmissions +
      totalVisitors +
      totalSessions +
      totalEvents;

    return NextResponse.json({
      counts: {
        pages: totalPages,
        pagesDetail: { total: totalPages, published: publishedPages, draft: draftPages },
        pagesTotal: totalPages,
        pagesPublished: publishedPages,
        pagesDraft: draftPages,
        posts: totalPosts,
        postsDetail: { total: totalPosts, published: publishedPosts, draft: draftPosts },
        postsTotal: totalPosts,
        postsPublished: publishedPosts,
        postsDraft: draftPosts,
        products: totalProducts,
        productsDetail: { total: totalProducts, published: publishedProducts, draft: draftProducts, categories: totalProductCategories },
        productsTotal: totalProducts,
        productCategories: totalProductCategories,
        clients: totalClients,
        media: totalMedia,
        users: totalUsers,
        submissions: totalSubmissions,
        submissionsDetail: {
          total: totalSubmissions,
          pending: pendingSubmissions,
          contacted: contactedSubmissions,
          converted: convertedSubmissions,
          archived: archivedSubmissions,
          spam: spamSubmissions,
        },
        submissionsTotal: totalSubmissions,
        submissionsPending: pendingSubmissions,
        productEnquiriesTotal: totalProductEnquiries,
        productEnquiriesPending: pendingProductEnquiries,
        generalContactsTotal: totalGeneralContacts,
        generalContactsPending: pendingGeneralContacts,
      },
      traffic: {
        activeVisitorsNow,
        todaySessions,
        todayPageViews,
        totalVisitors,
        totalSessions,
        totalEvents,
      },
      recentSubmissions: (recentSubmissions || []).map((s: any) => {
        let parsedData: any = {};
        if (s.dataJson) {
          try {
            parsedData = JSON.parse(s.dataJson) || {};
          } catch {}
        }
        if (!parsedData || typeof parsedData !== 'object') {
          parsedData = {};
        }
        return {
          ...s,
          name: s.name || parsedData.name || parsedData.fullName || 'Anonymous',
          email: s.email || parsedData.email || 'No email',
          phone: s.phone || parsedData.phone || parsedData.mobile || '',
          organization: s.organization || parsedData.organization || parsedData.company || '',
          message: s.message || parsedData.message || parsedData.requirements || '',
          data: parsedData,
        };
      }),
      recentPosts,
      recentProducts: (recentProducts || []).map((p: any) => {
        let firstImg = '/assets/images/logo.png';
        if (p.imagesJson) {
          try {
            const arr = JSON.parse(p.imagesJson);
            if (Array.isArray(arr) && arr.length > 0 && typeof arr[0] === 'string') {
              firstImg = arr[0];
            }
          } catch {}
        }
        return {
          id: p.id,
          name: p.name,
          slug: p.slug,
          modelCode: p.modelCode,
          featuredImage: firstImg,
          status: p.status,
          category: p.category,
          updatedAt: p.updatedAt,
        };
      }),
      recentAuditLogs,
      system: {
        environment: process.env.NODE_ENV || 'development',
        database: 'SQLite (Prisma 6.4.1 ACID)',
        databaseSizeBytes: dbSizeBytes,
        databaseSizeFormatted: `${(dbSizeBytes / (1024 * 1024)).toFixed(2)} MB`,
        totalRecords,
        activeModelsCount: 30,
        nodeVersion: process.version,
        uptime: Math.floor(process.uptime()),
        memoryUsageMb: Math.round(process.memoryUsage().heapUsed / 1024 / 1024),
        serverTime: new Date().toISOString(),
      },
    });
  } catch (error: any) {
    console.error('Stats error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
