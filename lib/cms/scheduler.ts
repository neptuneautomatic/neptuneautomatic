import prisma from '@/lib/prisma';
import { createAuditLog } from '@/lib/audit';
import { revalidateSite } from '@/lib/revalidateSite';

let lastSchedulerRunAt = 0;
let activeSchedulerPromise: Promise<number> | null = null;
const THROTTLE_MS = 20_000;

/**
 * Promotes any Page, Post, Product, or Event with status === 'scheduled'
 * whose scheduledAt timestamp has passed to status === 'published'.
 * Throttled in-memory every 20s unless force=true.
 */
export async function runScheduledPublishingIfDue(force = false): Promise<number> {
  const nowMs = Date.now();
  if (!force && nowMs - lastSchedulerRunAt < THROTTLE_MS) {
    return 0;
  }

  if (activeSchedulerPromise) {
    return activeSchedulerPromise;
  }

  activeSchedulerPromise = (async () => {
    lastSchedulerRunAt = Date.now();
    const now = new Date();
    let promotedTotal = 0;

    try {
      const [duePages, duePosts, dueProducts, dueEvents] = await Promise.all([
        prisma.page.findMany({
          where: { status: 'scheduled', scheduledAt: { lte: now }, deletedAt: null },
          select: { id: true, title: true, slug: true },
        }),
        prisma.post.findMany({
          where: { status: 'scheduled', scheduledAt: { lte: now }, deletedAt: null },
          select: { id: true, title: true, slug: true },
        }),
        prisma.product.findMany({
          where: { status: 'scheduled', scheduledAt: { lte: now }, deletedAt: null },
          select: { id: true, name: true, slug: true, categorySlug: true },
        }),
        prisma.event.findMany({
          where: { status: 'scheduled', scheduledAt: { lte: now }, deletedAt: null },
          select: { id: true, shortName: true, slug: true },
        }),
      ]);

      const extraRevalidatePaths: string[] = [];

      for (const page of duePages) {
        await prisma.page.update({
          where: { id: page.id },
          data: { status: 'published', publishedAt: now },
        });
        extraRevalidatePaths.push(`/${page.slug}`, `/p/${page.slug}`);
        promotedTotal++;
      }

      for (const post of duePosts) {
        await prisma.post.update({
          where: { id: post.id },
          data: { status: 'published', publishedAt: now },
        });
        extraRevalidatePaths.push(`/blogs/${post.slug}`);
        promotedTotal++;
      }

      for (const product of dueProducts) {
        await prisma.product.update({
          where: { id: product.id },
          data: { status: 'published', publishedAt: now },
        });
        extraRevalidatePaths.push(`/products/${product.categorySlug}/${product.slug}`);
        promotedTotal++;
      }

      for (const ev of dueEvents) {
        await prisma.event.update({
          where: { id: ev.id },
          data: { status: 'published', publishedAt: now },
        });
        extraRevalidatePaths.push(`/events/${ev.slug}`);
        promotedTotal++;
      }

      if (promotedTotal > 0) {
        await prisma.notification.create({
          data: {
            title: 'Scheduled Content Published',
            message: `${promotedTotal} scheduled item(s) reached publish time and are now live.`,
            type: 'success',
            link: '/admin/content',
          },
        });
        await createAuditLog({
          action: 'AUTO_PUBLISH_SCHEDULED',
          entityType: 'system',
          userName: 'Scheduler Worker',
          details: {
            pages: duePages.map((p) => p.slug),
            posts: duePosts.map((p) => p.slug),
            products: dueProducts.map((p) => p.slug),
            events: dueEvents.map((e) => e.slug),
          },
        });
        revalidateSite(extraRevalidatePaths);
      }

      return promotedTotal;
    } catch (err) {
      console.error('Scheduled publisher worker error:', err);
      return 0;
    } finally {
      activeSchedulerPromise = null;
    }
  })();

  return activeSchedulerPromise;
}
