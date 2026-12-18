import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { ALL_BLOG_POSTS } from '@/data/blogsData';
import { fetchAllMergedCategoriesFromDb } from '@/lib/products/dbCategoryMapper';
import { fetchAllMergedEventsFromDb } from '@/lib/events/dbEventMapper';
import { getDbClients } from '@/lib/clients/getDbClients';

export const dynamic = 'force-dynamic';

/**
 * Public read endpoint supplying live website records to Visual Builder dynamic widgets
 * (Posts Grids, Product Grids, Event Listings, Logo Carousels, Search Bar, Nav Menus).
 * Returns ONLY public, published non-sensitive records.
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const kind = searchParams.get('kind') || 'summary';
    const categorySlug = searchParams.get('category') || 'all';
    const limit = Math.min(24, Math.max(1, parseInt(searchParams.get('limit') || '6', 10)));

    if (kind === 'posts') {
      const dbPosts = await prisma.post.findMany({
        where: { status: 'published', deletedAt: null },
        orderBy: { publishedAt: 'desc' },
        take: limit,
        include: { categories: { include: { category: true } } },
      });

      const merged = dbPosts.length > 0
        ? dbPosts.map((p) => ({
            slug: p.slug,
            title: p.title,
            excerpt: p.excerpt || '',
            image: p.featuredImage || '/assets/images/blog/blog-1.jpg',
            category: p.categories[0]?.category?.name || 'Access Automation',
            author: p.authorName || 'Neptune Editorial',
            date: p.publishedAt ? new Date(p.publishedAt).toLocaleDateString() : '',
          }))
        : ALL_BLOG_POSTS.slice(0, limit).map((p) => ({
            slug: p.slug,
            title: p.title,
            excerpt: p.excerpt,
            image: p.image,
            category: p.category,
            author: p.author,
            date: p.date,
          }));

      return NextResponse.json({ posts: merged });
    }

    if (kind === 'blog_categories') {
      const cats = await prisma.category.findMany({
        where: { type: 'blog' },
        include: { _count: { select: { posts: true } } },
        orderBy: { name: 'asc' },
      });
      return NextResponse.json({ categories: cats });
    }

    if (kind === 'products') {
      const cats = await fetchAllMergedCategoriesFromDb();
      const targetCats = categorySlug !== 'all' ? cats.filter((c) => c.categorySlug === categorySlug) : cats;
      const flattened = targetCats.flatMap((c) =>
        c.products.map((p) => ({
          slug: p.slug,
          name: p.name,
          modelCode: p.modelCode,
          categorySlug: c.categorySlug,
          categoryName: c.categoryName,
          shortDesc: p.shortDesc,
          image: p.images?.[0] || c.heroImage,
          specs: (p.specs || []).slice(0, 4),
          features: (p.features || []).slice(0, 3),
        }))
      );
      return NextResponse.json({ products: flattened.slice(0, limit) });
    }

    if (kind === 'events') {
      const events = await fetchAllMergedEventsFromDb(false);
      return NextResponse.json({ events: events.slice(0, limit) });
    }

    if (kind === 'clients') {
      const clients = await getDbClients();
      return NextResponse.json({ clients: clients.slice(0, limit) });
    }

    if (kind === 'menu') {
      const slug = searchParams.get('slug') || 'primary_header';
      const menu = await prisma.menu.findUnique({
        where: { slug },
        include: { items: { orderBy: { orderIndex: 'asc' } } },
      });
      return NextResponse.json({ items: menu?.items || [] });
    }

    const q = (searchParams.get('q') || '').trim().toLowerCase();
    if (kind === 'search' && q) {
      const [cats, events, posts] = await Promise.all([
        fetchAllMergedCategoriesFromDb(),
        fetchAllMergedEventsFromDb(false),
        prisma.post.findMany({ where: { status: 'published', deletedAt: null }, select: { slug: true, title: true } }),
      ]);
      const results: { label: string; type: string; url: string }[] = [];
      for (const c of cats) {
        for (const p of c.products) {
          if (p.name.toLowerCase().includes(q) || (p.modelCode || '').toLowerCase().includes(q)) {
            results.push({ label: p.name, type: 'Product', url: `/products/${c.categorySlug}/${p.slug}/` });
          }
        }
      }
      for (const e of events) {
        if (e.shortName.toLowerCase().includes(q) || e.title.toLowerCase().includes(q)) {
          results.push({ label: e.shortName, type: 'Event', url: `/events/${e.slug}/` });
        }
      }
      for (const b of posts) {
        if (b.title.toLowerCase().includes(q)) {
          results.push({ label: b.title, type: 'Blog', url: `/blogs/${b.slug}/` });
        }
      }
      return NextResponse.json({ results: results.slice(0, 12) });
    }

    return NextResponse.json({ ok: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
