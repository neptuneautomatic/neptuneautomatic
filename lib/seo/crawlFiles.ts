import prisma from '@/lib/prisma';
import { ALL_BLOG_POSTS } from '@/data/blogsData';
import { PARENT_CATEGORIES } from '@/data/productsData';
import { ALL_EVENTS } from '@/data/eventsData';
import { fetchAllMergedCategoriesFromDb } from '@/lib/products/dbCategoryMapper';

export const CRAWL_SETTING_KEYS = [
  'seo_robots_txt_mode',
  'seo_robots_txt_content',
  'seo_sitemap_xml_mode',
  'seo_sitemap_xml_content',
] as const;

const AI_AND_SCRAPER_AGENTS = [
  'GPTBot',
  'OAI-SearchBot',
  'ChatGPT-User',
  'ClaudeBot',
  'Claude-Web',
  'anthropic-ai',
  'PerplexityBot',
  'Perplexity-User',
  'Google-Extended',
  'GoogleOther',
  'CCBot',
  'Bytespider',
  'Meta-ExternalAgent',
  'FacebookBot',
  'Amazonbot',
  'Applebot-Extended',
  'cohere-ai',
  'Diffbot',
  'YouBot',
  'DeepSeekBot',
  'xAI-Grok',
  'Grok',
  'SemrushBot',
  'AhrefsBot',
  'MJ12bot',
  'DotBot',
  'PetalBot',
];

function getBaseUrl(requestOrigin?: string): string {
  const configured = (process.env.NEXT_PUBLIC_SITE_URL || '').replace(/\/$/, '');
  if (configured) return configured;
  if (requestOrigin) return requestOrigin.replace(/\/$/, '');
  return 'https://www.neptuneautomatic.com';
}

export function generateDefaultRobotsTxt(requestOrigin?: string): string {
  const baseUrl = getBaseUrl(requestOrigin);
  const lines: string[] = [
    'User-Agent: *',
    'Allow: /',
    'Disallow: /admin',
    'Disallow: /admin/',
    'Disallow: /api',
    'Disallow: /api/',
    'Disallow: /thank-you/',
    '',
  ];

  for (const agent of AI_AND_SCRAPER_AGENTS) {
    lines.push(`User-Agent: ${agent}`);
    lines.push('Disallow: /admin');
    lines.push('Disallow: /admin/');
    lines.push('Disallow: /api');
    lines.push('Disallow: /api/');
    lines.push('');
  }

  lines.push(`Sitemap: ${baseUrl}/sitemap.xml`);
  lines.push('');
  return lines.join('\n');
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export async function generateDefaultSitemapXml(requestOrigin?: string): Promise<{
  xml: string;
  urlCount: number;
}> {
  const baseUrl = getBaseUrl(requestOrigin);
  const nowIso = new Date().toISOString();

  const seen = new Set<string>();
  const entries: {
    loc: string;
    lastmod: string;
    changefreq: string;
    priority: string;
  }[] = [];

  const addUrl = (
    path: string,
    changefreq: string,
    priority: number,
    lastMod: Date = new Date()
  ) => {
    const cleanPath = path === '/' ? '' : path.startsWith('/') ? path : `/${path}`;
    const loc = `${baseUrl}${cleanPath}`;
    if (seen.has(loc)) return;
    seen.add(loc);
    entries.push({
      loc,
      lastmod: lastMod.toISOString(),
      changefreq,
      priority: priority.toFixed(2),
    });
  };

  // 1. Core Public Pages
  addUrl('/', 'daily', 1.0);
  addUrl('/products', 'daily', 0.9);
  addUrl('/blogs', 'daily', 0.85);
  addUrl('/events', 'weekly', 0.8);
  addUrl('/contact', 'monthly', 0.75);
  addUrl('/clientele', 'monthly', 0.7);
  addUrl('/why-neptune', 'monthly', 0.7);
  addUrl('/leadership', 'monthly', 0.6);
  addUrl('/careers', 'weekly', 0.6);
  addUrl('/privacy-policy', 'yearly', 0.3);
  addUrl('/terms-and-conditions', 'yearly', 0.3);

  // 2. Parent Divisions
  PARENT_CATEGORIES.forEach((parent) => {
    addUrl(`/products/${parent.slug}`, 'weekly', 0.85);
  });

  // 3. Merged DB + Static Product Categories & Products
  const mergedCategories = await fetchAllMergedCategoriesFromDb();
  mergedCategories.forEach((cat) => {
    addUrl(`/products/${cat.categorySlug}`, 'weekly', 0.85);
    cat.products.forEach((prod) => {
      if (cat.categorySlug === 'strong-arm-barrier' && prod.slug === 'strong-arm-barrier') {
        return;
      }
      addUrl(`/products/${cat.categorySlug}/${prod.slug}`, 'weekly', 0.8);
    });
  });

  // 4. Events
  ALL_EVENTS.forEach((evt) => {
    addUrl(`/events/${evt.slug}`, 'monthly', 0.7);
  });

  // 5. Published DB Pages & Blog Posts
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
        p.slug !== 'video-showcase' &&
        p.slug !== 'terms'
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
    // Fallback cleanly to static blog entries below
  }

  ALL_BLOG_POSTS.forEach((p) => {
    addUrl(`/blogs/${p.slug}`, 'weekly', 0.75, new Date(nowIso));
  });

  const urlNodes = entries
    .map(
      (u) => `  <url>
    <loc>${escapeXml(u.loc)}</loc>
    <lastmod>${u.lastmod}</lastmod>
    <changefreq>${u.changefreq}</changefreq>
    <priority>${u.priority}</priority>
  </url>`
    )
    .join('\n');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urlNodes}
</urlset>
`;

  return { xml, urlCount: entries.length };
}

export async function getCrawlFilesState(requestOrigin?: string) {
  const rows = await prisma.websiteSetting
    .findMany({
      where: { key: { in: [...CRAWL_SETTING_KEYS] } },
    })
    .catch(() => []);

  const map = new Map(rows.map((r) => [r.key, r.value]));
  const autoRobots = generateDefaultRobotsTxt(requestOrigin);
  const autoSitemap = await generateDefaultSitemapXml(requestOrigin);

  const robotsMode =
    map.get('seo_robots_txt_mode') === 'custom' &&
    Boolean(map.get('seo_robots_txt_content')?.trim())
      ? 'custom'
      : 'auto';

  const sitemapMode =
    map.get('seo_sitemap_xml_mode') === 'custom' &&
    Boolean(map.get('seo_sitemap_xml_content')?.trim())
      ? 'custom'
      : 'auto';

  return {
    robots: {
      mode: robotsMode as 'auto' | 'custom',
      content: robotsMode === 'custom' ? map.get('seo_robots_txt_content') || autoRobots : autoRobots,
      autoPreview: autoRobots,
    },
    sitemap: {
      mode: sitemapMode as 'auto' | 'custom',
      content: sitemapMode === 'custom' ? map.get('seo_sitemap_xml_content') || autoSitemap.xml : autoSitemap.xml,
      autoPreview: autoSitemap.xml,
      urlCount: autoSitemap.urlCount,
    },
  };
}
