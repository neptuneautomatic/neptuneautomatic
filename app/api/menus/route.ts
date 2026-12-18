import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { authenticateRequest } from '@/lib/auth';
import { createAuditLog } from '@/lib/audit';
import { revalidateSite } from '@/lib/revalidateSite';
import { PRODUCT_CATEGORIES } from '@/data/productsData';
import { ALL_EVENTS } from '@/data/eventsData';

const KNOWN_INTERNAL_PATHS = new Set([
  '/',
  '/products',
  '/clientele',
  '/why-neptune',
  '/leadership',
  '/careers',
  '/blogs',
  '/events',
  '/contact',
  '/privacy-policy',
  '/terms-and-conditions',
]);

async function checkBrokenInternalUrl(url: string): Promise<boolean> {
  if (!url || url.startsWith('http://') || url.startsWith('https://') || url.startsWith('mailto:') || url.startsWith('tel:') || url.startsWith('#')) {
    return false;
  }
  const clean = url.split('?')[0].split('#')[0].replace(/\/+$/, '') || '/';
  if (KNOWN_INTERNAL_PATHS.has(clean)) return false;

  if (PRODUCT_CATEGORIES.some((c) => `/products/${c.categorySlug}` === clean || `/products/${c.divisionSlug}` === clean)) {
    return false;
  }
  if (ALL_EVENTS.some((e) => `/events/${e.slug}` === clean)) return false;

  // Query DB routes
  const slug = clean.replace(/^\//, '').split('/').pop() || '';
  if (clean.startsWith('/p/')) {
    const p = await prisma.page.findUnique({ where: { slug } });
    return !p;
  }
  if (clean.startsWith('/blogs/')) {
    const post = await prisma.post.findUnique({ where: { slug } });
    if (post) return false;
    const cat = await prisma.category.findUnique({ where: { slug } });
    return !cat;
  }
  if (clean.startsWith('/products/')) {
    const parts = clean.replace(/^\/products\//, '').split('/');
    if (parts.length === 1) {
      const cat = await prisma.productCategory.findUnique({ where: { slug: parts[0] } });
      return !cat;
    }
    if (parts.length >= 2) {
      const prod = await prisma.product.findUnique({ where: { slug: parts[1] } });
      return !prod;
    }
  }
  if (clean.startsWith('/events/')) {
    const ev = await prisma.event.findUnique({ where: { slug } });
    return !ev;
  }
  if (clean.startsWith('/author/')) {
    const au = await prisma.authorProfile.findUnique({ where: { slug } });
    return !au;
  }
  const coreOverride = await prisma.page.findUnique({ where: { slug: clean.replace(/^\//, '') } });
  return !coreOverride;
}

export async function GET(request: NextRequest) {
  const user = await authenticateRequest(request);
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const location = searchParams.get('location');
  const slug = searchParams.get('slug');
  const includeCatalog = searchParams.get('catalog') === '1';

  const where: any = {};
  if (location) where.location = location;
  if (slug) where.slug = slug;

  try {
    const menus = await prisma.menu.findMany({
      where,
      orderBy: { createdAt: 'asc' },
      include: {
        items: {
          orderBy: { orderIndex: 'asc' },
          include: {
            page: { select: { id: true, title: true, slug: true } },
            product: { select: { id: true, name: true, slug: true } },
            category: { select: { id: true, name: true, slug: true } },
          },
        },
      },
    });

    const brokenItemIds: string[] = [];
    for (const m of menus) {
      for (const it of m.items) {
        if (await checkBrokenInternalUrl(it.url)) {
          brokenItemIds.push(it.id);
        }
      }
    }

    let linkTargets: any = undefined;
    if (includeCatalog) {
      const [pages, prodCats, products, blogCats, events] = await Promise.all([
        prisma.page.findMany({ where: { deletedAt: null }, select: { id: true, title: true, slug: true }, orderBy: { title: 'asc' } }),
        prisma.productCategory.findMany({ select: { id: true, name: true, slug: true }, orderBy: { orderIndex: 'asc' } }),
        prisma.product.findMany({ where: { deletedAt: null }, select: { id: true, name: true, slug: true, categorySlug: true }, orderBy: { name: 'asc' }, take: 200 }),
        prisma.category.findMany({ select: { id: true, name: true, slug: true }, orderBy: { name: 'asc' } }),
        prisma.event.findMany({ where: { deletedAt: null }, select: { id: true, shortName: true, slug: true }, orderBy: { isoDate: 'desc' } }),
      ]);
      linkTargets = {
        pages: [
          { label: 'Home', url: '/' },
          { label: 'Why Neptune', url: '/why-neptune/' },
          { label: 'Products Portfolio', url: '/products/' },
          { label: 'Clientele', url: '/clientele/' },
          { label: 'Blogs & Insights', url: '/blogs/' },
          { label: 'Events', url: '/events/' },
          { label: 'Contact Us', url: '/contact/' },
          ...pages.map((p) => ({ id: p.id, label: p.title, url: `/p/${p.slug}/` })),
        ],
        productCategories: prodCats.map((c) => ({ id: c.id, label: c.name, url: `/products/${c.slug}/` })),
        products: products.map((p) => ({ id: p.id, label: p.name, url: `/products/${p.categorySlug}/${p.slug}/` })),
        blogCategories: blogCats.map((c) => ({ id: c.id, label: c.name, url: `/blogs/category/${c.slug}/` })),
        events: events.map((e) => ({ id: e.id, label: e.shortName, url: `/events/${e.slug}/` })),
      };
    }

    return NextResponse.json({ menus, brokenItemIds, linkTargets });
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
    const { action, menuId, name, slug, location, label, url, target = '_self', itemType = 'custom', icon, parentId, isMegaMenu = false, orderIndex = 0 } = body;

    if (action === 'add_item') {
      if (!menuId || !label || !url) {
        return NextResponse.json({ error: 'menuId, label, and url are required' }, { status: 400 });
      }

      const item = await prisma.menuItem.create({
        data: {
          menuId,
          parentId: parentId || null,
          label,
          url,
          itemType,
          target,
          icon: icon || null,
          isMegaMenu: Boolean(isMegaMenu),
          orderIndex,
        },
      });

      const isBroken = await checkBrokenInternalUrl(url);
      revalidateSite();
      return NextResponse.json({ success: true, item, isBroken });
    }

    if (!name || !slug) {
      return NextResponse.json({ error: 'Menu name and slug are required' }, { status: 400 });
    }

    const cleanSlug = slug.toLowerCase().replace(/[^a-z0-9_]+/g, '_');
    const existing = await prisma.menu.findUnique({ where: { slug: cleanSlug } });
    if (existing) {
      return NextResponse.json({ error: `Menu slug "${cleanSlug}" already exists.` }, { status: 409 });
    }

    const menu = await prisma.menu.create({
      data: {
        name,
        slug: cleanSlug,
        location: location || cleanSlug,
      },
      include: { items: true },
    });

    await createAuditLog({
      userId: user.id,
      userName: user.name,
      action: 'CREATE_MENU',
      entityType: 'menu',
      entityId: menu.id,
      details: { name: menu.name, slug: menu.slug },
    });

    revalidateSite();
    return NextResponse.json({ success: true, menu });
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
    const menuId = body.menuId || body.id;
    const { name, location, items } = body;

    if (menuId) {
      if (name || location) {
        await prisma.menu.update({
          where: { id: menuId },
          data: {
            ...(name ? { name } : {}),
            ...(location ? { location } : {}),
          },
        });
      }

      if (Array.isArray(items)) {
        await prisma.menuItem.deleteMany({ where: { menuId } });

        // Track client tempId -> DB id map so parentId nesting persists cleanly!
        const idMap = new Map<string, string>();
        const createdList: any[] = [];

        // First pass: create items without parentId resolution if top-level or unordered
        for (let i = 0; i < items.length; i++) {
          const itm = items[i];
          const itemLabel = String(itm.label || itm.title || 'Link').trim();
          const itemUrl = String(itm.url || '/').trim();
          const itemTarget = String(itm.target || '_self').trim();
          const itemType = String(itm.itemType || 'custom').trim();

          const created = await prisma.menuItem.create({
            data: {
              menuId,
              label: itemLabel,
              url: itemUrl,
              itemType,
              target: itemTarget,
              icon: itm.icon || null,
              isMegaMenu: Boolean(itm.isMegaMenu),
              megaConfigJson: itm.megaConfig ? JSON.stringify(itm.megaConfig) : itm.megaConfigJson || null,
              orderIndex: i,
            },
          });

          if (itm.id) idMap.set(itm.id, created.id);
          if (itm.tempId) idMap.set(itm.tempId, created.id);
          createdList.push({ source: itm, created });
        }

        // Second pass: resolve nested parentIds cleanly
        for (const pair of createdList) {
          const rawParent = pair.source.parentId;
          if (rawParent && idMap.has(rawParent) && idMap.get(rawParent) !== pair.created.id) {
            await prisma.menuItem.update({
              where: { id: pair.created.id },
              data: { parentId: idMap.get(rawParent)! },
            });
          }
        }

        await createAuditLog({
          userId: user.id,
          userName: user.name,
          action: 'UPDATE_MENU',
          entityType: 'menu',
          entityId: menuId,
          details: { name, itemCount: items.length },
        });

        const refreshedMenu = await prisma.menu.findUnique({
          where: { id: menuId },
          include: { items: { orderBy: { orderIndex: 'asc' } } },
        });

        const brokenWarnings: string[] = [];
        for (const it of refreshedMenu?.items || []) {
          if (await checkBrokenInternalUrl(it.url)) {
            brokenWarnings.push(`${it.label} (${it.url})`);
          }
        }

        revalidateSite();
        return NextResponse.json({
          success: true,
          message: 'Menu structure saved and synchronized with live website.',
          menu: refreshedMenu,
          brokenWarnings,
        });
      }

      return NextResponse.json({ success: true, message: 'Menu updated successfully' });
    }

    return NextResponse.json({ error: 'menuId required' }, { status: 400 });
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
    const itemId = searchParams.get('itemId');
    const menuId = searchParams.get('menuId');

    if (itemId) {
      await prisma.menuItem.delete({ where: { id: itemId } });
      revalidateSite();
      return NextResponse.json({ success: true, message: 'Menu item deleted' });
    }

    if (menuId) {
      const m = await prisma.menu.findUnique({ where: { id: menuId } });
      if (m?.isSystem) {
        return NextResponse.json({ error: 'System menus cannot be deleted.' }, { status: 400 });
      }
      await prisma.menu.delete({ where: { id: menuId } });
      revalidateSite();
      return NextResponse.json({ success: true, message: 'Menu deleted' });
    }

    return NextResponse.json({ error: 'itemId or menuId required' }, { status: 400 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
