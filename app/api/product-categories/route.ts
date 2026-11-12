import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { authenticateRequest } from '@/lib/auth';
import { createAuditLog } from '@/lib/audit';

export async function GET(request: NextRequest) {
  try {
    const categories = await prisma.productCategory.findMany({
      orderBy: { orderIndex: 'asc' },
      include: {
        _count: {
          select: { products: true },
        },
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
    const {
      name,
      slug,
      division = 'Access Automation',
      divisionSlug = 'access-automation',
      title = '',
      h1 = '',
      tagline = '',
      description = '',
      heroImage = '',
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

    const category = await prisma.productCategory.create({
      data: {
        name,
        slug: finalSlug,
        division,
        divisionSlug,
        title: title || `${name} - Neptune Automatic`,
        h1: h1 || name,
        tagline,
        description,
        heroImage,
        highlightsJson: JSON.stringify(highlights),
        overviewSpecsJson: JSON.stringify(overviewSpecs),
      },
    });

    if (body.seo) {
      await prisma.seoMetadata.upsert({
        where: {
          entityType_entitySlug: {
            entityType: 'product_category',
            entitySlug: category.slug,
          },
        },
        update: {
          title: body.seo.title || category.title || `${category.name} - Neptune Automatic`,
          description: body.seo.description || category.description || '',
          focusKeyword: body.seo.focusKeyword || '',
          canonicalUrl: body.seo.canonicalUrl || `https://www.neptuneautomatic.com/products/${category.slug}/`,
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
          canonicalUrl: body.seo.canonicalUrl || `https://www.neptuneautomatic.com/products/${category.slug}/`,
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
      title,
      h1,
      tagline,
      description,
      heroImage,
      highlights,
      overviewSpecs,
      seo,
    } = body;

    const existing = await prisma.productCategory.findUnique({ where: { id: targetId } });
    if (!existing) {
      return NextResponse.json({ error: 'Category not found' }, { status: 404 });
    }

    let finalSlug = existing.slug;
    if (slug && slug !== existing.slug) {
      const slugCheck = await prisma.productCategory.findUnique({ where: { slug } });
      if (slugCheck && slugCheck.id !== targetId) {
        return NextResponse.json({ error: 'Slug already in use' }, { status: 400 });
      }
      finalSlug = slug;
    }

    const category = await prisma.productCategory.update({
      where: { id: targetId },
      data: {
        name: name !== undefined ? name : existing.name,
        slug: finalSlug,
        division: division !== undefined ? division : existing.division,
        divisionSlug: divisionSlug !== undefined ? divisionSlug : existing.divisionSlug,
        title: title !== undefined ? title : existing.title,
        h1: h1 !== undefined ? h1 : existing.h1,
        tagline: tagline !== undefined ? tagline : existing.tagline,
        description: description !== undefined ? description : existing.description,
        heroImage: heroImage !== undefined ? heroImage : existing.heroImage,
        highlightsJson: highlights !== undefined ? JSON.stringify(highlights) : existing.highlightsJson,
        overviewSpecsJson: overviewSpecs !== undefined ? JSON.stringify(overviewSpecs) : existing.overviewSpecsJson,
      },
    });

    if (seo) {
      await prisma.seoMetadata.upsert({
        where: {
          entityType_entitySlug: {
            entityType: 'product_category',
            entitySlug: category.slug,
          },
        },
        update: {
          title: seo.title || category.title || `${category.name} - Neptune Automatic`,
          description: seo.description || category.description || '',
          focusKeyword: seo.focusKeyword || '',
          canonicalUrl: seo.canonicalUrl || `https://www.neptuneautomatic.com/products/${category.slug}/`,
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
          canonicalUrl: seo.canonicalUrl || `https://www.neptuneautomatic.com/products/${category.slug}/`,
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
      details: { name: category.name, slug: category.slug },
    });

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

    await prisma.productCategory.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
