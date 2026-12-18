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

  const { searchParams } = new URL(request.url);
  const type = searchParams.get('type') || '';

  const where: any = {};
  if (type) where.type = type;

  try {
    const categories = await prisma.category.findMany({
      where,
      orderBy: { orderIndex: 'asc' },
      include: {
        _count: { select: { posts: true } },
      },
    });

    return NextResponse.json({ categories });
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
    const { name, slug, type = 'blog', description = '' } = body;

    if (!name) {
      return NextResponse.json({ error: 'Category name is required' }, { status: 400 });
    }

    const finalSlug = (slug || name)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');

    const existing = await prisma.category.findUnique({ where: { slug: finalSlug } });
    if (existing) {
      return NextResponse.json({ error: 'Slug already in use' }, { status: 400 });
    }

    const category = await prisma.category.create({
      data: {
        name,
        slug: finalSlug,
        type,
        description,
      },
    });

    if (body.seo) {
      await prisma.seoMetadata.upsert({
        where: {
          entityType_entitySlug: {
            entityType: 'blog_category',
            entitySlug: category.slug,
          },
        },
        update: {
          title: body.seo.title || category.name,
          description: body.seo.description || category.description || '',
          focusKeyword: body.seo.focusKeyword || '',
          canonicalUrl: body.seo.canonicalUrl || `https://www.neptuneautomatic.com/blog/category/${category.slug}/`,
          robotsIndex: body.seo.robotsIndex !== false,
          robotsFollow: body.seo.robotsFollow !== false,
          schemaType: body.seo.schemaType || 'BreadcrumbList',
          schemaJson: body.seo.schemaJson || null,
        },
        create: {
          entityType: 'blog_category',
          entityId: category.id,
          entitySlug: category.slug,
          title: body.seo.title || category.name,
          description: body.seo.description || category.description || '',
          focusKeyword: body.seo.focusKeyword || '',
          canonicalUrl: body.seo.canonicalUrl || `https://www.neptuneautomatic.com/blog/category/${category.slug}/`,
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
      action: 'CREATE_CATEGORY',
      entityType: 'category',
      entityId: category.id,
      details: { name: category.name, slug: category.slug },
    });

    revalidateSite();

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

    const { name, slug, description, type, seo } = body;

    const existing = await prisma.category.findUnique({ where: { id: targetId } });
    if (!existing) {
      return NextResponse.json({ error: 'Category not found' }, { status: 404 });
    }

    let finalSlug = existing.slug;
    if (slug && slug !== existing.slug) {
      const slugCheck = await prisma.category.findUnique({ where: { slug } });
      if (slugCheck && slugCheck.id !== targetId) {
        return NextResponse.json({ error: 'Slug already in use' }, { status: 400 });
      }
      finalSlug = slug;
    }

    const category = await prisma.category.update({
      where: { id: targetId },
      data: {
        name: name !== undefined ? name : existing.name,
        slug: finalSlug,
        description: description !== undefined ? description : existing.description,
        type: type !== undefined ? type : existing.type,
      },
    });

    if (seo) {
      await prisma.seoMetadata.upsert({
        where: {
          entityType_entitySlug: {
            entityType: 'blog_category',
            entitySlug: category.slug,
          },
        },
        update: {
          title: seo.title || category.name,
          description: seo.description || category.description || '',
          focusKeyword: seo.focusKeyword || '',
          canonicalUrl: seo.canonicalUrl || `https://www.neptuneautomatic.com/blog/category/${category.slug}/`,
          robotsIndex: seo.robotsIndex !== false,
          robotsFollow: seo.robotsFollow !== false,
          schemaType: seo.schemaType || 'BreadcrumbList',
          schemaJson: seo.schemaJson || null,
        },
        create: {
          entityType: 'blog_category',
          entityId: category.id,
          entitySlug: category.slug,
          title: seo.title || category.name,
          description: seo.description || category.description || '',
          focusKeyword: seo.focusKeyword || '',
          canonicalUrl: seo.canonicalUrl || `https://www.neptuneautomatic.com/blog/category/${category.slug}/`,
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
      action: 'UPDATE_CATEGORY',
      entityType: 'category',
      entityId: category.id,
      details: { name: category.name, slug: category.slug },
    });

    revalidateSite();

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

    await prisma.category.delete({ where: { id } });
    revalidateSite();
    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
