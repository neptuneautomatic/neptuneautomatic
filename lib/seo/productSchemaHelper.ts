import {
  PRODUCT_CATEGORIES,
  ParentCategory,
  ProductCategory,
  ProductItem,
  getCategoryBySlug,
  getParentCategoryBySlug,
  getProductBySlugs,
} from '@/data/productsData';
import {
  generateCategoryProductCollectionSchema,
  generateDivisionProductCollectionSchema,
  generateProductDetailSchema,
  generateBreadcrumbSchema,
  generateFAQPageSchema,
} from '@/lib/seo/schemaGenerator';
import { getCategoryFaqs } from '@/data/categoryFaqsData';

/**
 * Resolves all ProductCategory objects belonging to a ParentCategory (recursing 1 level for nested sub-divisions like gate-motors -> swing-motor).
 */
export function resolveCategoriesForParent(parent: ParentCategory): ProductCategory[] {
  const result: ProductCategory[] = [];
  const seen = new Set<string>();

  const pushCategory = (cat: ProductCategory) => {
    if (!seen.has(cat.categorySlug)) {
      seen.add(cat.categorySlug);
      result.push(cat);
    }
  };

  for (const slug of parent.categorySlugs) {
    const directCat = getCategoryBySlug(slug);
    if (directCat) {
      pushCategory(directCat);
      continue;
    }

    const nestedParent = getParentCategoryBySlug(slug);
    if (nestedParent) {
      for (const nestedSlug of nestedParent.categorySlugs) {
        const nestedCat = getCategoryBySlug(nestedSlug);
        if (nestedCat) {
          pushCategory(nestedCat);
        }
      }
      continue;
    }

    if (slug.includes('/')) {
      const [catSlug, prodSlug] = slug.split('/');
      const found = getProductBySlugs(catSlug, prodSlug);
      if (found) {
        pushCategory({
          ...found.category,
          categorySlug: found.category.categorySlug,
          products: [found.product],
        });
      }
    }
  }

  return result;
}

export function buildProductDetailJsonLd(
  product: ProductItem,
  category: ProductCategory,
  pageUrl: string
) {
  return generateProductDetailSchema(product, category, pageUrl);
}

export function buildCategoryJsonLd(category: ProductCategory, pageUrl: string) {
  return generateCategoryProductCollectionSchema(category, pageUrl);
}

export function buildParentDivisionJsonLd(parent: ParentCategory, pageUrl: string) {
  const categories = resolveCategoriesForParent(parent);
  return generateDivisionProductCollectionSchema({
    name: parent.name,
    description: parent.description || parent.tagline,
    url: pageUrl,
    categories,
  });
}

export function buildPortfolioJsonLd() {
  return generateDivisionProductCollectionSchema({
    name: 'Neptune Automatic Product Portfolio',
    description:
      "Explore Neptune Automatic's complete portfolio of boom barriers, high-security bollards, crash-rated barriers, gate motors, pedestrian turnstiles, and smart parking management systems.",
    url: '/products/',
    categories: PRODUCT_CATEGORIES,
  });
}

export function buildProductBreadcrumbJsonLd(
  breadcrumbs: { name: string; url?: string }[]
) {
  return generateBreadcrumbSchema({ breadcrumbs });
}

export function buildCategoryFaqJsonLd(slug: string, categoryName?: string) {
  const faqs = getCategoryFaqs(slug, categoryName);
  return generateFAQPageSchema(faqs);
}
