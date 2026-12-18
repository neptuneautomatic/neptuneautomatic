import prisma from '@/lib/prisma';
import { ALL_EVENTS, EventDetail, EventProductShowcase } from '@/data/eventsData';
import { runScheduledPublishingIfDue } from '@/lib/cms/scheduler';

function parseJson<T>(raw: string | null | undefined, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export interface ExtendedEventDetail extends EventDetail {
  eventType?: string;
  registrationUrl?: string;
  contentJson?: string | null;
  status?: string;
}

export async function fetchAllMergedEventsFromDb(includeDrafts = false): Promise<ExtendedEventDetail[]> {
  try {
    await runScheduledPublishingIfDue();
    const dbEvents = await prisma.event.findMany({
      where: { deletedAt: null },
      orderBy: [{ isoDate: 'desc' }, { createdAt: 'desc' }],
    });

    const dbBySlug = new Map(dbEvents.map((e) => [e.slug, e]));
    const resultMap = new Map<string, ExtendedEventDetail>();

    // Start with static base events unless explicitly unpublished/trashed in DB
    for (const staticEv of ALL_EVENTS) {
      const dbRec = dbBySlug.get(staticEv.slug);
      if (dbRec) {
        if (!includeDrafts && dbRec.status !== 'published') continue;
        resultMap.set(staticEv.slug, mapDbEventRecord(dbRec, staticEv));
      } else {
        resultMap.set(staticEv.slug, { ...staticEv, status: 'published' });
      }
    }

    // Add newly created DB events
    for (const dbEv of dbEvents) {
      if (resultMap.has(dbEv.slug)) continue;
      if (!includeDrafts && dbEv.status !== 'published') continue;
      resultMap.set(dbEv.slug, mapDbEventRecord(dbEv));
    }

    return Array.from(resultMap.values()).sort((a, b) => {
      const tA = new Date(a.isoDate || a.date).getTime();
      const tB = new Date(b.isoDate || b.date).getTime();
      if (!isNaN(tA) && !isNaN(tB) && tA !== tB) return tB - tA;
      return Number(b.year || 0) - Number(a.year || 0);
    });
  } catch (err) {
    console.error('Error merging DB events:', err);
    return ALL_EVENTS;
  }
}

export async function fetchMergedEventBySlug(
  slug: string,
  includeDrafts = false
): Promise<ExtendedEventDetail | null> {
  const staticEv = ALL_EVENTS.find((e) => e.slug === slug || e.id === slug);
  try {
    await runScheduledPublishingIfDue();
    const dbRec = await prisma.event.findUnique({ where: { slug } });
    if (dbRec) {
      if (dbRec.deletedAt) return null;
      if (!includeDrafts && dbRec.status !== 'published') return null;
      return mapDbEventRecord(dbRec, staticEv);
    }
  } catch {}
  return staticEv ? { ...staticEv, status: 'published' } : null;
}

function mapDbEventRecord(dbRec: any, fallback?: EventDetail): ExtendedEventDetail {
  const achievements = parseJson<string[]>(dbRec.achievementsJson, fallback?.achievements || []);
  const productsShowcase = parseJson<EventProductShowcase[]>(
    dbRec.productsShowcaseJson,
    fallback?.productsShowcase || []
  );
  const recapHighlights = parseJson<string[]>(
    dbRec.recapHighlightsJson,
    fallback?.recapHighlights || []
  );
  const boothPerks = parseJson<string[]>(dbRec.boothPerksJson, fallback?.boothPerks || []);
  const galleryImages = parseJson<string[]>(
    dbRec.galleryImagesJson,
    fallback?.galleryImages || []
  );

  return {
    id: dbRec.id || dbRec.slug,
    slug: dbRec.slug,
    year: dbRec.year || fallback?.year || '2026',
    date: dbRec.dateLabel || fallback?.date || '',
    isoDate: dbRec.isoDate || fallback?.isoDate || new Date().toISOString().slice(0, 10),
    title: dbRec.title,
    shortName: dbRec.shortName,
    edition: dbRec.edition || fallback?.edition || '',
    type: (dbRec.timelineType === 'past' ? 'past' : 'upcoming') as 'upcoming' | 'past',
    statusLabel: dbRec.statusLabel || fallback?.statusLabel || '',
    category: dbRec.category || fallback?.category || 'Industrial Automation & Energy',
    location: dbRec.location || fallback?.location || '',
    venueName: dbRec.venueName || fallback?.venueName || '',
    city: dbRec.city || fallback?.city || '',
    state: dbRec.state || fallback?.state || '',
    country: dbRec.country || fallback?.country || 'India',
    booth: dbRec.booth || fallback?.booth || '',
    image: dbRec.featuredImage || fallback?.image || '/assets/images/logo.png',
    description: dbRec.description || fallback?.description || '',
    overviewHtml: dbRec.overviewHtml || fallback?.overviewHtml || '',
    achievements,
    ctaText: dbRec.ctaText || fallback?.ctaText || 'Register / Book Booth Meeting',
    expectedAttendees: dbRec.expectedAttendees || fallback?.expectedAttendees || '',
    productsShowcase,
    recapHighlights,
    boothPerks,
    galleryImages,
    eventType: dbRec.eventType || 'exhibition',
    registrationUrl: dbRec.registrationUrl || '',
    contentJson: dbRec.contentJson || null,
    status: dbRec.status,
  };
}
