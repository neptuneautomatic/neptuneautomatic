import prisma from '@/lib/prisma';
import {
  FastFact,
  PRODUCT_CATEGORIES,
  ProductCategory,
  ProductItem,
  ProductSpec,
  resolveCanonicalCategorySlug,
} from '@/data/productsData';

function parseJsonArray<T>(raw: string | null | undefined, fallback: T[]): T[] {
  if (!raw) return fallback;
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as T[]) : fallback;
  } catch {
    return fallback;
  }
}

function mapDbProductToItem(
  p: any,
  categorySlug: string,
  categoryName: string,
  division: string,
  divisionSlug: string,
  staticProd?: ProductItem
): ProductItem {
  const imgs = parseJsonArray<string>(p.imagesJson, []);
  const specs = parseJsonArray<ProductSpec>(p.specsJson, []);
  const features = parseJsonArray<string>(p.featuresJson, []);
  const fastFacts = parseJsonArray<FastFact>(p.fastFactsJson, []);
  const benefits = parseJsonArray<string>(p.benefitsJson, []);
  const applications = parseJsonArray<string>(p.applicationsJson, []);
  const downloads = parseJsonArray<{ label: string; type?: string; url: string }>(p.downloadsJson, []);
  const faqs = parseJsonArray<{ question: string; answer: string }>(p.faqsJson, []);
  let enquiryConfig: { buttonText?: string; buttonUrl?: string; formSlug?: string } | undefined;
  try {
    if (p.enquiryConfigJson) enquiryConfig = JSON.parse(p.enquiryConfigJson);
  } catch {}

  return {
    slug: p.slug,
    name: p.name,
    modelCode: p.modelCode || staticProd?.modelCode || 'STD',
    categorySlug,
    categoryName,
    division: p.division || division || 'Access Automation',
    divisionSlug: p.divisionSlug || divisionSlug || 'access-automation',
    tagline: p.tagline || staticProd?.tagline || '',
    shortDesc: p.shortDesc || staticProd?.shortDesc || '',
    description: p.description || staticProd?.description || '',
    subCategory: staticProd?.subCategory,
    features: features.length > 0 ? features : staticProd?.features || [],
    specs: specs.length > 0 ? specs : staticProd?.specs || [],
    images:
      imgs.length > 0
        ? imgs
        : staticProd?.images?.length
          ? staticProd.images
          : ['/assets/images/products/hero.jpg'],
    fastFacts: fastFacts.length > 0 ? fastFacts : staticProd?.fastFacts || [],
    brochureUrl: p.brochureUrl || p.datasheetUrl || downloads[0]?.url || staticProd?.brochureUrl || undefined,
    benefits: benefits.length > 0 ? benefits : undefined,
    applications: applications.length > 0 ? applications : undefined,
    operatingInfo: p.operatingInfo || undefined,
    downloads: downloads.length > 0 ? downloads : undefined,
    enquiryConfig,
    faqs: faqs.length > 0 ? faqs : undefined,
  };
}

