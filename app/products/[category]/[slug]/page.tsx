import React from 'react';
import { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import {
  PRODUCT_CATEGORIES,
  PARENT_CATEGORIES,
  getProductBySlugs,
  getCategoryBySlug,
  getParentCategoryBySlug,
  ProductItem,
  ProductCategory,
} from '@/data/productsData';
import ProductDetailView from '@/components/products/ProductDetailView';
import CategoryDetailView from '@/components/products/CategoryDetailView';
import ParentCategoryDetailView from '@/components/products/ParentCategoryDetailView';
import prisma from '@/lib/prisma';
import {
  fetchAllMergedCategoriesFromDb,
  fetchMergedCategoryFromDb,
} from '@/lib/products/dbCategoryMapper';
import JsonLdHead from '@/components/seo/JsonLdHead';
import { generateBreadcrumbSchema } from '@/lib/seo/schemaGenerator';
import {
  buildCategoryJsonLd,
  buildParentDivisionJsonLd,
  buildProductBreadcrumbJsonLd,
  buildProductDetailJsonLd,
  buildCategoryFaqJsonLd,
} from '@/lib/seo/productSchemaHelper';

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

  // 1. Parent category + child category pairs (e.g. pedestrian-gates/tripod-turnstiles)
  PARENT_CATEGORIES.forEach((parent) => {
    (parent.categorySlugs || []).forEach((childSlug) => {
      if (childSlug.includes('/')) return;
      params.push({
        category: parent.slug,
        slug: childSlug,
      });
      (parent.aliases || []).forEach((alias) => {
        params.push({
          category: alias,
          slug: childSlug,
        });
      });
    });
  });

  // 2. Category + product slug pairs
  PRODUCT_CATEGORIES.forEach((cat) => {
    cat.products.forEach((prod) => {
      if (prod.listingOnly) return;
      params.push({
        category: cat.categorySlug,
        slug: prod.slug,
      });
    });
  });
  return params;
}

