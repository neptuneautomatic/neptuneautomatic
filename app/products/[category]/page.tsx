import React from 'react';
import { Metadata } from 'next';
import { notFound } from 'next/navigation';
import {
  PRODUCT_CATEGORIES,
  PARENT_CATEGORIES,
  getCategoryBySlug,
  getParentCategoryBySlug,
  ProductCategory,
  ProductItem,
} from '@/data/productsData';
import CategoryDetailView from '@/components/products/CategoryDetailView';
import ParentCategoryDetailView from '@/components/products/ParentCategoryDetailView';
import prisma from '@/lib/prisma';

interface PageProps {
  params: {
    category: string;
  };
  searchParams?: {
    preview?: string;
  };
}

export function generateStaticParams() {
  const categoryParams = PRODUCT_CATEGORIES.map((cat) => ({
    category: cat.categorySlug,
  }));

  const parentCategoryParams = PARENT_CATEGORIES.flatMap((p) => [
    { category: p.slug },
    ...(p.aliases || []).map((alias) => ({ category: alias })),
  ]);

  return [...categoryParams, ...parentCategoryParams];
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const parentCategory = getParentCategoryBySlug(params.category);
  if (parentCategory) {
    return {
      title: parentCategory.title,
      description: parentCategory.description,
      keywords: [
        parentCategory.name,
        'Neptune Automatic',
        'Access Automation India',
        'Industrial Security Hardware',
        'Enterprise Turnkey Systems',
      ],
      openGraph: {
        title: parentCategory.title,
        description: parentCategory.description,
        images: [parentCategory.heroImage],
      },
    };
  }

  let category = getCategoryBySlug(params.category);
  if (!category) {
    try {
      const dbCat = await prisma.productCategory.findUnique({
        where: { slug: params.category },
      });
      if (dbCat) {
        return {
          title: `${dbCat.name} — Turnkey Access Automation & Perimeter Security | Neptune Automatic`,
          description: dbCat.description || 'Enterprise grade access automation and security systems.',
          openGraph: {
            title: `${dbCat.name} | Neptune Automatic`,
            description: dbCat.description || '',
            images: dbCat.heroImage ? [dbCat.heroImage] : [],
          },
        };
      }
    } catch {}

    return {
      title: 'Product Category Not Found | Neptune Automatic',
    };
  }

  return {
    title: `${category.categoryName} — Turnkey Access Automation & Perimeter Security | Neptune Automatic`,
    description: category.description || category.tagline,
    keywords: [
      category.categoryName,
      category.division,
      'Neptune Automatic',
      'Industrial Access Control',
      'Security Automation India',
    ],
    openGraph: {
      title: `${category.categoryName} | Neptune Automatic`,
      description: category.description,
      images: [category.heroImage],
    },
  };
}

export default async function CategoryPage({ params, searchParams }: PageProps) {
  const parentCategory = getParentCategoryBySlug(params.category);
  if (parentCategory) {
    return <ParentCategoryDetailView parentCategory={parentCategory} />;
  }

  let category = getCategoryBySlug(params.category);

  try {
    const dbCat = await prisma.productCategory.findUnique({
      where: { slug: params.category },
      include: {
        products: true,
      },
    });

    if (dbCat) {
      const mappedProducts: ProductItem[] = dbCat.products.map((p) => {
        let imgs: string[] = [];
        if (p.imagesJson) {
          try { imgs = JSON.parse(p.imagesJson); } catch {}
        }
        let specs: { key: string; value: string }[] = [];
        if (p.specsJson) {
          try { specs = JSON.parse(p.specsJson); } catch {}
        }
        let features: string[] = [];
        if (p.featuresJson) {
          try { features = JSON.parse(p.featuresJson); } catch {}
        }
        let fastFacts: { label: string; value: string }[] = [];
        if (p.fastFactsJson) {
          try { fastFacts = JSON.parse(p.fastFactsJson); } catch {}
        }
        return {
          slug: p.slug,
          name: p.name,
          modelCode: p.modelCode || 'STD',
          categorySlug: dbCat.slug,
          categoryName: dbCat.name,
          division: dbCat.division || 'Access Automation',
          divisionSlug: dbCat.divisionSlug || 'access-automation',
          tagline: p.tagline || '',
          shortDesc: p.shortDesc || '',
          description: p.description || '',
          features: features,
          specs: specs,
          images: imgs.length > 0 ? imgs : ['/assets/images/products/hero.jpg'],
          fastFacts: fastFacts,
          brochureUrl: p.brochureUrl || undefined,
        };
      });

      if (category) {
        category = {
          ...category,
          categoryName: dbCat.name || category.categoryName,
          title: `${dbCat.name} | Neptune Automatic`,
          h1: dbCat.name,
          description: dbCat.description || category.description,
          heroImage: dbCat.heroImage || category.heroImage,
          products: mappedProducts.length > 0 ? mappedProducts : category.products,
        };
      } else {
        category = {
          categorySlug: dbCat.slug,
          categoryName: dbCat.name,
          division: dbCat.division || 'Access Automation',
          divisionSlug: dbCat.divisionSlug || 'access-automation',
          title: `${dbCat.name} | Neptune Automatic`,
          h1: dbCat.name,
          tagline: dbCat.tagline || 'Engineered Access Control & Security Systems',
          description: dbCat.description || '',
          heroImage: dbCat.heroImage || '/assets/images/products/hero.jpg',
          highlights: ['Industrial Duty Cycle', 'Heavy Duty Steel Chassis', 'Turnkey Integration'],
          overviewSpecs: [],
          products: mappedProducts,
        };
      }
    }
  } catch (err) {
    console.error('Error fetching category from db:', err);
  }

  if (!category) {
    notFound();
  }

  return <CategoryDetailView category={category} />;
}

