import { MetadataRoute } from 'next';
import prisma from '@/lib/prisma';
import { ALL_BLOG_POSTS } from '@/data/blogsData';
import { PRODUCT_CATEGORIES, PARENT_CATEGORIES } from '@/data/productsData';
import { ALL_EVENTS } from '@/data/eventsData';

export const dynamic = 'force-dynamic';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = (process.env.NEXT_PUBLIC_SITE_URL || 'https://www.neptuneautomatic.com').replace(/\/$/, '');
  const now = new Date();

  const seen = new Set<string>();
  const urls: MetadataRoute.Sitemap = [];

  const addUrl = (
    path: string,
    changeFrequency: MetadataRoute.Sitemap[number]['changeFrequency'],
    priority: number,
    lastModified: Date = now
  ) => {
    const cleanPath = path === '/' ? '' : path.startsWith('/') ? path : `/${path}`;
    const fullUrl = `${baseUrl}${cleanPath}`;
    if (seen.has(fullUrl)) return;
    seen.add(fullUrl);
    urls.push({
      url: fullUrl,
      lastModified,
      changeFrequency,
      priority,
    });
  };

  // 1. Core Static Public Pages
  addUrl('/', 'daily', 1.0);
  addUrl('/products', 'daily', 0.9);
  addUrl('/blogs', 'daily', 0.85);
  addUrl('/events', 'weekly', 0.8);
  addUrl('/contact', 'monthly', 0.75);
  addUrl('/clientele', 'monthly', 0.7);
  addUrl('/why-neptune', 'monthly', 0.7);
  addUrl('/leadership', 'monthly', 0.6);
  addUrl('/careers', 'weekly', 0.6);
  addUrl('/parking-management-systems', 'weekly', 0.85);
  addUrl('/access-automation', 'weekly', 0.85);
  addUrl('/access-control', 'weekly', 0.85);
  addUrl('/accessories', 'weekly', 0.8);
  addUrl('/privacy-policy', 'yearly', 0.3);
  addUrl('/terms-and-conditions', 'yearly', 0.3);

  // 2. Parent Product Divisions
  PARENT_CATEGORIES.forEach((parent) => {
    addUrl(`/products/${parent.slug}`, 'weekly', 0.85);
  });

  // 3. Product Categories & Individual Product Pages
  PRODUCT_CATEGORIES.forEach((cat) => {
    addUrl(`/products/${cat.categorySlug}`, 'weekly', 0.85);
    cat.products.forEach((prod) => {
      if (cat.categorySlug === 'strong-arm-barrier' && prod.slug === 'strong-arm-barrier') {
        return;
      }
      addUrl(`/products/${cat.categorySlug}/${prod.slug}`, 'weekly', 0.8);
    });
  });

  // 4. Trade Events & Summits
  ALL_EVENTS.forEach((evt) => {
    addUrl(`/events/${evt.slug}`, 'monthly', 0.7);
  });

  // 5. Dynamic DB Pages & Blog Posts (with static fallback)
  try {
    const pages = await prisma.page.findMany({
      where: { status: 'published' },
      select: { slug: true, updatedAt: true },
    });
    pages.forEach((p) => {
      if (
        p.slug !== 'home' &&
        !p.slug.startsWith('thank-you') &&
        !p.slug.startsWith('admin') &&
        p.slug !== 'videos' &&
        p.slug !== 'video-showcase'
      ) {
        addUrl(`/${p.slug}`, 'weekly', 0.75, p.updatedAt);
      }
    });

    const posts = await prisma.post.findMany({
      where: { status: 'published' },
      select: { slug: true, updatedAt: true },
    });
    posts.forEach((p) => {
      addUrl(`/blogs/${p.slug}`, 'weekly', 0.75, p.updatedAt);
    });
  } catch {
    // Fallback cleanly to static blog catalog when DB is offline.
  }

  ALL_BLOG_POSTS.forEach((p) => {
    addUrl(`/blogs/${p.slug}`, 'weekly', 0.75);
  });

  return urls;
}
