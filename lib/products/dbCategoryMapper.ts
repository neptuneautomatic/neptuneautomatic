import prisma from '@/lib/prisma';
import {
  FastFact,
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

/**
 * Fetches a ProductCategory and its ordered products from Prisma, merging
 * DB records onto static `baseCategory` metadata and preserving `subCategory`
 * grouping from static catalog definitions (not stored as a DB column).
 */
export async function fetchMergedCategoryFromDb(
  rawSlug: string,
  baseCategory?: ProductCategory
): Promise<ProductCategory | undefined> {
  const canonicalSlug = resolveCanonicalCategorySlug(rawSlug);
  const isAlias = canonicalSlug !== rawSlug;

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

    const staticBySlug = new Map(
      (baseCategory?.products || []).map((p) => [p.slug, p])
    );

    const mappedProducts: ProductItem[] = dbCat.products.map((p) => {
      const staticProd = staticBySlug.get(p.slug);
      const imgs = parseJsonArray<string>(p.imagesJson, []);
      return {
        slug: p.slug,
        name: p.name,
        modelCode: p.modelCode || 'STD',
        categorySlug: isAlias ? rawSlug : dbCat.slug,
        categoryName:
          isAlias && baseCategory ? baseCategory.categoryName : dbCat.name,
        division: dbCat.division || 'Access Automation',
        divisionSlug: dbCat.divisionSlug || 'access-automation',
        tagline: p.tagline || '',
        shortDesc: p.shortDesc || '',
        description: p.description || '',
        subCategory: staticProd?.subCategory,
        features: parseJsonArray<string>(p.featuresJson, []),
        specs: parseJsonArray<ProductSpec>(p.specsJson, []),
        images:
          imgs.length > 0
            ? imgs
            : staticProd?.images?.length
              ? staticProd.images
              : ['/assets/images/products/hero.jpg'],
        fastFacts: parseJsonArray<FastFact>(p.fastFactsJson, []),
        brochureUrl: p.brochureUrl || undefined,
      };
    });

    if (baseCategory) {
      const dbProductSlugs = new Set(mappedProducts.map((p) => p.slug));
      const missingStaticProducts = baseCategory.products
        .filter((p) => !dbProductSlugs.has(p.slug))
        .map((p) => ({
          ...p,
          categorySlug: isAlias ? rawSlug : baseCategory.categorySlug,
        }));
      const mergedProducts =
        mappedProducts.length > 0
          ? [...mappedProducts, ...missingStaticProducts]
          : baseCategory.products;

      return {
        ...baseCategory,
        categoryName: isAlias
          ? baseCategory.categoryName
          : dbCat.name || baseCategory.categoryName,
        title: isAlias
          ? baseCategory.title
          : `${dbCat.name} | Neptune Automatic`,
        h1: isAlias ? baseCategory.h1 : dbCat.name,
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
      title: `${dbCat.name} | Neptune Automatic`,
      h1: dbCat.name,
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
  } catch (err) {
    console.error('Error fetching category from db:', err);
    return baseCategory;
  }
}
