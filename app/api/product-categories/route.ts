import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { authenticateRequest } from '@/lib/auth';
import { createAuditLog } from '@/lib/audit';
import { revalidateSite } from '@/lib/revalidateSite';

export async function GET(request: NextRequest) {
  const user = await authenticateRequest(request);
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const categories = await prisma.productCategory.findMany({
      orderBy: [{ orderIndex: 'asc' }, { name: 'asc' }],
      include: {
        parent: { select: { id: true, name: true, slug: true } },
        _count: { select: { products: true } },
      },
    });

    const parsed = categories.map((c) => ({
      ...c,
      highlights: c.highlightsJson ? JSON.parse(c.highlightsJson) : [],
      overviewSpecs: c.overviewSpecsJson ? JSON.parse(c.overviewSpecsJson) : [],
      productCount: c._count.products,
    }));

    return NextResponse.json({ categories: parsed });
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

    // Bulk product reassignment or reordering (Module 3.3)
    if (body.action === 'reorder' && Array.isArray(body.orderIds)) {
      for (let i = 0; i < body.orderIds.length; i++) {
        await prisma.productCategory.update({
          where: { id: body.orderIds[i] },
          data: { orderIndex: i },
        });
      }
      revalidateSite(['/products']);
      return NextResponse.json({ success: true });
    }

    if (body.action === 'reassign_products' && Array.isArray(body.productIds) && body.targetCategoryId) {
      const targetCat = await prisma.productCategory.findUnique({ where: { id: body.targetCategoryId } });
      if (!targetCat) return NextResponse.json({ error: 'Target category not found' }, { status: 404 });

      await prisma.product.updateMany({
        where: { id: { in: body.productIds } },
        data: {
          categoryId: targetCat.id,
          categorySlug: targetCat.slug,
          division: targetCat.division,
          divisionSlug: targetCat.divisionSlug,
        },
      });
      revalidateSite(['/products', `/products/${targetCat.slug}`]);
      return NextResponse.json({ success: true, movedCount: body.productIds.length });
    }

    const {
      name,
      slug,
      division = 'Access Automation',
      divisionSlug = 'access-automation',
      parentId,
      title = '',
      h1 = '',
      tagline = '',
      description = '',
      heroImage = '',
      bannerImage = '',
      highlights = [],
      overviewSpecs = [],
    } = body;

    if (!name) {
      return NextResponse.json({ error: 'Category name is required' }, { status: 400 });
    }

    const finalSlug = (slug || name)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');

    const existing = await prisma.productCategory.findUnique({ where: { slug: finalSlug } });
    if (existing) {
      return NextResponse.json({ error: 'Category slug already exists' }, { status: 400 });
    }

    const maxOrder = await prisma.productCategory.count();

    const category = await prisma.productCategory.create({
      data: {
        name,
        slug: finalSlug,
        division,
        divisionSlug,
        parentId: parentId || null,
        title: title || `${name} - Neptune Automatic`,
        h1: h1 || name,
        tagline,
        description,
        heroImage,
        bannerImage: bannerImage || heroImage || null,
        highlightsJson: JSON.stringify(highlights),
        overviewSpecsJson: JSON.stringify(overviewSpecs),
        orderIndex: maxOrder,
      },
    });

    if (body.seo) {
      await prisma.seoMetadata.upsert({
        where: {
          entityType_entitySlug: { entityType: 'product_category', entitySlug: category.slug },
        },
        update: {
          entityId: category.id,
          title: body.seo.title || category.title || `${category.name} - Neptune Automatic`,
          description: body.seo.description || category.description || '',
          focusKeyword: body.seo.focusKeyword || '',
          canonicalUrl: body.seo.canonicalUrl || `/products/${category.slug}/`,
          robotsIndex: body.seo.robotsIndex !== false,
          robotsFollow: body.seo.robotsFollow !== false,
          schemaType: body.seo.schemaType || 'BreadcrumbList',
          schemaJson: body.seo.schemaJson || null,
        },
        create: {
          entityType: 'product_category',
          entityId: category.id,
          entitySlug: category.slug,
          title: body.seo.title || category.title || `${category.name} - Neptune Automatic`,
          description: body.seo.description || category.description || '',
          focusKeyword: body.seo.focusKeyword || '',
          canonicalUrl: body.seo.canonicalUrl || `/products/${category.slug}/`,
          robotsIndex: body.seo.robotsIndex !== false,
          robotsFollow: body.seo.robotsFollow !== false,
          schemaType: body.seo.schemaType || 'BreadcrumbList',
          schemaJson: body.seo.schemaJson || null,
        },
      });
    }

    await createAuditLog({
      userId: user.id,
      userName: user.name,
      action: 'CREATE_PRODUCT_CATEGORY',
      entityType: 'product_category',
      entityId: category.id,
      details: { name: category.name, slug: category.slug },
    });

    revalidateSite([`/products/${category.slug}`]);
    return NextResponse.json({ success: true, category });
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
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    const body = await request.json();
    const targetId = id || body.id;

    if (!targetId) {
      return NextResponse.json({ error: 'Category ID is required' }, { status: 400 });
    }

    const {
      name,
      slug,
      division,
      divisionSlug,
      parentId,
      title,
      h1,
      tagline,
      description,
      heroImage,
      bannerImage,
      highlights,
      overviewSpecs,
      orderIndex,
      seo,
    } = body;

    const existing = await prisma.productCategory.findUnique({ where: { id: targetId } });
    if (!existing) {
      return NextResponse.json({ error: 'Category not found' }, { status: 404 });
    }

    let finalSlug = existing.slug;
    if (slug && slug !== existing.slug) {
      const normalized = slug
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '');
      const slugCheck = await prisma.productCategory.findUnique({ where: { slug: normalized } });
      if (slugCheck && slugCheck.id !== targetId) {
        return NextResponse.json({ error: 'Slug already in use' }, { status: 400 });
      }
      finalSlug = normalized;
    }

    const slugHistory: string[] = existing.slugHistoryJson ? JSON.parse(existing.slugHistoryJson) : [];
    if (finalSlug !== existing.slug && !slugHistory.includes(existing.slug)) {
      slugHistory.push(existing.slug);
    }

    const category = await prisma.productCategory.update({
      where: { id: targetId },
      data: {
        name: name !== undefined ? name : existing.name,
        slug: finalSlug,
        division: division !== undefined ? division : existing.division,
        divisionSlug: divisionSlug !== undefined ? divisionSlug : existing.divisionSlug,
        parentId: parentId !== undefined ? parentId || null : existing.parentId,
        title: title !== undefined ? title : existing.title,
        h1: h1 !== undefined ? h1 : existing.h1,
        tagline: tagline !== undefined ? tagline : existing.tagline,
        description: description !== undefined ? description : existing.description,
        heroImage: heroImage !== undefined ? heroImage : existing.heroImage,
        bannerImage: bannerImage !== undefined ? bannerImage : existing.bannerImage,
        highlightsJson: highlights !== undefined ? JSON.stringify(highlights) : existing.highlightsJson,
        overviewSpecsJson: overviewSpecs !== undefined ? JSON.stringify(overviewSpecs) : existing.overviewSpecsJson,
        slugHistoryJson: JSON.stringify(slugHistory),
        orderIndex: orderIndex !== undefined ? Number(orderIndex) : existing.orderIndex,
      },
    });

    // Safe category slug change: update products' categorySlug AND create 301 redirect for category + products
    if (finalSlug !== existing.slug) {
      const childProducts = await prisma.product.findMany({
        where: { categoryId: existing.id },
        select: { id: true, slug: true },
      });

      await prisma.product.updateMany({
        where: { categoryId: existing.id },
        data: { categorySlug: finalSlug },
      });

      await prisma.redirect.upsert({
        where: { sourceUrl: `/products/${existing.slug}` },
        update: { targetUrl: `/products/${finalSlug}`, statusCode: 301, isActive: true },
        create: { sourceUrl: `/products/${existing.slug}`, targetUrl: `/products/${finalSlug}`, statusCode: 301, isActive: true },
      });

      for (const p of childProducts) {
        await prisma.redirect.upsert({
          where: { sourceUrl: `/products/${existing.slug}/${p.slug}` },
          update: { targetUrl: `/products/${finalSlug}/${p.slug}`, statusCode: 301, isActive: true },
          create: { sourceUrl: `/products/${existing.slug}/${p.slug}`, targetUrl: `/products/${finalSlug}/${p.slug}`, statusCode: 301, isActive: true },
        });
      }
    }

    if (seo) {
      await prisma.seoMetadata.upsert({
        where: {
          entityType_entitySlug: { entityType: 'product_category', entitySlug: category.slug },
        },
        update: {
          title: seo.title || category.title || `${category.name} - Neptune Automatic`,
          description: seo.description || category.description || '',
          focusKeyword: seo.focusKeyword || '',
          canonicalUrl: seo.canonicalUrl || `/products/${category.slug}/`,
          robotsIndex: seo.robotsIndex !== false,
          robotsFollow: seo.robotsFollow !== false,
          schemaType: seo.schemaType || 'BreadcrumbList',
          schemaJson: seo.schemaJson || null,
        },
        create: {
          entityType: 'product_category',
          entityId: category.id,
          entitySlug: category.slug,
          title: seo.title || category.title || `${category.name} - Neptune Automatic`,
          description: seo.description || category.description || '',
          focusKeyword: seo.focusKeyword || '',
          canonicalUrl: seo.canonicalUrl || `/products/${category.slug}/`,
          robotsIndex: seo.robotsIndex !== false,
          robotsFollow: seo.robotsFollow !== false,
          schemaType: seo.schemaType || 'BreadcrumbList',
          schemaJson: seo.schemaJson || null,
        },
      });
    }

    await createAuditLog({
      userId: user.id,
      userName: user.name,
      action: 'UPDATE_PRODUCT_CATEGORY',
      entityType: 'product_category',
      entityId: category.id,
      details: { name: category.name, slug: category.slug, previousSlug: existing.slug },
    });

    revalidateSite([`/products/${category.slug}`, `/products/${existing.slug}`]);
    return NextResponse.json({ success: true, category });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  const user = await authenticateRequest(request);
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    if (!id) return NextResponse.json({ error: 'Category ID is required' }, { status: 400 });

    const assignedCount = await prisma.product.count({ where: { categoryId: id } });
    if (assignedCount > 0) {
      return NextResponse.json(
        { error: `Cannot delete: ${assignedCount} product(s) are assigned to this category. Reassign them first.` },
        { status: 409 }
      );
    }

    await prisma.productCategory.delete({ where: { id } });
    revalidateSite();
    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
