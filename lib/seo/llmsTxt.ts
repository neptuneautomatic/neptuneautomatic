import prisma from '@/lib/prisma';
import fs from 'fs';
import path from 'path';
import { PARENT_CATEGORIES } from '@/data/productsData';
import { ALL_BLOG_POSTS } from '@/data/blogsData';
import { ALL_EVENTS } from '@/data/eventsData';
import { fetchAllMergedCategoriesFromDb } from '@/lib/products/dbCategoryMapper';

export async function getConfiguredBaseDomain(requestOrigin?: string): Promise<string> {
  try {
    const seoGlobal = await prisma.seoMetadata.findUnique({
      where: { entityType_entitySlug: { entityType: 'global', entitySlug: 'site' } },
      select: { canonicalUrl: true },
    });
    if (seoGlobal?.canonicalUrl && /^https?:\/\//i.test(seoGlobal.canonicalUrl)) {
      return seoGlobal.canonicalUrl.replace(/\/+$/, '');
    }
  } catch {}
  const envUrl = (process.env.NEXT_PUBLIC_SITE_URL || '').trim().replace(/\/+$/, '');
  if (envUrl) return envUrl;
  if (requestOrigin && !requestOrigin.includes('localhost')) {
    return requestOrigin.replace(/\/+$/, '');
  }
  return requestOrigin ? requestOrigin.replace(/\/+$/, '') : 'https://www.neptuneautomatic.com';
}

export async function generateDynamicLlmsTxt(requestOrigin?: string): Promise<string> {
  const baseUrl = await getConfiguredBaseDomain(requestOrigin);

  const [settings, pages, posts, events, prodCats, dbProducts] = await Promise.all([
    prisma.websiteSetting.findMany({
      where: { isPublic: true },
    }),
    prisma.page.findMany({
      where: { status: 'published', deletedAt: null },
      select: { title: true, slug: true, description: true },
      orderBy: { updatedAt: 'desc' },
    }),
    prisma.post.findMany({
      where: { status: 'published', deletedAt: null },
      select: { title: true, slug: true, excerpt: true },
      orderBy: [{ publishedAt: 'desc' }, { updatedAt: 'desc' }],
      take: 40,
    }),
    prisma.event.findMany({
      where: { status: 'published', deletedAt: null },
      select: { title: true, slug: true, location: true, dateLabel: true },
      orderBy: { updatedAt: 'desc' },
      take: 25,
    }),
    fetchAllMergedCategoriesFromDb().catch(() => PARENT_CATEGORIES),
    prisma.product.findMany({
      where: { status: 'published', deletedAt: null },
      select: { name: true, slug: true, categorySlug: true, shortDesc: true },
      orderBy: { updatedAt: 'desc' },
      take: 60,
    }),
  ]);

  const sMap = new Map(settings.map((s) => [s.key, s.value]));
  const siteName = sMap.get('site_title') || 'Neptune Automatic Pvt. Ltd.';
  const siteTagline =
    sMap.get('site_tagline') ||
    'Industrial entrance automation, crash-rated HVM bollards, automatic boom barriers, smart FASTag parking systems, and heavy-duty vehicle washing infrastructure.';
  const contactEmail = sMap.get('contact_email') || 'sales@neptuneindia.com';
  const contactPhone = sMap.get('contact_phone') || '+91 8010 807 000';

  const hiddenPostSlugs = new Set(
    (
      await prisma.post.findMany({
        where: { status: { not: 'published' } },
        select: { slug: true },
      })
    ).map((p) => p.slug)
  );

  // Merge published blog posts without fabricating or duplicating
  const blogMap = new Map<string, { title: string; url: string; summary?: string }>();
  for (const sp of ALL_BLOG_POSTS) {
    if (!hiddenPostSlugs.has(sp.slug)) {
      blogMap.set(sp.slug, {
        title: sp.title,
        url: `${baseUrl}/blogs/${sp.slug}/`,
        summary: sp.excerpt,
      });
    }
  }
  for (const p of posts) {
    blogMap.set(p.slug, {
      title: p.title,
      url: `${baseUrl}/blogs/${p.slug}/`,
      summary: p.excerpt || undefined,
    });
  }

  const lines: string[] = [
    `# ${siteName}`,
    '',
    `> ${siteTagline}`,
    '',
    `Website: ${baseUrl}/`,
    `Contact Email: ${contactEmail}`,
    `Support Phone: ${contactPhone}`,
    '',
    '## Important Pages',
    `- [Home](${baseUrl}/): Primary corporate portal and overview of perimeter security & smart parking solutions`,
    `- [Why Neptune](${baseUrl}/why-neptune/): Manufacturing capabilities, certified testing standards, and R&D overview`,
    `- [Products Catalog](${baseUrl}/products/): Complete enterprise access automation and vehicle washing product lines`,
    `- [Knowledge Center / Blogs](${baseUrl}/blogs/): Engineering guides, case studies, and compliance insights`,
    `- [Events & Exhibitions](${baseUrl}/events/): Upcoming expos, product showcases, and conferences`,
    `- [Leadership](${baseUrl}/leadership/): Executive leadership team`,
    `- [Contact Us](${baseUrl}/contact/): Project proposal and technical enquiry portal`,
  ];

  // Add published custom/CMS pages excluding system duplicates
  const coreSlugs = new Set(['home', 'why-neptune', 'contact', 'leadership', 'privacy-policy', 'terms-and-conditions']);
  for (const pg of pages) {
    if (!coreSlugs.has(pg.slug)) {
      lines.push(`- [${pg.title}](${baseUrl}/p/${pg.slug}/)${pg.description ? `: ${pg.description}` : ''}`);
    }
  }

  lines.push('', '## Product Categories & Solutions');
  for (const cat of prodCats as any[]) {
    const cSlug = cat.categorySlug || cat.slug;
    const cName = cat.categoryName || cat.name || cSlug;
    lines.push(`- [${cName}](${baseUrl}/products/${cSlug}/): ${cat.tagline || cat.description || cName}`);
  }

  if (dbProducts.length > 0) {
    lines.push('', '## Published Products');
    for (const prod of dbProducts) {
      const catSlug = prod.categorySlug || 'access-automation';
      lines.push(
        `- [${prod.name}](${baseUrl}/products/${catSlug}/${prod.slug}/)${prod.shortDesc ? `: ${prod.shortDesc}` : ''}`
      );
    }
  }

  const blogEntries = Array.from(blogMap.values()).slice(0, 35);
  if (blogEntries.length > 0) {
    lines.push('', '## Technical Knowledge Center & Guides');
    for (const b of blogEntries) {
      lines.push(`- [${b.title}](${b.url})${b.summary ? `: ${b.summary.slice(0, 140)}` : ''}`);
    }
  }

  const publishedEvents: { title: string; slug: string; location: string; dateLabel?: string }[] =
    events.length > 0
      ? events
      : ALL_EVENTS.map((e) => ({ title: e.title, slug: e.slug, location: e.location, dateLabel: e.date }));
  if (publishedEvents.length > 0) {
    lines.push('', '## Events & Exhibitions');
    for (const ev of publishedEvents) {
      lines.push(`- [${ev.title}](${baseUrl}/events/${ev.slug}/): ${ev.location || ''}${ev.dateLabel ? ` (${ev.dateLabel})` : ''}`);
    }
  }

  lines.push(
    '',
    '## Technical Resources & Policies',
    `- [XML Sitemap](${baseUrl}/sitemap.xml)`,
    `- [Robots Policy](${baseUrl}/robots.txt)`,
    `- [Privacy Policy](${baseUrl}/privacy-policy/)`,
    `- [Terms and Conditions](${baseUrl}/terms-and-conditions/)`,
    ''
  );

  return lines.join('\n');
}

