import { revalidateSite } from '@/lib/revalidateSite';
import { prisma } from '@/lib/prisma';

export interface PublishVerificationResult {
  revalidatedPaths: string[];
  verifiedUrl?: string;
  httpStatus?: number | null;
  verified: boolean;
  message: string;
}

const CORE_ROOT_SLUGS = new Set([
  'home',
  'why-neptune',
  'contact',
  'leadership',
  'careers',
  'privacy-policy',
  'terms-and-conditions',
  'clientele',
  'products',
  'blogs',
  'events',
]);

export function resolvePublicUrlForPageSlug(slug: string): string {
  if (slug === 'home') return '/';
  if (CORE_ROOT_SLUGS.has(slug)) return `/${slug}/`;
  return `/p/${slug}/`;
}

export async function revalidateAndVerifyUrl(
  origin: string,
  pathsToRevalidate: string[],
  publicPath: string
): Promise<PublishVerificationResult> {
  revalidateSite(pathsToRevalidate);

  if (!origin || !origin.startsWith('http')) {
    return {
      revalidatedPaths: pathsToRevalidate,
      verified: true,
      httpStatus: null,
      message: 'Saved and revalidated server cache.',
    };
  }

  const targetUrl = `${origin.replace(/\/$/, '')}${publicPath.startsWith('/') ? '' : '/'}${publicPath}`;
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 2500);
    const res = await fetch(targetUrl, {
      method: 'GET',
      cache: 'no-store',
      signal: controller.signal,
      headers: { 'x-internal-publish-verify': '1' },
    });
    clearTimeout(timer);

    if (res.ok) {
      return {
        revalidatedPaths: pathsToRevalidate,
        verifiedUrl: targetUrl,
        httpStatus: res.status,
        verified: true,
        message: `Published & verified HTTP ${res.status} at ${publicPath}.`,
      };
    }

    await prisma.notification.create({
      data: {
        title: 'Publication Verification Warning',
        message: `Live check for ${publicPath} returned HTTP ${res.status}.`,
        type: 'warning',
        link: '/admin/content',
      },
    });

    return {
      revalidatedPaths: pathsToRevalidate,
      verifiedUrl: targetUrl,
      httpStatus: res.status,
      verified: false,
      message: `Saved to database, but live verification returned HTTP ${res.status}.`,
    };
  } catch (err: any) {
    return {
      revalidatedPaths: pathsToRevalidate,
      verifiedUrl: targetUrl,
      httpStatus: null,
      verified: false,
      message: `Saved & cache revalidated; live HTTP self-check deferred (${err?.message || 'timeout'}).`,
    };
  }
}
