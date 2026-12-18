import prisma from '@/lib/prisma';
import { runScheduledPublishingIfDue } from './scheduler';

export interface CmsPageOverride {
  id: string;
  title: string;
  slug: string;
  template: string;
  contentHtml: string | null;
  contentJson: string | null;
  customCss: string | null;
  customJs: string | null;
  headerVisible: boolean;
  footerVisible: boolean;
  sidebarVisible: boolean;
  contentWidth: string;
  fullWidth: boolean;
  backgroundConfigJson: string | null;
  cssClass: string | null;
  status: string;
  seo?: {
    title?: string | null;
    description?: string | null;
    focusKeyword?: string | null;
    canonicalUrl?: string | null;
    robotsIndex: boolean;
    robotsFollow: boolean;
    ogTitle?: string | null;
    ogDescription?: string | null;
    ogImage?: string | null;
    schemaType?: string | null;
    schemaJson?: string | null;
  } | null;
}

const CORE_STATIC_ROUTE_SLUGS = new Set([
  'home',
  'why-neptune',
  'leadership',
  'clientele',
  'careers',
  'contact',
  'privacy-policy',
  'terms-and-conditions',
]);

/**
 * Checks whether an admin has actively customized a CMS Page override for a core route
 * (e.g., slug 'why-neptune', 'contact', 'leadership', 'careers', 'home', 'privacy-policy').
 * Legacy initial seed stubs (with lastEditorName === null and no Visual Builder contentJson)
 * MUST return null so the rich production JSX components remain intact until explicitly
 * edited via Visual Builder or saved by an administrator.
 */
export async function getCmsPageOverride(
  slug: string,
  preview = false
): Promise<CmsPageOverride | null> {
  try {
    await runScheduledPublishingIfDue();
    const page = await prisma.page.findUnique({
      where: { slug },
    });
    if (!page || page.deletedAt) return null;
    if (!preview && page.status !== 'published') return null;

    const hasHtml = Boolean(page.contentHtml && page.contentHtml.trim().length > 0);
    let hasSections = false;
    if (page.contentJson) {
      try {
        const parsed = JSON.parse(page.contentJson);
        if (Array.isArray(parsed) && parsed.length > 0) hasSections = true;
        else if (parsed && Array.isArray(parsed.sections) && parsed.sections.length > 0) {
          hasSections = true;
        }
      } catch {}
    }

    if (!hasHtml && !hasSections) return null;

    // Do NOT allow untouched seed placeholder rows to override rich static core templates
    if (CORE_STATIC_ROUTE_SLUGS.has(slug) && !hasSections && !page.lastEditorName) {
      return null;
    }

    const seo = await prisma.seoMetadata.findUnique({
      where: {
        entityType_entitySlug: {
          entityType: 'page',
          entitySlug: slug,
        },
      },
    });

    return {
      id: page.id,
      title: page.title,
      slug: page.slug,
      template: page.template,
      contentHtml: page.contentHtml,
      contentJson: page.contentJson,
      customCss: page.customCss,
      customJs: page.customJs,
      headerVisible: page.headerVisible,
      footerVisible: page.footerVisible,
      sidebarVisible: page.sidebarVisible,
      contentWidth: page.contentWidth,
      fullWidth: page.fullWidth,
      backgroundConfigJson: page.backgroundConfigJson,
      cssClass: page.cssClass,
      status: page.status,
      seo,
    };
  } catch {
    return null;
  }
}
