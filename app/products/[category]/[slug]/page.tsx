import React from 'react';
import { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { PRODUCT_CATEGORIES, getProductBySlugs, getCategoryBySlug, ProductItem, ProductCategory } from '@/data/productsData';
import ProductDetailView from '@/components/products/ProductDetailView';
import prisma from '@/lib/prisma';
import JsonLdHead from '@/components/seo/JsonLdHead';
import { generateSchemaJsonLd, formatJsonLdScript, generateBreadcrumbSchema } from '@/lib/seo/schemaGenerator';

export const dynamic = 'force-dynamic';

interface PageProps {
  params: {
    category: string;
    slug: string;
  };
  searchParams?: {
    preview?: string;
  };
}

export function generateStaticParams() {
  const params: { category: string; slug: string }[] = [];
  PRODUCT_CATEGORIES.forEach((cat) => {
    cat.products.forEach((prod) => {
      params.push({
        category: cat.categorySlug,
        slug: prod.slug,
      });
    });
  });
  return params;
}

export async function generateMetadata({ params, searchParams }: PageProps): Promise<Metadata> {
  let result = getProductBySlugs(params.category, params.slug);

  if (!result) {
    for (const c of PRODUCT_CATEGORIES) {
      const found = c.products.find((p) => p.slug === params.slug);
      if (found) {
        result = { category: c, product: found };
        break;
      }
    }
  }

  if (!result) {
    try {
      const dbProduct = await prisma.product.findUnique({
        where: { slug: params.slug },
        include: { category: true },
      });
      if (dbProduct) {
        return {
          title: `${dbProduct.name} (${dbProduct.modelCode || 'Specs'}) — Technical Specifications | Neptune Automatic`,
          description: dbProduct.shortDesc || dbProduct.description || '',
          openGraph: {
            title: `${dbProduct.name} | Neptune Automatic`,
            description: dbProduct.shortDesc || '',
            images: dbProduct.imagesJson ? JSON.parse(dbProduct.imagesJson).slice(0, 1) : [],
          },
        };
      }
    } catch {}

    return {
      title: 'Product Not Found | Neptune Automatic',
    };
  }

  const { product, category } = result;

  return {
    title: `${product.name} (${product.modelCode}) — Technical Specifications | Neptune Automatic`,
    description: product.shortDesc || product.description,
    keywords: [
      product.name,
      product.modelCode,
      category.categoryName,
      category.division,
      'Neptune Automatic',
      'Technical Specifications',
      'Engineering Datasheet',
    ],
    openGraph: {
      title: `${product.name} | Neptune Automatic`,
      description: product.shortDesc,
      images: product.images.length > 0 ? [product.images[0]] : [],
    },
  };
}

export default async function ProductDetailPage({ params, searchParams }: PageProps) {
  let result = getProductBySlugs(params.category, params.slug);

  if (!result) {
    for (const c of PRODUCT_CATEGORIES) {
      const found = c.products.find((p) => p.slug === params.slug);
      if (found) {
        result = { category: c, product: found };
        break;
      }
    }
  }

  try {
    const dbProduct = await prisma.product.findUnique({
      where: { slug: params.slug },
      include: { category: true },
    });

    if (dbProduct && (dbProduct.status === 'published' || searchParams?.preview === 'true' || process.env.NODE_ENV !== 'production' || !result)) {
      let productImages: string[] = [];
      if (dbProduct.imagesJson) {
        try { productImages = JSON.parse(dbProduct.imagesJson); } catch {}
      }
      const heroImage = productImages[0] || '/assets/images/products/hero.jpg';

      let cat = result?.category || getCategoryBySlug(params.category);
      if (!cat) {
        cat = {
          categoryName: dbProduct.category?.name || 'Access Automation',
          categorySlug: params.category,
          division: 'Access Automation',
          divisionSlug: 'access-automation',
          title: `${dbProduct.name} | Neptune Automatic`,
          h1: dbProduct.name,
          tagline: 'Technical Engineering Specifications',
          description: dbProduct.shortDesc || '',
          heroImage: heroImage,
          highlights: [],
          overviewSpecs: [],
          products: [],
        };
      }

      // Parse specs into ProductSpec[]
      let specsList: { key: string; value: string }[] = [];
      if (dbProduct.specsJson) {
        try {
          const parsed = JSON.parse(dbProduct.specsJson);
          if (Array.isArray(parsed)) {
            specsList = parsed.map((item: any) => ({
              key: String(item.key || item.label || ''),
              value: String(item.value || ''),
            }));
          } else if (typeof parsed === 'object') {
            specsList = Object.entries(parsed).map(([key, value]) => ({
              key,
              value: String(value),
            }));
          }
        } catch {}
      }

      // Parse fast facts into FastFact[]
      let fastFactsList: { label: string; value: string }[] = [];
      if (dbProduct.fastFactsJson) {
        try {
          const facts = JSON.parse(dbProduct.fastFactsJson);
          if (Array.isArray(facts)) {
            fastFactsList = facts.map((f: any) => ({
              label: String(f.label || f.key || 'Specification'),
              value: String(f.value || f),
            }));
          }
        } catch {}
      }

      // Parse features into string[]
      let featuresArr: string[] = [];
      if (dbProduct.featuresJson) {
        try { featuresArr = JSON.parse(dbProduct.featuresJson); } catch {}
      }

      const activeProduct: ProductItem = result?.product ? {
        ...result.product,
        name: dbProduct.name,
        modelCode: dbProduct.modelCode || result.product.modelCode,
        shortDesc: dbProduct.shortDesc || result.product.shortDesc,
        description: dbProduct.description || result.product.description,
        images: productImages.length > 0 ? productImages : result.product.images,
        specs: specsList.length > 0 ? specsList : result.product.specs,
        fastFacts: fastFactsList.length > 0 ? fastFactsList : result.product.fastFacts,
        features: featuresArr.length > 0 ? featuresArr : result.product.features,
      } : {
        slug: dbProduct.slug,
        name: dbProduct.name,
        modelCode: dbProduct.modelCode || 'NAPL-SERIES',
        categorySlug: params.category,
        categoryName: dbProduct.category?.name || 'Access Automation',
        division: 'Access Automation',
        divisionSlug: 'access-automation',
        tagline: 'Technical Engineering Specifications',
        shortDesc: dbProduct.shortDesc || '',
        description: dbProduct.description || '',
        features: featuresArr,
        specs: specsList,
        images: productImages.length > 0 ? productImages : ['/assets/images/products/product-1.jpg'],
        fastFacts: fastFactsList,
      };

      // Fetch SEO Schema
      let schemaJson = '';
      try {
        const seo = await prisma.seoMetadata.findUnique({
          where: {
            entityType_entitySlug: {
              entityType: 'product',
              entitySlug: dbProduct.slug,
            },
          },
        });
        if (seo?.schemaJson) {
          schemaJson = seo.schemaJson;
        } else {
          const autoSchema = generateSchemaJsonLd('Product', {
            title: activeProduct.name,
            description: activeProduct.shortDesc || activeProduct.description,
            url: `/products/${params.category}/${activeProduct.slug}`,
            image: activeProduct.images[0],
            sku: activeProduct.modelCode,
          });
          schemaJson = formatJsonLdScript(autoSchema);
        }
      } catch {}

      const breadcrumbsSchema = generateBreadcrumbSchema({
        breadcrumbs: [
          { name: 'Home', url: '/' },
          { name: cat.categoryName, url: `/products/${params.category}/` },
          { name: activeProduct.name },
        ],
      });

      return (
        <>
          <JsonLdHead schema={schemaJson} />
          <JsonLdHead schema={breadcrumbsSchema} />
          <ProductDetailView category={cat} product={activeProduct} />
        </>
      );
    }
  } catch (err) {
    console.error('Error fetching product from db', err);
  }

  if (!result) {
    notFound();
  }

  const fallbackSchema = generateSchemaJsonLd('Product', {
    title: result.product.name,
    description: result.product.shortDesc || result.product.description,
    url: `/products/${params.category}/${result.product.slug}`,
    image: result.product.images[0],
    sku: result.product.modelCode,
  });

  const fallbackBreadcrumbs = generateBreadcrumbSchema({
    breadcrumbs: [
      { name: 'Home', url: '/' },
      { name: result.category.categoryName, url: `/products/${params.category}/` },
      { name: result.product.name },
    ],
  });

  return (
    <>
      <JsonLdHead schema={formatJsonLdScript(fallbackSchema)} />
      <JsonLdHead schema={fallbackBreadcrumbs} />
      <ProductDetailView category={result.category} product={result.product} />
    </>
  );
}
