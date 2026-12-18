import React from 'react';
import { Metadata } from 'next';
import BlogsView from '@/components/blogs/BlogsView';
import { ALL_BLOG_POSTS, BlogPost } from '@/data/blogsData';
import prisma from '@/lib/prisma';
import JsonLdHead from '@/components/seo/JsonLdHead';
import {
  generateBlogCollectionSchema,
  generateBreadcrumbSchema,
} from '@/lib/seo/schemaGenerator';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Knowledge Center, Technical Articles & Research | Neptune Automatic',
  description:
    'Explore expert articles and technical insights on automatic boom barriers, crash-rated bollards, FASTag smart parking, and hostile vehicle mitigation engineering in India.',
  keywords: [
    'Access Automation Blog',
    'Boom Barrier Technical Guide',
    'Crash Rated Bollard Standards',
    'FASTag Parking Solutions India',
    'Perimeter Security Whitepapers',
    'Neptune Automatic Blogs',
    'Car Parking Sensors',
    'Turnstiles and Pedestrian Gates',
  ],
};

export default async function BlogsPage() {
  let posts: BlogPost[] = ALL_BLOG_POSTS;

  try {
    const allDbPosts = await prisma.post.findMany({
      include: {
        categories: { include: { category: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    if (allDbPosts && allDbPosts.length > 0) {
      const hiddenDbSlugs = new Set(
        allDbPosts.filter((p) => p.status !== 'published').map((p) => p.slug)
      );
      const dbPosts = allDbPosts.filter((p) => p.status === 'published');
      const dbPostMap = new Map<string, BlogPost>();

      // Base static posts (excluding any explicitly drafted/archived in DB)
      ALL_BLOG_POSTS.forEach((p) => {
        if (!hiddenDbSlugs.has(p.slug)) {
          dbPostMap.set(p.slug, p);
        }
      });

      // Overlay database posts
      dbPosts.forEach((dbp, idx) => {
        const existing = dbPostMap.get(dbp.slug);
        const catName = dbp.categories[0]?.category.name || 'Access Automation';
        const formattedDate = dbp.publishedAt
          ? new Date(dbp.publishedAt).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })
          : new Date(dbp.createdAt).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });

        if (existing) {
          dbPostMap.set(dbp.slug, {
            ...existing,
            title: dbp.title,
            excerpt: dbp.excerpt || existing.excerpt,
            category: catName,
            image: dbp.featuredImage || existing.image,
            readTime: dbp.readTime || existing.readTime,
          });
        } else {
          dbPostMap.set(dbp.slug, {
            id: 1000 + idx,
            slug: dbp.slug,
            title: dbp.title,
            category: catName,
            date: formattedDate,
            rawDate: dbp.createdAt.toISOString(),
            readTime: dbp.readTime || '5 min read',
            image: dbp.featuredImage || '/assets/images/blog/blog-1.jpg',
            excerpt: dbp.excerpt || '',
            author: dbp.authorName || 'Neptune Editorial',
            contentHtml: dbp.contentHtml || '',
            tableOfContents: [],
          });
        }
      });

      posts = Array.from(dbPostMap.values());
    }
  } catch (err) {
    console.error('Fallback to static posts due to DB query error', err);
    posts = ALL_BLOG_POSTS;
  }

  // Sort posts: latest blog first, older at last
  const sortedPosts = [...posts].sort((a, b) => {
    const timeA = new Date(a.rawDate || a.date).getTime();
    const timeB = new Date(b.rawDate || b.date).getTime();
    if (!isNaN(timeA) && !isNaN(timeB) && timeA !== timeB) {
      return timeB - timeA;
    }
    return (b.id || 0) - (a.id || 0);
  });

  const blogSchema = generateBlogCollectionSchema(sortedPosts, '/blogs/');
  const breadcrumbSchema = generateBreadcrumbSchema({
    breadcrumbs: [
      { name: 'Home', url: '/' },
      { name: 'Blogs & Knowledge Center' },
    ],
  });

  return (
    <>
      <JsonLdHead schema={blogSchema} />
      <JsonLdHead schema={breadcrumbSchema} />
      <BlogsView initialPosts={sortedPosts} />
    </>
  );
}
