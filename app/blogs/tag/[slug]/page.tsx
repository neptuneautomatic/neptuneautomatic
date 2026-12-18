import React from 'react';
import { Metadata } from 'next';
import Link from 'next/link';
import prisma from '@/lib/prisma';
import { runScheduledPublishingIfDue } from '@/lib/cms/scheduler';
import JsonLdHead from '@/components/seo/JsonLdHead';
import { generateBreadcrumbSchema } from '@/lib/seo/schemaGenerator';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  const tag = await prisma.tag.findUnique({ where: { slug: params.slug } });
  const name = tag?.name || params.slug.replace(/-/g, ' ');
  return {
    title: `${name} — Tagged Articles | Neptune Automatic`,
    description: tag?.description || `Explore engineering articles tagged with ${name}.`,
    alternates: { canonical: `https://www.neptuneautomatic.com/blogs/tag/${params.slug}/` },
  };
}

export default async function BlogTagArchivePage({ params }: { params: { slug: string } }) {
  await runScheduledPublishingIfDue();

  const tag = await prisma.tag.findUnique({ where: { slug: params.slug } });
  const posts = await prisma.post.findMany({
    where: {
      status: 'published',
      tags: { some: { tag: { slug: params.slug } } },
    },
    include: { categories: { include: { category: true } } },
    orderBy: [{ publishedAt: 'desc' }, { createdAt: 'desc' }],
  });

  const displayName = tag?.name || params.slug.replace(/-/g, ' ');
  const breadcrumbSchema = generateBreadcrumbSchema({
    breadcrumbs: [
      { name: 'Home', url: 'https://www.neptuneautomatic.com/' },
      { name: 'Blogs', url: 'https://www.neptuneautomatic.com/blogs/' },
      { name: `#${displayName}`, url: `https://www.neptuneautomatic.com/blogs/tag/${params.slug}/` },
    ],
  });

  return (
    <main style={{ backgroundColor: '#F8FAFC', minHeight: '75vh', padding: '5.5rem 1.25rem 4rem' }}>
      <JsonLdHead schema={breadcrumbSchema} />
      <div style={{ maxWidth: 1120, margin: '0 auto' }}>
        <nav style={{ fontSize: '0.85rem', color: '#64748B', marginBottom: '1rem' }}>
          <Link href="/" style={{ color: '#01358b', textDecoration: 'none' }}>Home</Link> /{' '}
          <Link href="/blogs/" style={{ color: '#01358b', textDecoration: 'none' }}>Blogs</Link> /{' '}
          <span>Tag: #{displayName}</span>
        </nav>
        <h1 style={{ fontFamily: "'IBM Plex Sans', sans-serif", fontSize: '2.1rem', fontWeight: 800, color: '#0F172A', marginBottom: '0.5rem' }}>
          Articles Tagged #{displayName}
        </h1>
        {tag?.description && (
          <p style={{ color: '#000000', fontSize: '0.98rem', maxWidth: 740, marginBottom: '2rem' }}>{tag.description}</p>
        )}

        {posts.length === 0 ? (
          <div style={{ padding: '3rem', textAlign: 'center', background: '#fff', borderRadius: 12, border: '1px solid #E2E8F0', color: '#64748B' }}>
            No published articles are tagged with #{displayName} yet.
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(310px, 1fr))', gap: '1.5rem' }}>
            {posts.map((p) => (
              <Link
                key={p.id}
                href={`/blogs/${p.slug}/`}
                style={{ textDecoration: 'none', color: 'inherit', backgroundColor: '#fff', borderRadius: 12, border: '1px solid #E2E8F0', overflow: 'hidden', display: 'flex', flexDirection: 'column' }}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={p.featuredImage || '/assets/images/blog/blog-1.jpg'} alt={p.title} style={{ width: '100%', height: 190, objectFit: 'cover' }} />
                <div style={{ padding: '1.25rem' }}>
                  <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#01358b', marginBottom: '0.35rem' }}>
                    {p.categories[0]?.category?.name || 'Access Automation'}
                  </div>
                  <h2 style={{ fontSize: '1.05rem', fontWeight: 800, color: '#0F172A', margin: '0 0 0.5rem 0' }}>{p.title}</h2>
                  <p style={{ fontSize: '0.86rem', color: '#000000', margin: 0 }}>{(p.excerpt || '').slice(0, 140)}</p>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