function mergeDbCategoryRecord(
  dbCat: any,
  rawSlug: string,
  baseCategory?: ProductCategory,
  includeDrafts = false
): ProductCategory {
  const canonicalSlug = resolveCanonicalCategorySlug(rawSlug);
  const isAlias = canonicalSlug !== rawSlug;

  const staticBySlug = new Map(
    (baseCategory?.products || []).map((p) => [p.slug, p])
  );

  const allDbProducts: any[] = Array.isArray(dbCat.products) ? dbCat.products : [];
  const allDbSlugs = new Set(allDbProducts.map((p) => p.slug));

  const visibleDbProducts = includeDrafts
    ? allDbProducts
    : allDbProducts.filter((p) => p.status === 'published');

  const mappedProducts: ProductItem[] = visibleDbProducts.map((p) =>
    mapDbProductToItem(
      p,
      isAlias ? rawSlug : dbCat.slug,
      isAlias && baseCategory ? baseCategory.categoryName : dbCat.name,
      dbCat.division || baseCategory?.division || 'Access Automation',
      dbCat.divisionSlug || baseCategory?.divisionSlug || 'access-automation',
      staticBySlug.get(p.slug)
    )
  );

  if (baseCategory) {
    const missingStaticProducts = baseCategory.products
      .filter((p) => !allDbSlugs.has(p.slug))
      .map((p) => ({
        ...p,
        categorySlug: isAlias ? rawSlug : baseCategory.categorySlug,
      }));

    const mergedProducts = [...mappedProducts, ...missingStaticProducts];

    return {
      ...baseCategory,
      categoryName: isAlias
        ? baseCategory.categoryName
        : dbCat.name || baseCategory.categoryName,
      division: dbCat.division || baseCategory.division,
      divisionSlug: dbCat.divisionSlug || baseCategory.divisionSlug,
      title: isAlias
        ? baseCategory.title
        : dbCat.title || `${dbCat.name} | Neptune Automatic`,
      h1: isAlias ? baseCategory.h1 : dbCat.h1 || dbCat.name,
      tagline: dbCat.tagline || baseCategory.tagline,
      description: dbCat.description || baseCategory.description,
      heroImage: dbCat.heroImage || baseCategory.heroImage,
      products: mergedProducts,
    };
  }

  return {
    categorySlug: dbCat.slug,
    categoryName: dbCat.name,
    division: dbCat.division || 'Access Automation',
    divisionSlug: dbCat.divisionSlug || 'access-automation',
    title: dbCat.title || `${dbCat.name} | Neptune Automatic`,
    h1: dbCat.h1 || dbCat.name,
    tagline: dbCat.tagline || 'Engineered Access Control & Security Systems',
    description: dbCat.description || '',
    heroImage: dbCat.heroImage || '/assets/images/products/hero.jpg',
    highlights: parseJsonArray<string>(dbCat.highlightsJson, [
      'Industrial Duty Cycle',
      'Heavy Duty Steel Chassis',
      'Turnkey Integration',
    ]),
    overviewSpecs: parseJsonArray<ProductSpec>(dbCat.overviewSpecsJson, []),
    products: mappedProducts,
  };
}

/**
 * Fetches a ProductCategory and its ordered published products from Prisma, merging
 * DB records onto static `baseCategory` metadata and preserving `subCategory`
 * grouping from static catalog definitions. Draft/archived DB products stay hidden.
 */
export async function fetchMergedCategoryFromDb(
  rawSlug: string,
  baseCategory?: ProductCategory,
  options?: { includeDrafts?: boolean }
): Promise<ProductCategory | undefined> {
  const canonicalSlug = resolveCanonicalCategorySlug(rawSlug);
  const includeDrafts = Boolean(options?.includeDrafts);

  try {
    const dbCat = await prisma.productCategory.findUnique({
      where: { slug: canonicalSlug },
      include: {
        products: {
          orderBy: { orderIndex: 'asc' },
        },
      },
    });

    if (!dbCat) {
      return baseCategory;
    }

    return mergeDbCategoryRecord(dbCat, rawSlug, baseCategory, includeDrafts);
  } catch (err) {
    console.error('Error fetching category from db:', err);
    return baseCategory;
  }
}

/**
 * Fetches all ProductCategories with published products from Prisma, merged with
 * static PRODUCT_CATEGORIES so newly added categories/products and admin edits
 * appear live on /products and division pages.
 */
export async function fetchAllMergedCategoriesFromDb(): Promise<ProductCategory[]> {
  try {
    const dbCats = await prisma.productCategory.findMany({
      orderBy: { orderIndex: 'asc' },
      include: {
        products: {
          orderBy: { orderIndex: 'asc' },
        },
      },
    });

    if (!dbCats || dbCats.length === 0) {
      return PRODUCT_CATEGORIES;
    }

    const staticMap = new Map(
      PRODUCT_CATEGORIES.map((c) => [c.categorySlug, c])
    );

    const seenSlugs = new Set<string>();
    const merged: ProductCategory[] = [];

    for (const dbCat of dbCats) {
      if (dbCat.slug === 'pedestrian-gates' && dbCat.products.length === 0) {
        continue;
      }
      seenSlugs.add(dbCat.slug);
      const base = staticMap.get(dbCat.slug);
      merged.push(mergeDbCategoryRecord(dbCat, dbCat.slug, base, false));
    }

    for (const staticCat of PRODUCT_CATEGORIES) {
      if (!seenSlugs.has(staticCat.categorySlug)) {
        merged.push(staticCat);
      }
    }

    return merged;
  } catch (err) {
    console.error('Error fetching all categories from db:', err);
    return PRODUCT_CATEGORIES;
  }
}