export function validateLlmsTxtMarkdown(content: string): {
  status: 'valid' | 'warning' | 'invalid';
  errors: string[];
} {
  const errors: string[] = [];
  const trimmed = (content || '').trim();

  if (!trimmed) {
    return { status: 'invalid', errors: ['llms.txt content cannot be empty.'] };
  }
  if (!/^#\s+\S+/m.test(trimmed)) {
    errors.push('Missing top-level "# Organization / Site Name" Markdown H1 heading.');
  }
  if (/\/admin(\/|\b)|\/api(\/|\b)/i.test(trimmed)) {
    errors.push('Private backend URLs (/admin/ or /api/) must never be exposed in public llms.txt.');
  }
  if (!/^##\s+\S+/m.test(trimmed)) {
    errors.push('Add at least one "## Section" H2 heading to organize structured site links.');
  }

  const hasInvalid = errors.some((e) => e.includes('empty') || e.includes('Private backend'));
  if (hasInvalid) return { status: 'invalid', errors };
  if (errors.length > 0) return { status: 'warning', errors };
  return { status: 'valid', errors: [] };
}

export function writePublicLlmsTxtFile(content: string) {
  try {
    const targetPath = path.join(process.cwd(), 'public', 'llms.txt');
    fs.writeFileSync(targetPath, content, 'utf8');
  } catch {
    // Non-fatal if read-only container fs; route handler always serves dynamically from DB
  }
}

export async function syncLlmsTxtIfAutoMode(origin?: string) {
  try {
    const latestPublished = await prisma.llmsTxtVersion.findFirst({
      where: { status: 'published' },
      orderBy: { versionNumber: 'desc' },
    });
    if (latestPublished && latestPublished.mode === 'manual') {
      // Respect manual administrator edits — never silently overwrite manual llms.txt!
      return { skipped: true, reason: 'manual_mode' };
    }
    const content = await generateDynamicLlmsTxt(origin);
    const validation = validateLlmsTxtMarkdown(content);
    const maxVerRow = await prisma.llmsTxtVersion.findFirst({ orderBy: { versionNumber: 'desc' } });
    const nextVer = (maxVerRow?.versionNumber || 0) + 1;

    await prisma.llmsTxtVersion.updateMany({
      where: { status: 'published' },
      data: { status: 'archived' },
    });

    const created = await prisma.llmsTxtVersion.create({
      data: {
        versionNumber: nextVer,
        mode: 'auto',
        content,
        sizeBytes: Buffer.byteLength(content, 'utf8'),
        validationStatus: validation.status,
        validationErrors: JSON.stringify(validation.errors),
        status: 'published',
        liveUrl: `${await getConfiguredBaseDomain(origin)}/llms.txt`,
        publishedAt: new Date(),
        createdByName: 'Auto-Sync Engine',
      },
    });
    writePublicLlmsTxtFile(content);
    return { skipped: false, version: created };
  } catch {
    return { skipped: true, reason: 'error' };
  }
}
