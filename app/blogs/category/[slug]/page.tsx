import React from 'react';
import { Metadata } from 'next';
import Link from 'next/link';
import prisma from '@/lib/prisma';
import { ALL_BLOG_POSTS } from '@/data/blogsData';
import { runScheduledPublishingIfDue } from '@/lib/cms/scheduler';
import JsonLdHead from '@/components/seo/JsonLdHead';
import { generateBreadcrumbSchema } from '@/lib/seo/schemaGenerator';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,
}: {
  params: { slug: string };
}): Promise<Metadata> {
  const cat = await prisma.category.findUnique({ where: { slug: params.slug } });
  const seo = await prisma.seoMetadata.findUnique({
    where: { entityType_entitySlug: { entityType: 'blog_category', entitySlug: params.slug } },
  });
  const name = cat?.name || params.slug.replace(/-/g, ' ');
  const title = seo?.title || `${name} — Articles & Engineering Guides | Neptune Automatic`;
  const description = seo?.description || cat?.description || `Technical articles and insights categorized under ${name}.`;
  return {
    title,
    description,
    alternates: { canonical: seo?.canonicalUrl || `https://www.neptuneautomatic.com/blogs/category/${params.slug}/` },
  };
}

export default async function BlogCategoryArchivePage({ params }: { params: { slug: string } }) {
  await runScheduledPublishingIfDue();

  const category = await prisma.category.findUnique({ where: { slug: params.slug } });
  const dbPosts = await prisma.post.findMany({
    where: {
      status: 'published',
      categories: { some: { category: { slug: params.slug } } },
    },
    include: { categories: { include: { category: true } } },
    orderBy: [{ publishedAt: 'desc' }, { createdAt: 'desc' }],
  });

  const targetName = (category?.name || params.slug.replace(/-/g, ' ')).toLowerCase();
  const matchingStatic = ALL_BLOG_POSTS.filter(
    (p) =>
      p.category.toLowerCase().replace(/[^a-z0-9]+/g, '-') === params.slug ||
      p.category.toLowerCase() === targetName
  );

  const bySlug = new Map<string, { slug: string; title: string; excerpt: string; image: string; date: string; category: string }>();
  matchingStatic.forEach((p) => {
    bySlug.set(p.slug, {
      slug: p.slug,
      title: p.title,
      excerpt: p.excerpt,
      image: p.image,
      date: p.date,
      category: p.category,
    });
  });
  dbPosts.forEach((p) => {
    bySlug.set(p.slug, {
      slug: p.slug,
      title: p.title,
      excerpt: p.excerpt || '',
      image: p.featuredImage || '/assets/images/blog/blog-1.jpg',
      date: new Date(p.publishedAt || p.createdAt).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' }),
      category: p.categories[0]?.category?.name || category?.name || 'Access Automation',
    });
  });

  const articles = Array.from(bySlug.values());
  const displayName = category?.name || articles[0]?.category || params.slug.replace(/-/g, ' ');

  const breadcrumbSchema = generateBreadcrumbSchema({
    breadcrumbs: [
      { name: 'Home', url: 'https://www.neptuneautomatic.com/' },
      { name: 'Blogs', url: 'https://www.neptuneautomatic.com/blogs/' },
      { name: displayName, url: `https://www.neptuneautomatic.com/blogs/category/${params.slug}/` },
    ],
  });

  return (
    <main style={{ backgroundColor: '#F8FAFC', minHeight: '75vh', padding: '5.5rem 1.25rem 4rem' }}>
      <JsonLdHead schema={breadcrumbSchema} />
      <div style={{ maxWidth: 1120, margin: '0 auto' }}>
        <nav style={{ fontSize: '0.85rem', color: '#64748B', marginBottom: '1rem' }}>
          <Link href="/" style={{ color: '#01358b', textDecoration: 'none' }}>Home</Link> /{' '}
          <Link href="/blogs/" style={{ color: '#01358b', textDecoration: 'none' }}>Blogs</Link> /{' '}
          <span>{displayName}</span>
        </nav>
        <h1 style={{ fontFamily: "'IBM Plex Sans', sans-serif", fontSize: '2.1rem', fontWeight: 800, color: '#0F172A', marginBottom: '0.5rem' }}>
          Category: {displayName}
        </h1>
        {category?.description && (
          <p style={{ color: '#000000', fontSize: '0.98rem', maxWidth: 740, marginBottom: '2rem' }}>{category.description}</p>
        )}

        {articles.length === 0 ? (
          <div style={{ padding: '3rem', textAlign: 'center', background: '#fff', borderRadius: 12, border: '1px solid #E2E8F0', color: '#64748B' }}>
            No published articles found in this category yet.
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(310px, 1fr))', gap: '1.5rem' }}>
            {articles.map((art) => (
              <Link
                key={art.slug}
                href={`/blogs/${art.slug}/`}
                style={{ textDecoration: 'none', color: 'inherit', backgroundColor: '#fff', borderRadius: 12, border: '1px solid #E2E8F0', overflow: 'hidden', display: 'flex', flexDirection: 'column' }}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={art.image} alt={art.title} style={{ width: '100%', height: 190, objectFit: 'cover' }} />
                <div style={{ padding: '1.25rem' }}>
                  <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#01358b', marginBottom: '0.35rem' }}>{art.category} · {art.date}</div>
                  <h2 style={{ fontSize: '1.05rem', fontWeight: 800, color: '#0F172A', margin: '0 0 0.5rem 0' }}>{art.title}</h2>
                  <p style={{ fontSize: '0.86rem', color: '#000000', margin: 0 }}>{art.excerpt.slice(0, 140)}</p>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
