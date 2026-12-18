import React from 'react';
import { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import prisma from '@/lib/prisma';
import { runScheduledPublishingIfDue } from '@/lib/cms/scheduler';
import JsonLdHead from '@/components/seo/JsonLdHead';

export const dynamic = 'force-dynamic';

const PAGE_SIZE = 9;

export async function generateMetadata({
  params,
}: {
  params: { slug: string };
}): Promise<Metadata> {
  const author = await prisma.authorProfile.findUnique({ where: { slug: params.slug } });
  if (!author || !author.isActive) {
    return { title: 'Author Not Found | Neptune Automatic' };
  }
  const title = author.seoTitle || `${author.displayName} — Articles & Engineering Insights | Neptune Automatic`;
  const description = author.metaDescription || author.shortBio || `Explore technical articles written by ${author.displayName} at Neptune Automatic.`;
  const canonical = author.canonicalUrl || `https://www.neptuneautomatic.com/author/${author.slug}/`;
  return {
    title,
    description,
    alternates: { canonical },
    openGraph: { title, description, url: canonical, type: 'profile', images: author.photoUrl ? [author.photoUrl] : undefined },
  };
}

export default async function AuthorProfilePage({
  params,
  searchParams,
}: {
  params: { slug: string };
  searchParams: { page?: string };
}) {
  await runScheduledPublishingIfDue();

  const author = await prisma.authorProfile.findUnique({
    where: { slug: params.slug },
  });

  if (!author || !author.isActive) {
    notFound();
  }

  const pageNum = Math.max(1, Number(searchParams?.page || 1) || 1);

  const [totalCount, posts] = await Promise.all([
    prisma.post.count({
      where: { authorProfileId: author.id, status: 'published' },
    }),
    prisma.post.findMany({
      where: { authorProfileId: author.id, status: 'published' },
      include: { categories: { include: { category: true } } },
      orderBy: [{ publishedAt: 'desc' }, { createdAt: 'desc' }],
      skip: (pageNum - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
  ]);

  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));

  const sameAs = [author.linkedin, author.twitter, author.facebook, author.instagram].filter(
    (u): u is string => Boolean(u && u.trim())
  );

  const personSchema = {
    '@context': 'https://schema.org',
    '@type': 'Person',
    name: author.displayName,
    jobTitle: author.designation || undefined,
    description: author.shortBio || author.detailedBio || undefined,
    image: author.photoUrl || undefined,
    url: author.canonicalUrl || `https://www.neptuneautomatic.com/author/${author.slug}/`,
    sameAs: sameAs.length > 0 ? sameAs : undefined,
    worksFor: {
      '@type': 'Organization',
      name: 'Neptune Automatic Pvt. Ltd.',
      url: 'https://www.neptuneautomatic.com',
    },
  };

  return (
    <main style={{ backgroundColor: '#F8FAFC', minHeight: '75vh', padding: '5.5rem 1.25rem 4rem' }}>
      <JsonLdHead schema={personSchema} />

      <div style={{ maxWidth: 1120, margin: '0 auto' }}>
        <nav style={{ fontSize: '0.85rem', color: '#64748B', marginBottom: '1.5rem' }}>
          <Link href="/" style={{ color: '#01358b', textDecoration: 'none' }}>Home</Link> /{' '}
          <Link href="/blogs/" style={{ color: '#01358b', textDecoration: 'none' }}>Blogs</Link> /{' '}
          <span>{author.displayName}</span>
        </nav>

        {/* Author Header Card */}
        <section
          style={{
            backgroundColor: '#FFFFFF',
            borderRadius: 16,
            border: '1px solid #E2E8F0',
            padding: '2.25rem',
            marginBottom: '2.5rem',
            display: 'flex',
            gap: '1.75rem',
            alignItems: 'flex-start',
            flexWrap: 'wrap',
          }}
        >
          {author.photoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={author.photoUrl}
              alt={author.displayName}
              style={{ width: 112, height: 112, borderRadius: '50%', objectFit: 'cover', border: '3px solid #E2E8F0' }}
            />
          ) : (
            <div
              style={{
                width: 112,
                height: 112,
                borderRadius: '50%',
                background: 'linear-gradient(135deg, #01358B 0%, #D32628 100%)',
                color: '#FFFFFF',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontWeight: 800,
                fontSize: '2.1rem',
              }}
            >
              {author.displayName.slice(0, 2).toUpperCase()}
            </div>
          )}

          <div style={{ flex: 1, minWidth: 260 }}>
            <h1 style={{ fontFamily: "'IBM Plex Sans', sans-serif", fontSize: '2rem', fontWeight: 800, color: '#0F172A', margin: '0 0 0.25rem 0' }}>
              {author.displayName}
            </h1>
            {author.designation && (
              <div style={{ fontSize: '0.95rem', fontWeight: 700, color: '#01358b', marginBottom: '0.75rem' }}>
                {author.designation}
              </div>
            )}
            {(author.detailedBio || author.shortBio) && (
              <p style={{ fontSize: '0.96rem', color: '#000000', letterSpacing: 'var(--cds-body-02-letter-spacing, 0)', lineHeight: 'var(--cds-body-02-line-height, 1.5)', margin: '0 0 1rem 0' }}>
                {author.detailedBio || author.shortBio}
              </p>
            )}

            <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', alignItems: 'center' }}>
              <span style={{ padding: '0.28rem 0.75rem', backgroundColor: '#EFF6FF', color: '#01358b', borderRadius: 9999, fontWeight: 700, fontSize: '0.8rem' }}>
                {totalCount} Published Article{totalCount === 1 ? '' : 's'}
              </span>
              {author.linkedin && (
                <a href={author.linkedin} target="_blank" rel="noopener noreferrer" style={{ fontSize: '0.84rem', color: '#0A66C2', fontWeight: 600 }}>LinkedIn</a>
              )}
              {author.twitter && (
                <a href={author.twitter} target="_blank" rel="noopener noreferrer" style={{ fontSize: '0.84rem', color: '#0F172A', fontWeight: 600 }}>X / Twitter</a>
              )}
              {author.facebook && (
                <a href={author.facebook} target="_blank" rel="noopener noreferrer" style={{ fontSize: '0.84rem', color: '#1877F2', fontWeight: 600 }}>Facebook</a>
              )}
              {author.instagram && (
                <a href={author.instagram} target="_blank" rel="noopener noreferrer" style={{ fontSize: '0.84rem', color: '#E1306C', fontWeight: 600 }}>Instagram</a>
              )}
              {author.website && (
                <a href={author.website} target="_blank" rel="noopener noreferrer" style={{ fontSize: '0.84rem', color: '#01358b', fontWeight: 600 }}>Website</a>
              )}
            </div>
          </div>
        </section>

        {/* Published Articles Grid */}
        <h2 style={{ fontFamily: "'IBM Plex Sans', sans-serif", fontSize: '1.4rem', fontWeight: 800, color: '#0F172A', marginBottom: '1.25rem' }}>
          Articles by {author.displayName}
        </h2>

        {posts.length === 0 ? (
          <div style={{ padding: '3rem', textAlign: 'center', background: '#fff', borderRadius: 12, border: '1px solid #E2E8F0', color: '#64748B' }}>
            No published articles assigned to this author yet.
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(310px, 1fr))', gap: '1.5rem' }}>
            {posts.map((post) => {
              const catName = post.categories?.[0]?.category?.name || 'Access Automation';
              const dateLabel = new Date(post.publishedAt || post.createdAt).toLocaleDateString('en-US', {
                year: 'numeric',
                month: 'short',
                day: 'numeric',
              });
              return (
                <article
                  key={post.id}
                  style={{
                    backgroundColor: '#FFFFFF',
                    borderRadius: 12,
                    border: '1px solid #E2E8F0',
                    overflow: 'hidden',
                    display: 'flex',
                    flexDirection: 'column',
                  }}
                >
                  <Link href={`/blogs/${post.slug}/`} style={{ textDecoration: 'none', color: 'inherit', display: 'flex', flexDirection: 'column', height: '100%' }}>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={post.featuredImage || '/assets/images/blog/blog-1.jpg'}
                      alt={post.title}
                      style={{ width: '100%', height: 190, objectFit: 'cover' }}
                    />
                    <div style={{ padding: '1.25rem', flex: 1, display: 'flex', flexDirection: 'column' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', fontWeight: 700, color: '#01358b', marginBottom: '0.45rem' }}>
                        <span>{catName}</span>
                        <span style={{ color: '#64748B', fontWeight: 500 }}>{dateLabel}</span>
                      </div>
                      <h3 style={{ fontSize: '1.05rem', fontWeight: 800, color: '#0F172A', margin: '0 0 0.5rem 0', lineHeight: 1.35 }}>
                        {post.title}
                      </h3>
                      {post.excerpt && (
                        <p style={{ fontSize: '0.86rem', color: '#000000', letterSpacing: 'var(--cds-body-02-letter-spacing, 0)', lineHeight: 'var(--cds-body-02-line-height, 1.5)', margin: 0, flex: 1 }}>
                          {post.excerpt.slice(0, 140)}
                          {post.excerpt.length > 140 ? '...' : ''}
                        </p>
                      )}
                    </div>
                  </Link>
                </article>
              );
            })}
          </div>
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div style={{ display: 'flex', justifyContent: 'center', gap: '0.5rem', marginTop: '2.25rem' }}>
            {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
              <Link
                key={p}
                href={`/author/${author.slug}/?page=${p}`}
                style={{
                  padding: '0.45rem 0.9rem',
                  borderRadius: 6,
                  textDecoration: 'none',
                  fontWeight: 700,
                  backgroundColor: p === pageNum ? '#01358b' : '#fff',
                  color: p === pageNum ? '#fff' : '#334155',
                  border: '1px solid #CBD5E1',
                }}
              >
                {p}
              </Link>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