export async function generateMetadata({ params, searchParams }: PageProps): Promise<Metadata> {
  const isParent = getParentCategoryBySlug(params.category) || params.category === 'pedestrian-entrance-control';
  const subParent = getParentCategoryBySlug(params.slug);
  if (isParent && subParent) {
    return {
      title: subParent.title,
      description: subParent.description,
      openGraph: {
        title: subParent.title,
        description: subParent.description,
        images: [subParent.heroImage],
      },
    };
  }

  const subCategory = getCategoryBySlug(params.slug);

  if (isParent && subCategory) {
    return {
      title: `${subCategory.categoryName} — Turnkey Access Automation & Perimeter Security | Neptune Automatic`,
      description: subCategory.description || subCategory.tagline,
      keywords: [
        subCategory.categoryName,
        subCategory.division,
        'Neptune Automatic',
        'Access Automation',
        'Gate Automation India',
      ],
      openGraph: {
        title: `${subCategory.categoryName} | Neptune Automatic`,
        description: subCategory.description,
        images: [subCategory.heroImage],
      },
    };
  }

  const effectiveSlug =
    params.category === 'strong-arm-barrier' && params.slug === 'strong-arm-automatic-barrier'
      ? 'strong-arm-barrier'
      : params.slug;

  let result = getProductBySlugs(params.category, effectiveSlug);

  if (result?.product?.listingOnly) {
    notFound();
  }

  if (!result) {
    for (const c of PRODUCT_CATEGORIES) {
      const found = c.products.find((p) => p.slug === effectiveSlug);
      if (found) {
        result = { category: c, product: found };
        break;
      }
    }
  }

  if (!result) {
    try {
      const dbProduct = await prisma.product.findUnique({
        where: { slug: effectiveSlug },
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
    alternates: {
      canonical: `/products/${category.categorySlug}/${product.slug}`,
    },
    robots: {
      index: true,
      follow: true,
    },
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
      url: `/products/${category.categorySlug}/${product.slug}`,
      images: product.images.length > 0 ? [product.images[0]] : [],
    },
    twitter: {
      card: 'summary_large_image',
      title: `${product.name} | Neptune Automatic`,
      description: product.shortDesc,
      images: product.images.length > 0 ? [product.images[0]] : [],
    },
  };
}

export default async function ProductDetailPage({ params, searchParams }: PageProps) {
  if (
    params.category === 'strong-arm-barrier' &&
    (params.slug === 'strong-arm-barrier' || params.slug === 'strong-arm-automatic-barrier')
  ) {
    redirect('/products/strong-arm-barrier');
  }
  if ((params.category === 'motors' || params.category === 'gate-motors') && params.slug === 'gate-motor') {
    redirect(`/products/${params.category}/sliding-motor`);
  }
  if (params.category === 'pedestrian-gates') {
    const targetSlug = params.slug === 'SwingBarriers' ? 'swing-barriers' : params.slug;
    redirect(`/products/pedestrian-entrance-control/${targetSlug}`);
  }
  if (params.category === 'pedestrian-entrance-control' && params.slug === 'SwingBarriers') {
    redirect('/products/pedestrian-entrance-control/swing-barriers');
  }
  if (
    (params.category === 'vehicular-access-control' || params.category === 'hostile-vehicle-mitigation') &&
    (params.slug === 'tyre-killer' || params.slug === 'automatic-tyre-killer')
  ) {
    redirect(`/products/${params.category}/hydraulic-electro-mechanical-tyre-killer`);
  }
  if (params.category === 'automatic-bollards') {
    const targetSlug =
      params.slug === 'powershield-removable-fixed-bollard-ps-50-k4'
        ? 'high-security-automatic-bollard'
        : params.slug;
    redirect(`/products/premium-high-security-bollards/${targetSlug}`);
  }
  if (
    params.category === 'premium-high-security-bollards' &&
    params.slug === 'powershield-removable-fixed-bollard-ps-50-k4'
  ) {
    redirect('/products/premium-high-security-bollards/high-security-automatic-bollard');
  }
  if (
    (params.category === 'vehicular-access-control' || params.category === 'hostile-vehicle-mitigation') &&
    (params.slug === 'bollard' || params.slug === 'automatic-bollard')
  ) {
    redirect('/products/premium-high-security-bollards');
  }
  if (params.category === 'flap-barrier' && params.slug === 'flap-barrier') {
    redirect('/products/flap-barrier/automatic-speed-blade-asb-202');
  }
  if (params.category === 'flap-barrier' && params.slug === 'flap-barriers-manufacturer') {
    redirect('/products/flap-barrier/compact-automatic-speed-blade-sb-202');
  }
  if (params.category === 'swing-barriers' && params.slug === 'automatic-speed-gate') {
    redirect('/products/swing-barriers/automatic-speed-gate-st-303');
  }
  if (params.category === 'swing-barriers' && params.slug === 'speed-gates-st-600') {
    redirect('/products/swing-barriers/automatic-speed-gates-st-600');
  }
  if (params.category === 'parking-management-system') {
    redirect(`/products/parking-management-solutions/${params.slug}`);
  }
  if (params.category === 'traffic-signal-lights-flashing-lights') {
    redirect(`/products/signal-and-flashing-lights/${params.slug}`);
  }

  const isParent = getParentCategoryBySlug(params.category) || params.category === 'pedestrian-entrance-control';
  const subParent = getParentCategoryBySlug(params.slug);

  if (isParent && subParent) {
    const allDbCategories = await fetchAllMergedCategoriesFromDb();
    const divisionSchema = buildParentDivisionJsonLd(
      subParent,
      `/products/${params.category}/${params.slug}/`
    );
    const parentObj = getParentCategoryBySlug(params.category);
    const breadcrumbSchema = buildProductBreadcrumbJsonLd([
      { name: 'Home', url: '/' },
      { name: 'Products', url: '/products/' },
      { name: parentObj?.name || params.category, url: `/products/${params.category}/` },
      { name: subParent.name },
    ]);
    const faqSchema = buildCategoryFaqJsonLd(params.slug, subParent.name);
    return (
      <>
        <JsonLdHead schema={divisionSchema} />
        <JsonLdHead schema={breadcrumbSchema} />
        <ParentCategoryDetailView parentCategory={subParent} dbCategories={allDbCategories} />
        <JsonLdHead schema={faqSchema} />
      </>
    );
  }

  const staticSubCategory = getCategoryBySlug(params.slug);

  if (isParent && staticSubCategory) {
    const subCategory =
      (await fetchMergedCategoryFromDb(params.slug, staticSubCategory, {
        includeDrafts: searchParams?.preview === 'true',
      })) ||
      staticSubCategory;

    const categorySchema = buildCategoryJsonLd(
      subCategory,
      `/products/${params.category}/${params.slug}/`
    );
    const parentObj = getParentCategoryBySlug(params.category);
    const breadcrumbSchema = buildProductBreadcrumbJsonLd([
      { name: 'Home', url: '/' },
      { name: 'Products', url: '/products/' },
      { name: parentObj?.name || params.category, url: `/products/${params.category}/` },
      { name: subCategory.categoryName },
    ]);

    const faqSchema = buildCategoryFaqJsonLd(subCategory.categorySlug, subCategory.categoryName);

    return (
      <>
        <JsonLdHead schema={categorySchema} />
        <JsonLdHead schema={breadcrumbSchema} />
        <CategoryDetailView category={subCategory} />
        <JsonLdHead schema={faqSchema} />
      </>
    );
  }

  const effectiveSlug =
    params.category === 'strong-arm-barrier' && params.slug === 'strong-arm-automatic-barrier'
      ? 'strong-arm-barrier'
      : params.slug;

  let result = getProductBySlugs(params.category, effectiveSlug);

  if (result?.product?.listingOnly) {
    notFound();
  }

  if (!result) {
    for (const c of PRODUCT_CATEGORIES) {
      const found = c.products.find((p) => p.slug === effectiveSlug);
      if (found) {
        result = { category: c, product: found };
        break;
      }
    }
  }

  try {
    const dbProduct = await prisma.product.findUnique({
      where: { slug: effectiveSlug },
      include: { category: true },
    });

    if (dbProduct && dbProduct.status !== 'published' && searchParams?.preview !== 'true') {
      notFound();
    }

    if (dbProduct && (dbProduct.status === 'published' || searchParams?.preview === 'true')) {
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
      let specsList: { key: string; value: string; value2?: string }[] = [];
      if (dbProduct.specsJson) {
        try {
          const parsed = JSON.parse(dbProduct.specsJson);
          if (Array.isArray(parsed)) {
            specsList = parsed.map((item: any) => ({
              key: String(item.key || item.label || ''),
              value: String(item.value || ''),
              ...(item.value2 ? { value2: String(item.value2) } : {}),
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

      // Parse downloads into { label, type, url }[]
      let downloadsArr: { label: string; type?: string; url: string }[] = [];
      if (dbProduct.downloadsJson) {
        try {
          const parsedDl = JSON.parse(dbProduct.downloadsJson);
          if (Array.isArray(parsedDl)) downloadsArr = parsedDl;
        } catch {}
      }
      const dbBrochureUrl =
        dbProduct.brochureUrl || dbProduct.datasheetUrl || downloadsArr[0]?.url || undefined;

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
        brochureUrl: dbBrochureUrl || result.product.brochureUrl,
        downloads: downloadsArr.length > 0 ? downloadsArr : result.product.downloads,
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
        brochureUrl: dbBrochureUrl,
        downloads: downloadsArr.length > 0 ? downloadsArr : undefined,
      };

      // Fetch SEO Schema
      let schemaPayload: string | Record<string, any> | null = null;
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
          schemaPayload = seo.schemaJson;
        }
      } catch {}

      if (!schemaPayload) {
        schemaPayload = buildProductDetailJsonLd(
          activeProduct,
          cat,
          `/products/${params.category}/${activeProduct.slug}/`
        );
      }

      const breadcrumbsSchema = generateBreadcrumbSchema({
        breadcrumbs: [
          { name: 'Home', url: '/' },
          { name: cat.categoryName, url: `/products/${params.category}/` },
          { name: activeProduct.name },
        ],
      });

      return (
        <>
          <JsonLdHead schema={schemaPayload} />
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

  const fallbackSchema = buildProductDetailJsonLd(
    result.product,
    result.category,
    `/products/${params.category}/${result.product.slug}/`
  );

  const fallbackBreadcrumbs = generateBreadcrumbSchema({
    breadcrumbs: [
      { name: 'Home', url: '/' },
      { name: result.category.categoryName, url: `/products/${params.category}/` },
      { name: result.product.name },
    ],
  });

  return (
    <>
      <JsonLdHead schema={fallbackSchema} />
      <JsonLdHead schema={fallbackBreadcrumbs} />
      <ProductDetailView category={result.category} product={result.product} />
    </>
  );
}
