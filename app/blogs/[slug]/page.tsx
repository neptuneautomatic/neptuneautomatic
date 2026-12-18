import React from 'react';
import { Metadata } from 'next';
import { notFound } from 'next/navigation';
import BlogDetailView from '@/components/blogs/BlogDetailView';
import { getBlogPostBySlug, getAllBlogSlugs, BlogPost } from '@/data/blogsData';
import prisma from '@/lib/prisma';
import JsonLdHead from '@/components/seo/JsonLdHead';
import { generateSchemaJsonLd, formatJsonLdScript, generateBreadcrumbSchema } from '@/lib/seo/schemaGenerator';
import { runScheduledPublishingIfDue } from '@/lib/cms/scheduler';

export const dynamic = 'force-dynamic';

interface PageProps {
  params: {
    slug: string;
  };
  searchParams?: {
    preview?: string;
  };
}

export function generateStaticParams() {
  return getAllBlogSlugs().map((slug) => ({
    slug,
  }));
}

export async function generateMetadata({ params, searchParams }: PageProps): Promise<Metadata> {
  let post = getBlogPostBySlug(params.slug);

  try {
    const dbPost = await prisma.post.findUnique({
      where: { slug: params.slug },
      include: {
        categories: { include: { category: true } },
      },
    });
    if (dbPost && dbPost.status !== 'published' && searchParams?.preview !== 'true') {
      notFound();
    }

    if (dbPost && (dbPost.status === 'published' || searchParams?.preview === 'true')) {
      return {
        title: `${dbPost.title} | Neptune Automatic Blog`,
        description: dbPost.excerpt || 'Technical insights and access automation whitepapers from Neptune Automatic.',
        openGraph: {
          title: dbPost.title,
          description: dbPost.excerpt || '',
          type: 'article',
          images: dbPost.featuredImage ? [{ url: dbPost.featuredImage }] : [],
        },
      };
    }
  } catch {
    // fallback below
  }

  if (!post) {
    return {
      title: 'Blog Article Not Found | Neptune Automatic',
      description: 'The requested engineering blog article could not be located.',
    };
  }

  return {
    title: `${post.title} | Neptune Automatic Blog`,
    description: post.excerpt,
    alternates: {
      canonical: `/blogs/${post.slug}`,
    },
    robots: {
      index: true,
      follow: true,
    },
    keywords: [
      post.category,
      'Neptune Automatic Blog',
      'Access Automation India',
      'Smart Parking Technology',
      'Crash Bollards',
      'Boom Barrier Systems',
    ],
    openGraph: {
      title: post.title,
      description: post.excerpt,
      url: `/blogs/${post.slug}`,
      type: 'article',
      publishedTime: post.rawDate,
      authors: [post.author],
      images: [
        {
          url: post.image,
          width: 1200,
          height: 630,
          alt: post.title,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: post.title,
      description: post.excerpt,
      images: [post.image],
    },
  };
}

export default async function BlogPostPage({ params, searchParams }: PageProps) {
  await runScheduledPublishingIfDue();
  let post: BlogPost | undefined = getBlogPostBySlug(params.slug);

  try {
    const dbPost = await prisma.post.findUnique({
      where: { slug: params.slug },
      include: {
        categories: { include: { category: true } },
        authorProfile: true,
      },
    });

    if (dbPost && (dbPost.deletedAt || (dbPost.status !== 'published' && searchParams?.preview !== 'true'))) {
      notFound();
    }

    if (dbPost && (dbPost.status === 'published' || searchParams?.preview === 'true')) {
      const catName = dbPost.categories[0]?.category.name || (post ? post.category : 'Access Automation');
      const formattedDate = dbPost.publishedAt
        ? new Date(dbPost.publishedAt).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })
        : new Date(dbPost.createdAt).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });

      let parsedTakeaways: string[] | undefined = undefined;
      if (dbPost.keyTakeaways) {
        try {
          if (dbPost.keyTakeaways.trim().startsWith('[')) {
            const arr = JSON.parse(dbPost.keyTakeaways);
            if (Array.isArray(arr) && arr.length > 0) {
              parsedTakeaways = arr.map(String).filter(Boolean);
            }
          }
        } catch {}
        if (!parsedTakeaways) {
          parsedTakeaways = dbPost.keyTakeaways
            .split('\n')
            .map((s: string) => s.replace(/^[•\-\*]\s*/, '').trim())
            .filter(Boolean);
        }
      }

      const resolvedAuthorProfile =
        dbPost.authorProfile && dbPost.authorProfile.isActive
          ? {
              slug: dbPost.authorProfile.slug,
              displayName: dbPost.authorProfile.displayName,
              photoUrl: dbPost.authorProfile.photoUrl,
              designation: dbPost.authorProfile.designation,
              shortBio: dbPost.authorProfile.shortBio,
            }
          : null;

      if (post) {
        post = {
          ...post,
          title: dbPost.title,
          excerpt: dbPost.excerpt || post.excerpt,
          contentHtml: dbPost.contentHtml || post.contentHtml,
          category: catName,
          image: dbPost.featuredImage || post.image,
          readTime: dbPost.readTime || post.readTime,
          author: resolvedAuthorProfile?.displayName || dbPost.authorName || post.author,
          authorProfile: resolvedAuthorProfile,
          keyTakeaways: parsedTakeaways && parsedTakeaways.length > 0 ? parsedTakeaways : post.keyTakeaways,
        };
      } else {
        post = {
          id: 9999,
          slug: dbPost.slug,
          title: dbPost.title,
          category: catName,
          date: formattedDate,
          rawDate: dbPost.createdAt.toISOString(),
          readTime: dbPost.readTime || '5 min read',
          image: dbPost.featuredImage || '/assets/images/blog/blog-1.jpg',
          excerpt: dbPost.excerpt || '',
          author: resolvedAuthorProfile?.displayName || dbPost.authorName || 'Neptune Editorial',
          authorProfile: resolvedAuthorProfile,
          contentHtml: dbPost.contentHtml || '',
          keyTakeaways: parsedTakeaways,
          tableOfContents: [],
        };
      }
    }
  } catch (err) {
    console.error('Error fetching post from db', err);
  }

  if (!post) {
    notFound();
  }

  // Fetch SEO Schema
  let schemaJson = '';
  try {
    const seo = await prisma.seoMetadata.findUnique({
      where: {
        entityType_entitySlug: {
          entityType: 'post',
          entitySlug: params.slug,
        },
      },
    });
    if (seo?.schemaJson) {
      schemaJson = seo.schemaJson;
    }
  } catch {}

  if (!schemaJson) {
    const autoSchema = generateSchemaJsonLd('BlogPosting', {
      title: post.title,
      description: post.excerpt,
      url: `/blogs/${post.slug}/`,
      image: post.image,
      authorName: post.author,
      datePublished: post.rawDate,
    });
    schemaJson = formatJsonLdScript(autoSchema);
  }

  const breadcrumbsSchema = generateBreadcrumbSchema({
    breadcrumbs: [
      { name: 'Home', url: '/' },
      { name: 'Blogs & Insights', url: '/blogs/' },
      { name: post.title },
    ],
  });

  return (
    <>
      <JsonLdHead schema={schemaJson} />
      <JsonLdHead schema={breadcrumbsSchema} />
      <BlogDetailView post={post} />
    </>
  );
}
