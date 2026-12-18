import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { authenticateRequest } from '@/lib/auth';
import { isAdminOrSuperAdmin, canManageSystemSettings } from '@/lib/security/roles';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const user = await authenticateRequest(request);
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const q = (new URL(request.url).searchParams.get('q') || '').trim();
    if (!q) {
      return NextResponse.json({ query: '', total: 0, results: [] });
    }

    const [
      pages,
      posts,
      products,
      categories,
      prodCategories,
      events,
      authors,
      comments,
      media,
      forms,
    ] = await Promise.all([
      prisma.page.findMany({
        where: { deletedAt: null, OR: [{ title: { contains: q } }, { slug: { contains: q } }] },
        select: { id: true, title: true, slug: true, status: true },
        take: 6,
      }),
      prisma.post.findMany({
        where: { deletedAt: null, OR: [{ title: { contains: q } }, { slug: { contains: q } }, { authorName: { contains: q } }] },
        select: { id: true, title: true, slug: true, status: true },
        take: 6,
      }),
      prisma.product.findMany({
        where: { deletedAt: null, OR: [{ name: { contains: q } }, { slug: { contains: q } }, { modelCode: { contains: q } }] },
        select: { id: true, name: true, slug: true, modelCode: true, status: true },
        take: 6,
      }),
      prisma.category.findMany({
        where: { OR: [{ name: { contains: q } }, { slug: { contains: q } }] },
        select: { id: true, name: true, slug: true, type: true },
        take: 4,
      }),
      prisma.productCategory.findMany({
        where: { OR: [{ name: { contains: q } }, { slug: { contains: q } }] },
        select: { id: true, name: true, slug: true },
        take: 4,
      }),
      prisma.event.findMany({
        where: { deletedAt: null, OR: [{ title: { contains: q } }, { slug: { contains: q } }, { location: { contains: q } }] },
        select: { id: true, title: true, slug: true, status: true },
        take: 4,
      }),
      prisma.authorProfile.findMany({
        where: { OR: [{ fullName: { contains: q } }, { displayName: { contains: q } }, { designation: { contains: q } }] },
        select: { id: true, displayName: true, slug: true, isActive: true },
        take: 4,
      }),
      prisma.blogComment.findMany({
        where: { OR: [{ authorName: { contains: q } }, { content: { contains: q } }] },
        select: { id: true, authorName: true, content: true, status: true },
        take: 4,
      }),
      prisma.media.findMany({
        where: { OR: [{ filename: { contains: q } }, { altText: { contains: q } }] },
        select: { id: true, filename: true, mimeType: true, url: true },
        take: 5,
      }),
      prisma.form.findMany({
        where: { OR: [{ title: { contains: q } }, { slug: { contains: q } }] },
        select: { id: true, title: true, slug: true },
        take: 4,
      }),
    ]);

    const settingsMatches: { id: string; category: string; title: string; subtitle: string; href: string }[] = [];
    const ql = q.toLowerCase();
    const settingShortcuts = [
      { id: 'set-seo', title: 'SEO Studio, Sitemap, Robots & llms.txt', subtitle: 'Growth & SEO', href: '/admin/seo', adminOnly: false },
      { id: 'set-analytics', title: 'Website Intelligence & Live Analytics', subtitle: 'Analytics', href: '/admin/analytics', adminOnly: false },
      { id: 'set-google', title: 'Google Search Console, GA4 & Ads Hub', subtitle: 'Integrations', href: '/admin/integrations', adminOnly: true },
      { id: 'set-menus', title: 'Navigation Menus Builder', subtitle: 'Appearance', href: '/admin/menus', adminOnly: false },
      { id: 'set-templates', title: 'Visual Templates, Header & Footer Builder', subtitle: 'Appearance', href: '/admin/templates', adminOnly: false },
      { id: 'set-users', title: 'Users, Roles & Access Control', subtitle: 'Security', href: '/admin/users', adminOnly: true },
      { id: 'set-settings', title: 'Global Website Settings', subtitle: 'System', href: '/admin/settings', adminOnly: true },
      { id: 'set-backups', title: 'Database Backups & Restoration', subtitle: 'System', href: '/admin/backups', adminOnly: true },
      { id: 'set-revisions', title: 'Revision History & Rollback', subtitle: 'System', href: '/admin/revisions', adminOnly: false },
    ];

    for (const s of settingShortcuts) {
      if (s.adminOnly && !isAdminOrSuperAdmin(user) && !canManageSystemSettings(user)) continue;
      if (s.title.toLowerCase().includes(ql) || s.subtitle.toLowerCase().includes(ql)) {
        settingsMatches.push({
          id: s.id,
          category: 'Settings & Tools',
          title: s.title,
          subtitle: s.subtitle,
          href: s.href,
        });
      }
    }

    const results = [
      ...pages.map((p) => ({
        id: p.id,
        category: 'Pages',
        title: p.title,
        subtitle: `/${p.slug} (${p.status})`,
        href: `/admin/pages?q=${encodeURIComponent(p.title)}`,
      })),
      ...posts.map((p) => ({
        id: p.id,
        category: 'Blog Posts',
        title: p.title,
        subtitle: `/blogs/${p.slug} (${p.status})`,
        href: `/admin/posts?q=${encodeURIComponent(p.title)}`,
      })),
      ...products.map((p) => ({
        id: p.id,
        category: 'Products',
        title: p.name,
        subtitle: `${p.modelCode || p.slug} (${p.status})`,
        href: `/admin/products?q=${encodeURIComponent(p.name)}`,
      })),
      ...prodCategories.map((c) => ({
        id: c.id,
        category: 'Categories',
        title: c.name,
        subtitle: `Product Category: /products/${c.slug}`,
        href: '/admin/categories',
      })),
      ...categories.map((c) => ({
        id: c.id,
        category: 'Categories',
        title: c.name,
        subtitle: `Blog Category: ${c.slug}`,
        href: '/admin/categories',
      })),
      ...events.map((e) => ({
        id: e.id,
        category: 'Events',
        title: e.title,
        subtitle: `/events/${e.slug} (${e.status})`,
        href: '/admin/events',
      })),
      ...authors.map((a) => ({
        id: a.id,
        category: 'Authors',
        title: a.displayName,
        subtitle: `/author/${a.slug}`,
        href: '/admin/authors',
      })),
      ...comments.map((c) => ({
        id: c.id,
        category: 'Comments',
        title: `${c.authorName}: ${c.content.slice(0, 50)}`,
        subtitle: `Status: ${c.status}`,
        href: '/admin/comments',
      })),
      ...media.map((m) => ({
        id: m.id,
        category: 'Media',
        title: m.filename,
        subtitle: m.mimeType,
        href: '/admin/media',
      })),
      ...forms.map((f) => ({
        id: f.id,
        category: 'Forms',
        title: f.title,
        subtitle: `Form slug: ${f.slug}`,
        href: '/admin/forms',
      })),
      ...settingsMatches,
    ];

    return NextResponse.json({
      query: q,
      total: results.length,
      results,
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
