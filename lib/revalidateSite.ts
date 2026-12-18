import { revalidatePath } from 'next/cache';

/**
 * Invalidates Next.js server component cache for the live website
 * whenever content, catalog, settings, menus, or SEO records change in Admin.
 */
export function revalidateSite(extraPaths: string[] = []) {
  try {
    revalidatePath('/', 'layout');
    revalidatePath('/');
    revalidatePath('/products');
    revalidatePath('/blogs');
    revalidatePath('/events');
    revalidatePath('/clientele');
    revalidatePath('/contact');
    revalidatePath('/sitemap.xml');
    revalidatePath('/llms.txt');
    for (const p of extraPaths) {
      if (p) revalidatePath(p);
    }
  } catch {
    // Ignore if invoked outside a Next.js request context
  }
}
