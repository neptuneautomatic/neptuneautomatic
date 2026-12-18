import React from 'react';
import { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import {
  PRODUCT_CATEGORIES,
  PARENT_CATEGORIES,
  getCategoryBySlug,
  getParentCategoryBySlug,
  ProductCategory,
} from '@/data/productsData';
import CategoryDetailView from '@/components/products/CategoryDetailView';
import ParentCategoryDetailView from '@/components/products/ParentCategoryDetailView';
import ProductDetailView from '@/components/products/ProductDetailView';
import JsonLdHead from '@/components/seo/JsonLdHead';
import {
  buildCategoryJsonLd,
  buildParentDivisionJsonLd,
  buildProductBreadcrumbJsonLd,
  buildProductDetailJsonLd,
  buildCategoryFaqJsonLd,
} from '@/lib/seo/productSchemaHelper';
import prisma from '@/lib/prisma';
import {
  fetchAllMergedCategoriesFromDb,
  fetchMergedCategoryFromDb,
} from '@/lib/products/dbCategoryMapper';

export const dynamic = 'force-dynamic';

interface PageProps {
  params: {
    category: string;
  };
  searchParams?: {
    preview?: string;
  };
}

export function generateStaticParams() {
  const categoryParams = [
    ...PRODUCT_CATEGORIES.map((cat) => ({
      category: cat.categorySlug,
    })),
    { category: 'sliding-motor' },
    { category: 'vehicular-access-control' },
  ];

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
      alternates: {
        canonical: `/products/${params.category}`,
      },
      robots: {
        index: true,
        follow: true,
      },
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
        url: `/products/${params.category}`,
        images: [parentCategory.heroImage],
      },
      twitter: {
        card: 'summary_large_image',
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
    alternates: {
      canonical: `/products/${category.categorySlug}`,
    },
    robots: {
      index: true,
      follow: true,
    },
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
      url: `/products/${category.categorySlug}`,
      images: [category.heroImage],
    },
    twitter: {
      card: 'summary_large_image',
      title: `${category.categoryName} | Neptune Automatic`,
      description: category.description || category.tagline,
      images: [category.heroImage],
    },
  };
}

export default async function CategoryPage({ params, searchParams }: PageProps) {
  if (params.category === 'automatic-bollards') {
    redirect('/products/premium-high-security-bollards');
  }
  if (params.category === 'road-blocker') {
    redirect('/products/hostile-vehicle-mitigation/road-blocker/');
  }
  if (params.category === 'motors') {
    redirect('/products/gate-motors');
  }
  if (params.category === 'vehicular-access-control') {
    redirect('/products/hostile-vehicle-mitigation');
  }
  if (params.category === 'pedestrian-gates') {
    redirect('/products/pedestrian-entrance-control');
  }
  if (params.category === 'SwingBarriers') {
    redirect('/products/pedestrian-entrance-control/swing-barriers');
  }
  if (params.category === 'parking-management-system') {
    redirect('/products/parking-management-solutions');
  }
  if (params.category === 'traffic-signal-lights-flashing-lights') {
    redirect('/products/signal-and-flashing-lights');
  }
  if (params.category === 'strong-arm-barrier') {
    const strongArmCat = await fetchMergedCategoryFromDb(
      'strong-arm-barrier',
      getCategoryBySlug('strong-arm-barrier'),
      { includeDrafts: searchParams?.preview === 'true' }
    );
    if (strongArmCat && strongArmCat.products.length > 0) {
      const prod = strongArmCat.products[0];
      const productSchema = buildProductDetailJsonLd(
        prod,
        strongArmCat,
        '/products/strong-arm-barrier/'
      );
      const breadcrumbSchema = buildProductBreadcrumbJsonLd([
        { name: 'Home', url: '/' },
        { name: 'Products', url: '/products/' },
        { name: strongArmCat.division, url: `/products/${strongArmCat.divisionSlug}/` },
        { name: prod.name },
      ]);
      const faqSchema = buildCategoryFaqJsonLd('strong-arm-barrier', strongArmCat.categoryName);
      return (
        <>
          <JsonLdHead schema={productSchema} />
          <JsonLdHead schema={breadcrumbSchema} />
          <ProductDetailView category={strongArmCat} product={prod} />
          <JsonLdHead schema={faqSchema} />
        </>
      );
    }
  }
  const parentCategory = getParentCategoryBySlug(params.category);
  if (parentCategory) {
    const allDbCategories = await fetchAllMergedCategoriesFromDb();
    const divisionSchema = buildParentDivisionJsonLd(
      parentCategory,
      `/products/${params.category}/`
    );
    const breadcrumbSchema = buildProductBreadcrumbJsonLd([
      { name: 'Home', url: '/' },
      { name: 'Products', url: '/products/' },
      { name: parentCategory.name },
    ]);
    const faqSchema = buildCategoryFaqJsonLd(params.category, parentCategory.name);
    return (
      <>
        <JsonLdHead schema={divisionSchema} />
        <JsonLdHead schema={breadcrumbSchema} />
        <ParentCategoryDetailView parentCategory={parentCategory} dbCategories={allDbCategories} />
        <JsonLdHead schema={faqSchema} />
      </>
    );
  }

  const category = await fetchMergedCategoryFromDb(
    params.category,
    getCategoryBySlug(params.category),
    { includeDrafts: searchParams?.preview === 'true' }
  );

  if (!category) {
    notFound();
  }

  const categorySchema = buildCategoryJsonLd(category, `/products/${params.category}/`);
  const flagshipProductSchema =
    category.categorySlug === 'crash-rated-barrier' && category.products[0]
      ? buildProductDetailJsonLd(
          category.products[0],
          category,
          '/products/crash-rated-barrier/'
        )
      : null;
  const breadcrumbItems: { name: string; url?: string }[] = [
    { name: 'Home', url: '/' },
    { name: 'Products', url: '/products/' },
  ];
  if (
    category.divisionSlug &&
    category.divisionSlug !== 'access-control' &&
    category.divisionSlug !== category.categorySlug
  ) {
    breadcrumbItems.push({
      name: category.division,
      url: `/products/${category.divisionSlug}/`,
    });
  }
  breadcrumbItems.push({ name: category.categoryName });
  const breadcrumbSchema = buildProductBreadcrumbJsonLd(breadcrumbItems);

  const faqSchema = buildCategoryFaqJsonLd(category.categorySlug, category.categoryName);

  return (
    <>
      {flagshipProductSchema && <JsonLdHead schema={flagshipProductSchema} />}
      <JsonLdHead schema={categorySchema} />
      <JsonLdHead schema={breadcrumbSchema} />
      <CategoryDetailView category={category} />
      <JsonLdHead schema={faqSchema} />
    </>
  );
}

