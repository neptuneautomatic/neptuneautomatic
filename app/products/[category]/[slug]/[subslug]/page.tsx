import React from 'react';
import { Metadata } from 'next';
import { notFound } from 'next/navigation';
import {
  getCategoryBySlug,
  getParentCategoryBySlug,
  getProductBySlugs,
} from '@/data/productsData';
import CategoryDetailView from '@/components/products/CategoryDetailView';
import ProductDetailView from '@/components/products/ProductDetailView';
import JsonLdHead from '@/components/seo/JsonLdHead';
import { fetchMergedCategoryFromDb } from '@/lib/products/dbCategoryMapper';
import {
  buildCategoryJsonLd,
  buildProductBreadcrumbJsonLd,
  buildProductDetailJsonLd,
  buildCategoryFaqJsonLd,
} from '@/lib/seo/productSchemaHelper';

export const dynamic = 'force-dynamic';

interface PageProps {
  params: {
    category: string;
    slug: string;
    subslug: string;
  };
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const subCategory = getCategoryBySlug(params.subslug);
  if (subCategory) {
    return {
      title: subCategory.title,
      description: subCategory.description || subCategory.tagline,
      openGraph: {
        title: `${subCategory.categoryName} | Neptune Automatic`,
        description: subCategory.description,
        images: [subCategory.heroImage],
      },
    };
  }

  const found = getProductBySlugs(params.slug, params.subslug);
  if (found) {
    return {
      title: `${found.product.name} (${found.product.modelCode}) — Technical Specifications | Neptune Automatic`,
      description: found.product.shortDesc || found.product.description,
    };
  }

  return {
    title: 'Product Not Found | Neptune Automatic',
  };
}

export default async function NestedSubCategoryPage({ params }: PageProps) {
  const isParent = Boolean(getParentCategoryBySlug(params.category));
  const isSubParent = Boolean(getParentCategoryBySlug(params.slug));

  if (isParent && isSubParent) {
    const staticCat = getCategoryBySlug(params.subslug);
    if (staticCat) {
      const mergedCat =
        (await fetchMergedCategoryFromDb(params.subslug, staticCat)) || staticCat;
      const categorySchema = buildCategoryJsonLd(
        mergedCat,
        `/products/${params.category}/${params.slug}/${params.subslug}/`
      );
      const breadcrumbSchema = buildProductBreadcrumbJsonLd([
        { name: 'Home', url: '/' },
        { name: 'Products', url: '/products/' },
        { name: getParentCategoryBySlug(params.category)?.name || params.category, url: `/products/${params.category}/` },
        { name: getParentCategoryBySlug(params.slug)?.name || params.slug, url: `/products/${params.category}/${params.slug}/` },
        { name: mergedCat.categoryName },
      ]);
      const faqSchema = buildCategoryFaqJsonLd(mergedCat.categorySlug, mergedCat.categoryName);
      return (
        <>
          <JsonLdHead schema={categorySchema} />
          <JsonLdHead schema={breadcrumbSchema} />
          <CategoryDetailView category={mergedCat} />
          <JsonLdHead schema={faqSchema} />
        </>
      );
    }
  }

  const found = getProductBySlugs(params.slug, params.subslug);
  if (found) {
    const productSchema = buildProductDetailJsonLd(
      found.product,
      found.category,
      `/products/${params.category}/${params.slug}/${params.subslug}/`
    );
    const breadcrumbSchema = buildProductBreadcrumbJsonLd([
      { name: 'Home', url: '/' },
      { name: 'Products', url: '/products/' },
      { name: found.category.categoryName, url: `/products/${params.category}/${params.slug}/` },
      { name: found.product.name },
    ]);
    return (
      <>
        <JsonLdHead schema={productSchema} />
        <JsonLdHead schema={breadcrumbSchema} />
        <ProductDetailView category={found.category} product={found.product} />
      </>
    );
  }

  notFound();
}
