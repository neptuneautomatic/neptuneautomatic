import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { authenticateRequest } from '@/lib/auth';
import { createAuditLog } from '@/lib/audit';
import { revalidateSite } from '@/lib/revalidateSite';
import { runScheduledPublishingIfDue } from '@/lib/cms/scheduler';

function safeParseJson<T>(raw: string | null | undefined, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export async function GET(request: NextRequest) {
  const user = await authenticateRequest(request);
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  await runScheduledPublishingIfDue();

  const { searchParams } = new URL(request.url);
  const search = (searchParams.get('search') || '').trim();
  const categorySlug = searchParams.get('category') || '';
  const divisionSlug = searchParams.get('division') || '';
  const featured = searchParams.get('featured');
  const status = searchParams.get('status') || '';
  const missingFilter = searchParams.get('missing') || '';
  const sortBy = searchParams.get('sortBy') || 'orderIndex';
  const sortDir = searchParams.get('sortDir') === 'desc' ? 'desc' : 'asc';
  const limit = Math.min(500, Math.max(1, parseInt(searchParams.get('limit') || '200', 10)));
  const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10));
  const skip = (page - 1) * limit;

  const where: any = {};
  if (status && status !== 'all') {
    where.status = status;
  } else {
    where.deletedAt = null;
    where.status = { not: 'trash' };
  }
  if (categorySlug && categorySlug !== 'all') where.categorySlug = categorySlug;
  if (divisionSlug && divisionSlug !== 'all') where.divisionSlug = divisionSlug;
  if (featured !== null && featured !== undefined && featured !== '') {
    where.featured = featured === 'true';
  }
  if (search) {
    where.OR = [
      { name: { contains: search } },
      { slug: { contains: search } },
      { modelCode: { contains: search } },
      { description: { contains: search } },
    ];
  }

  let orderBy: any = [{ orderIndex: 'asc' }, { updatedAt: 'desc' }];
  if (sortBy === 'name') orderBy = { name: sortDir };
  else if (sortBy === 'status') orderBy = { status: sortDir };
  else if (sortBy === 'updatedAt') orderBy = { updatedAt: sortDir };
  else if (sortBy === 'seoScore') orderBy = { seoScore: sortDir };

  try {
    const [products, total, allActiveProducts, productSeoRows] = await Promise.all([
      prisma.product.findMany({
        where,
        skip,
        take: limit,
        orderBy,
        include: {
          category: { select: { id: true, name: true, slug: true, division: true } },
        },
      }),
      prisma.product.count({ where }),
      prisma.product.findMany({
        where: { deletedAt: null, status: { not: 'trash' } },
        select: { slug: true, status: true, imagesJson: true, categorySlug: true },
      }),
      prisma.seoMetadata.findMany({
        where: { entityType: 'product' },
        select: { entitySlug: true, title: true, description: true, focusKeyword: true },
      }),
    ]);

    const seoSlugSet = new Set(
      productSeoRows
        .filter((s) => Boolean(s.title && s.description))
        .map((s) => s.entitySlug)
    );

    const parsedProducts = products
      .map((p) => {
        const imgs = safeParseJson<string[]>(p.imagesJson, []);
        return {
          ...p,
          features: safeParseJson<string[]>(p.featuresJson, []),
          specs: safeParseJson<{ key: string; value: string }[]>(p.specsJson, []),
          fastFacts: safeParseJson<{ label: string; value: string }[]>(p.fastFactsJson, []),
          images: imgs,
          benefits: safeParseJson<string[]>(p.benefitsJson, []),
          applications: safeParseJson<string[]>(p.applicationsJson, []),
          downloads: safeParseJson<any[]>(p.downloadsJson, []),
          relatedProducts: safeParseJson<string[]>(p.relatedProductsJson, []),
          relatedCategories: safeParseJson<string[]>(p.relatedCategoriesJson, []),
          enquiryConfig: safeParseJson<any>(p.enquiryConfigJson, {}),
          faqs: safeParseJson<any[]>(p.faqsJson, []),
          customFields: safeParseJson<Record<string, any>>(p.customFieldsJson, {}),
          hasSeo: seoSlugSet.has(p.slug),
          hasImages: imgs.length > 0,
        };
      })
      .filter((p) => {
        if (missingFilter === 'images') return !p.hasImages;
        if (missingFilter === 'seo') return !p.hasSeo;
        return true;
      });

    let missingImagesCount = 0;
    let missingSeoCount = 0;
    const byCategory: Record<string, number> = {};
    for (const p of allActiveProducts) {
      const imgs = safeParseJson<string[]>(p.imagesJson, []);
      if (imgs.length === 0) missingImagesCount++;
      if (!seoSlugSet.has(p.slug)) missingSeoCount++;
      byCategory[p.categorySlug] = (byCategory[p.categorySlug] || 0) + 1;
    }

    return NextResponse.json({
      products: parsedProducts,
      stats: {
        total: allActiveProducts.length,
        published: allActiveProducts.filter((p) => p.status === 'published').length,
        draft: allActiveProducts.filter((p) => p.status === 'draft').length,
        pending: allActiveProducts.filter((p) => p.status === 'pending_review').length,
        missingImages: missingImagesCount,
        missingSeo: missingSeoCount,
        byCategory,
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
      name,
      slug,
      modelCode,
      modelNumber,
      division = 'Access Automation',
      divisionSlug = 'access-automation',
      categorySlug,
      categoryId,
      tagline = '',
      shortDesc = '',
      description = '',
      features = [],
      specs = [],
      specifications,
      fastFacts = [],
      images = [],
      image,
      brochureUrl,
      datasheetUrl,
      benefits = [],
      applications = [],
      operatingInfo = '',
      downloads = [],
      relatedProducts = [],
      relatedCategories = [],
      enquiryConfig = {},
      faqs = [],
      customFields = {},
      status = 'published',
      scheduledAt,
      featured = false,
      isFeatured,
      seo,
    } = body;

    let catSlug = categorySlug;
    let targetCatId = categoryId;
    if (categoryId && !catSlug) {
      const cat = await prisma.productCategory.findUnique({ where: { id: categoryId } });
      if (cat) catSlug = cat.slug;
    } else if (catSlug && !targetCatId) {
      const cat = await prisma.productCategory.findUnique({ where: { slug: catSlug } });
      if (cat) targetCatId = cat.id;
    }

    if (!catSlug) {
      catSlug = 'access-automation';
    }

    if (!name) {
      return NextResponse.json({ error: 'Product name is required' }, { status: 400 });
    }

    const finalModelCode = modelCode || modelNumber || null;
    const finalImages = images && images.length > 0 ? images : image ? [image] : [];
    const finalFeatured = featured || isFeatured || false;
    let finalSpecs = specs;
    if ((!finalSpecs || finalSpecs.length === 0) && specifications) {
      finalSpecs = Object.entries(specifications).map(([key, value]) => ({
        key,
        value: String(value),
      }));
    }

    const finalSlug = (slug || name)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');

    const existing = await prisma.product.findUnique({ where: { slug: finalSlug } });
    if (existing) {
      return NextResponse.json(
        { error: `Product with slug "${finalSlug}" already exists.` },
        { status: 400 }
      );
    }

    const parsedSchedule = scheduledAt ? new Date(scheduledAt) : null;

    const product = await prisma.product.create({
      data: {
        name,
        slug: finalSlug,
        modelCode: finalModelCode,
        division,
        divisionSlug,
        categorySlug: catSlug,
        categoryId: targetCatId || null,
        tagline,
        shortDesc,
        description,
        featuresJson: JSON.stringify(features),
        specsJson: JSON.stringify(finalSpecs),
        fastFactsJson: JSON.stringify(fastFacts),
        imagesJson: JSON.stringify(finalImages),
        brochureUrl: brochureUrl || downloads?.[0]?.url || null,
        datasheetUrl: datasheetUrl || downloads?.[0]?.url || null,
        benefitsJson: JSON.stringify(Array.isArray(benefits) ? benefits : []),
        applicationsJson: JSON.stringify(Array.isArray(applications) ? applications : []),
        operatingInfo: operatingInfo || null,
        downloadsJson: JSON.stringify(Array.isArray(downloads) ? downloads : []),
        relatedProductsJson: JSON.stringify(Array.isArray(relatedProducts) ? relatedProducts : []),
        relatedCategoriesJson: JSON.stringify(Array.isArray(relatedCategories) ? relatedCategories : []),
        enquiryConfigJson: JSON.stringify(enquiryConfig || {}),
        faqsJson: JSON.stringify(Array.isArray(faqs) ? faqs : []),
        customFieldsJson: JSON.stringify(customFields || {}),
        status,
        scheduledAt: status === 'scheduled' ? parsedSchedule : null,
        publishedAt: status === 'published' ? new Date() : null,
        featured: finalFeatured,
        lastEditorName: user.name,
      },
    });

    if (seo) {
      await prisma.seoMetadata.upsert({
        where: {
          entityType_entitySlug: { entityType: 'product', entitySlug: product.slug },
        },
        update: {
          entityId: product.id,
          title: seo.title || `${product.name} - Neptune Automatic`,
          description: seo.description || product.shortDesc || '',
          focusKeyword: seo.focusKeyword || '',
          canonicalUrl: seo.canonicalUrl || `/products/${product.categorySlug}/${product.slug}/`,
          robotsIndex: seo.robotsIndex !== false,
          robotsFollow: seo.robotsFollow !== false,
          ogTitle: seo.ogTitle || product.name,
          ogDescription: seo.ogDescription || product.shortDesc || '',
          ogImage: finalImages[0] || '/assets/images/logo.png',
          schemaType: seo.schemaType || 'Product',
          schemaJson: seo.schemaJson || null,
        },
        create: {
          entityType: 'product',
          entityId: product.id,
          entitySlug: product.slug,
          title: seo.title || `${product.name} - Neptune Automatic`,
          description: seo.description || product.shortDesc || '',
          focusKeyword: seo.focusKeyword || '',
          canonicalUrl: seo.canonicalUrl || `/products/${product.categorySlug}/${product.slug}/`,
          robotsIndex: seo.robotsIndex !== false,
          robotsFollow: seo.robotsFollow !== false,
          ogTitle: seo.ogTitle || product.name,
          ogDescription: seo.ogDescription || product.shortDesc || '',
          ogImage: finalImages[0] || '/assets/images/logo.png',
          schemaType: seo.schemaType || 'Product',
          schemaJson: seo.schemaJson || null,
        },
      });
    }

    await createAuditLog({
      userId: user.id,
      userName: user.name,
      action: 'CREATE_PRODUCT',
      entityType: 'product',
      entityId: product.id,
      details: { name: product.name, slug: product.slug },
    });

    revalidateSite([
      `/products/${product.categorySlug}`,
      `/products/${product.categorySlug}/${product.slug}`,
    ]);

    return NextResponse.json({ success: true, product }, { status: 201 });
  } catch (error: any) {
    console.error('Create product error:', error);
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
    const { bulkIds, bulkAction, targetCategoryId } = body;

    if (!Array.isArray(bulkIds) || bulkIds.length === 0 || !bulkAction) {
      return NextResponse.json({ error: 'bulkIds and bulkAction required' }, { status: 400 });
    }

    if (bulkAction === 'reassign_category' && targetCategoryId) {
      const targetCat = await prisma.productCategory.findUnique({ where: { id: targetCategoryId } });
      if (!targetCat) return NextResponse.json({ error: 'Target category not found' }, { status: 404 });

      await prisma.product.updateMany({
        where: { id: { in: bulkIds } },
        data: {
          categoryId: targetCat.id,
          categorySlug: targetCat.slug,
          division: targetCat.division,
          divisionSlug: targetCat.divisionSlug,
          lastEditorName: user.name,
        },
      });
    } else if (bulkAction === 'trash') {
      await prisma.product.updateMany({
        where: { id: { in: bulkIds } },
        data: { status: 'trash', deletedAt: new Date(), lastEditorName: user.name },
      });
    } else if (bulkAction === 'restore') {
      await prisma.product.updateMany({
        where: { id: { in: bulkIds } },
        data: { status: 'draft', deletedAt: null, lastEditorName: user.name },
      });
    } else if (['published', 'draft', 'archived', 'pending_review'].includes(bulkAction)) {
      await prisma.product.updateMany({
        where: { id: { in: bulkIds } },
        data: {
          status: bulkAction,
          deletedAt: null,
          publishedAt: bulkAction === 'published' ? new Date() : undefined,
          lastEditorName: user.name,
        },
      });
    }

    revalidateSite(['/products']);
    await createAuditLog({
      userId: user.id,
      userName: user.name,
      action: `BULK_PRODUCT_${bulkAction.toUpperCase()}`,
      entityType: 'product',
      details: { count: bulkIds.length, bulkAction },
    });

    return NextResponse.json({ success: true, updatedCount: bulkIds.length });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
