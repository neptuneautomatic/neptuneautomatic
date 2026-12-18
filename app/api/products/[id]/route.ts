import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { authenticateRequest } from '@/lib/auth';
import { createAuditLog } from '@/lib/audit';
import { revalidateSite } from '@/lib/revalidateSite';

function safeParse<T>(raw: string | null | undefined, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  const user = await authenticateRequest(request);
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const product = await prisma.product.findFirst({
      where: { OR: [{ id: params.id }, { slug: params.id }] },
      include: { category: true },
    });

    if (!product) {
      return NextResponse.json({ error: 'Product not found' }, { status: 404 });
    }

    const [seo, revisions] = await Promise.all([
      prisma.seoMetadata.findUnique({
        where: { entityType_entitySlug: { entityType: 'product', entitySlug: product.slug } },
      }),
      prisma.systemRevision.findMany({
        where: { entityType: 'product', entityId: product.id },
        orderBy: { revisionNumber: 'desc' },
        take: 15,
      }),
    ]);

    const parsed = {
      ...product,
      features: safeParse<string[]>(product.featuresJson, []),
      specs: safeParse<{ key: string; value: string }[]>(product.specsJson, []),
      fastFacts: safeParse<{ label: string; value: string }[]>(product.fastFactsJson, []),
      images: safeParse<string[]>(product.imagesJson, []),
      benefits: safeParse<string[]>(product.benefitsJson, []),
      applications: safeParse<string[]>(product.applicationsJson, []),
      downloads: safeParse<any[]>(product.downloadsJson, []),
      relatedProducts: safeParse<string[]>(product.relatedProductsJson, []),
      relatedCategories: safeParse<string[]>(product.relatedCategoriesJson, []),
      enquiryConfig: safeParse<any>(product.enquiryConfigJson, {}),
      faqs: safeParse<any[]>(product.faqsJson, []),
      customFields: safeParse<Record<string, any>>(product.customFieldsJson, {}),
    };

    return NextResponse.json({ product: parsed, seo, revisions });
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
      name,
      slug,
      modelCode,
      division,
      divisionSlug,
      tagline,
      shortDesc,
      description,
      features,
      specs,
      fastFacts,
      images,
      brochureUrl,
      datasheetUrl,
      benefits,
      applications,
      operatingInfo,
      downloads,
      relatedProducts,
      relatedCategories,
      enquiryConfig,
      faqs,
      contentJson,
      customFields,
      status,
      scheduledAt,
      featured,
      seo,
    } = body;

    const existing = await prisma.product.findUnique({ where: { id: params.id } });
    if (!existing) {
      return NextResponse.json({ error: 'Product not found' }, { status: 404 });
    }

    const revCount = await prisma.systemRevision.count({
      where: { entityType: 'product', entityId: existing.id },
    });
    await prisma.systemRevision.create({
      data: {
        entityType: 'product',
        entityId: existing.id,
        title: existing.name,
        changeSummary: `Edited product "${existing.name}"`,
        previousJson: JSON.stringify(existing),
        newJson: JSON.stringify(body),
        authorId: user.id,
        authorName: user.name,
        revisionNumber: revCount + 1,
      },
    });

    let finalSlug = existing.slug;
    if (slug && slug !== existing.slug) {
      const slugCheck = await prisma.product.findUnique({ where: { slug } });
      if (slugCheck && slugCheck.id !== existing.id) {
        return NextResponse.json({ error: 'Slug is already in use by another product' }, { status: 400 });
      }
      finalSlug = slug;
    }

    let targetCategoryId = body.categoryId !== undefined ? body.categoryId : existing.categoryId;
    let targetCategorySlug = body.categorySlug !== undefined ? body.categorySlug : existing.categorySlug;

    if (body.categoryId && body.categoryId !== existing.categoryId && !body.categorySlug) {
      const cat = await prisma.productCategory.findUnique({ where: { id: body.categoryId } });
      if (cat) targetCategorySlug = cat.slug;
    } else if (body.categorySlug && body.categorySlug !== existing.categorySlug && !body.categoryId) {
      const cat = await prisma.productCategory.findUnique({ where: { slug: body.categorySlug } });
      targetCategoryId = cat?.id || null;
    }

    const finalModelCode = modelCode !== undefined ? modelCode : body.modelNumber !== undefined ? body.modelNumber : existing.modelCode;
    const finalFeatured = featured !== undefined ? featured : body.isFeatured !== undefined ? body.isFeatured : existing.featured;
    const finalImages = images !== undefined ? images : body.image !== undefined ? [body.image] : undefined;
    let finalSpecs = specs;
    if (finalSpecs === undefined && body.specifications) {
      finalSpecs = Object.entries(body.specifications).map(([key, value]) => ({
        key,
        value: String(value),
      }));
    }

    const updated = await prisma.product.update({
      where: { id: existing.id },
      data: {
        name: name !== undefined ? name : existing.name,
        slug: finalSlug,
        modelCode: finalModelCode,
        division: division !== undefined ? division : existing.division,
        divisionSlug: divisionSlug !== undefined ? divisionSlug : existing.divisionSlug,
        categorySlug: targetCategorySlug,
        categoryId: targetCategoryId,
        tagline: tagline !== undefined ? tagline : existing.tagline,
        shortDesc: shortDesc !== undefined ? shortDesc : existing.shortDesc,
        description: description !== undefined ? description : existing.description,
        featuresJson: features !== undefined ? JSON.stringify(features) : existing.featuresJson,
        specsJson: finalSpecs !== undefined ? JSON.stringify(finalSpecs) : existing.specsJson,
        fastFactsJson: fastFacts !== undefined ? JSON.stringify(fastFacts) : existing.fastFactsJson,
        imagesJson: finalImages !== undefined ? JSON.stringify(finalImages) : existing.imagesJson,
        brochureUrl: brochureUrl !== undefined ? brochureUrl : existing.brochureUrl,
        datasheetUrl: datasheetUrl !== undefined ? datasheetUrl : existing.datasheetUrl,
        benefitsJson: benefits !== undefined ? JSON.stringify(benefits) : existing.benefitsJson,
        applicationsJson: applications !== undefined ? JSON.stringify(applications) : existing.applicationsJson,
        operatingInfo: operatingInfo !== undefined ? operatingInfo : existing.operatingInfo,
        downloadsJson: downloads !== undefined ? JSON.stringify(downloads) : existing.downloadsJson,
        relatedProductsJson: relatedProducts !== undefined ? JSON.stringify(relatedProducts) : existing.relatedProductsJson,
        relatedCategoriesJson: relatedCategories !== undefined ? JSON.stringify(relatedCategories) : existing.relatedCategoriesJson,
        enquiryConfigJson: enquiryConfig !== undefined ? JSON.stringify(enquiryConfig) : existing.enquiryConfigJson,
        faqsJson: faqs !== undefined ? JSON.stringify(faqs) : existing.faqsJson,
        contentJson:
          contentJson !== undefined
            ? typeof contentJson === 'string'
              ? contentJson
              : JSON.stringify(contentJson)
            : existing.contentJson,
        customFieldsJson: customFields !== undefined ? JSON.stringify(customFields) : existing.customFieldsJson,
        status: status !== undefined ? status : existing.status,
        scheduledAt:
          status === 'scheduled' && scheduledAt
            ? new Date(scheduledAt)
            : status && status !== 'scheduled'
              ? null
              : existing.scheduledAt,
        publishedAt:
          status === 'published' && existing.status !== 'published'
            ? new Date()
            : existing.publishedAt,
        deletedAt: status === 'trash' ? new Date() : status ? null : existing.deletedAt,
        featured: finalFeatured,
        lastEditorName: user.name,
      },
    });

    // If URL slug or category changed cleanly, create 301 redirect preserving SEO equity
    const oldPath = `/products/${existing.categorySlug}/${existing.slug}`;
    const newPath = `/products/${updated.categorySlug}/${updated.slug}`;
    if (oldPath !== newPath) {
      await prisma.redirect.upsert({
        where: { sourceUrl: oldPath },
        update: { targetUrl: newPath, statusCode: 301, isActive: true },
        create: { sourceUrl: oldPath, targetUrl: newPath, statusCode: 301, isActive: true },
      });
    }

    if (seo) {
      const parsedImages = safeParse<string[]>(updated.imagesJson, []);
      await prisma.seoMetadata.upsert({
        where: {
          entityType_entitySlug: { entityType: 'product', entitySlug: updated.slug },
        },
        update: {
          title: seo.title || `${updated.name} - Neptune Automatic`,
          description: seo.description || updated.shortDesc || '',
          focusKeyword: seo.focusKeyword || '',
          canonicalUrl: seo.canonicalUrl || `/products/${updated.categorySlug}/${updated.slug}/`,
          robotsIndex: seo.robotsIndex !== false,
          robotsFollow: seo.robotsFollow !== false,
          ogTitle: seo.ogTitle || updated.name,
          ogDescription: seo.ogDescription || updated.shortDesc || '',
          ogImage: parsedImages[0] || '/assets/images/logo.png',
          schemaType: seo.schemaType || 'Product',
          schemaJson: seo.schemaJson || null,
        },
        create: {
          entityType: 'product',
          entityId: updated.id,
          entitySlug: updated.slug,
          title: seo.title || `${updated.name} - Neptune Automatic`,
          description: seo.description || updated.shortDesc || '',
          focusKeyword: seo.focusKeyword || '',
          canonicalUrl: seo.canonicalUrl || `/products/${updated.categorySlug}/${updated.slug}/`,
          robotsIndex: seo.robotsIndex !== false,
          robotsFollow: seo.robotsFollow !== false,
          ogTitle: seo.ogTitle || updated.name,
          ogDescription: seo.ogDescription || updated.shortDesc || '',
          ogImage: parsedImages[0] || '/assets/images/logo.png',
          schemaType: seo.schemaType || 'Product',
          schemaJson: seo.schemaJson || null,
        },
      });
    }

    await createAuditLog({
      userId: user.id,
      userName: user.name,
      action: 'UPDATE_PRODUCT',
      entityType: 'product',
      entityId: updated.id,
      details: { name: updated.name, slug: updated.slug, status: updated.status },
    });

    revalidateSite([
      `/products/${updated.categorySlug}`,
      `/products/${updated.categorySlug}/${updated.slug}`,
      oldPath,
    ]);

    return NextResponse.json({ success: true, product: updated });
  } catch (error: any) {
    console.error('Update product error:', error);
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

    const product = await prisma.product.findUnique({ where: { id: params.id } });
    if (!product) {
      return NextResponse.json({ error: 'Product not found' }, { status: 404 });
    }

    if (permanent) {
      await prisma.product.delete({ where: { id: params.id } });
    } else {
      await prisma.product.update({
        where: { id: params.id },
        data: { status: 'trash', deletedAt: new Date(), lastEditorName: user.name },
      });
    }

    await createAuditLog({
      userId: user.id,
      userName: user.name,
      action: permanent ? 'PERMANENT_DELETE_PRODUCT' : 'TRASH_PRODUCT',
      entityType: 'product',
      entityId: params.id,
      details: { name: product.name, slug: product.slug },
    });

    revalidateSite([
      `/products/${product.categorySlug}`,
      `/products/${product.categorySlug}/${product.slug}`,
    ]);

    return NextResponse.json({
      success: true,
      message: permanent ? 'Product permanently deleted' : 'Product moved to trash',
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
