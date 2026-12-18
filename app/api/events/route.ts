import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { authenticateRequest } from '@/lib/auth';
import { createAuditLog } from '@/lib/audit';
import { revalidateSite } from '@/lib/revalidateSite';
import { ALL_EVENTS } from '@/data/eventsData';
import { runScheduledPublishingIfDue } from '@/lib/cms/scheduler';

async function syncStaticEventsIfMissing() {
  const existing = await prisma.event.findMany({ select: { slug: true } });
  const existingSlugs = new Set(existing.map((e) => e.slug));
  for (const ev of ALL_EVENTS) {
    if (!existingSlugs.has(ev.slug)) {
      await prisma.event.create({
        data: {
          slug: ev.slug,
          title: ev.title,
          shortName: ev.shortName,
          edition: ev.edition || null,
          eventType: 'exhibition',
          timelineType: ev.type,
          statusLabel: ev.statusLabel || null,
          category: ev.category || 'Industrial Automation & Energy',
          year: ev.year,
          dateLabel: ev.date,
          isoDate: ev.isoDate || null,
          venueName: ev.venueName || null,
          location: ev.location,
          city: ev.city || null,
          state: ev.state || null,
          country: ev.country || 'India',
          booth: ev.booth || null,
          expectedAttendees: ev.expectedAttendees || null,
          ctaText: ev.ctaText || null,
          featuredImage: ev.image || null,
          galleryImagesJson: ev.galleryImages ? JSON.stringify(ev.galleryImages) : null,
          description: ev.description,
          overviewHtml: ev.overviewHtml || null,
          achievementsJson: JSON.stringify(ev.achievements || []),
          productsShowcaseJson: JSON.stringify(ev.productsShowcase || []),
          recapHighlightsJson: ev.recapHighlights ? JSON.stringify(ev.recapHighlights) : null,
          boothPerksJson: ev.boothPerks ? JSON.stringify(ev.boothPerks) : null,
          status: 'published',
          lastEditorName: 'System Sync',
        },
      });
    }
  }
}

export async function GET(request: NextRequest) {
  const user = await authenticateRequest(request);
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    await runScheduledPublishingIfDue();
    await syncStaticEventsIfMissing();

    const { searchParams } = new URL(request.url);
    const search = (searchParams.get('search') || '').trim();
    const status = searchParams.get('status') || '';
    const eventType = searchParams.get('eventType') || '';
    const includeTrash = searchParams.get('includeTrash') === 'true';

    const where: any = {};
    if (!includeTrash && status !== 'trash') {
      where.deletedAt = null;
      where.status = { not: 'trash' };
    }
    if (status && status !== 'all') where.status = status;
    if (eventType && eventType !== 'all') where.eventType = eventType;
    if (search) {
      where.OR = [
        { title: { contains: search } },
        { shortName: { contains: search } },
        { slug: { contains: search } },
        { venueName: { contains: search } },
        { location: { contains: search } },
        { city: { contains: search } },
      ];
    }

    const events = await prisma.event.findMany({
      where,
      orderBy: [{ isoDate: 'desc' }, { updatedAt: 'desc' }],
    });

    const parsed = events.map((e) => ({
      ...e,
      achievements: e.achievementsJson ? JSON.parse(e.achievementsJson) : [],
      galleryImages: e.galleryImagesJson ? JSON.parse(e.galleryImagesJson) : [],
      boothPerks: e.boothPerksJson ? JSON.parse(e.boothPerksJson) : [],
      recapHighlights: e.recapHighlightsJson ? JSON.parse(e.recapHighlightsJson) : [],
      productsShowcase: e.productsShowcaseJson ? JSON.parse(e.productsShowcaseJson) : [],
      customFields: e.customFieldsJson ? JSON.parse(e.customFieldsJson) : {},
    }));

    return NextResponse.json({ events: parsed });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const user = await authenticateRequest(request);
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await request.json();
    const {
      title,
      shortName,
      slug,
      edition,
      eventType = 'exhibition',
      timelineType = 'upcoming',
      statusLabel,
      category = 'Industrial Automation & Energy',
      year = '2026',
      dateLabel,
      isoDate,
      endDate,
      startTime,
      venueName,
      location,
      city,
      state,
      country = 'India',
      booth,
      registrationUrl,
      expectedAttendees,
      ctaText,
      featuredImage,
      galleryImages = [],
      description,
      overviewHtml,
      contentJson,
      achievements = [],
      boothPerks = [],
      recapHighlights = [],
      productsShowcase = [],
      customFields = {},
      status = 'draft',
      visibility = 'public',
      scheduledAt,
      seo,
    } = body;

    if (!title || !location || !description) {
      return NextResponse.json(
        { error: 'Title, location, and description are required.' },
        { status: 400 }
      );
    }

    const baseSlug = (slug || shortName || title)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');

    if (!baseSlug) {
      return NextResponse.json({ error: 'Valid event slug required.' }, { status: 400 });
    }

    const existing = await prisma.event.findUnique({ where: { slug: baseSlug } });
    if (existing) {
      return NextResponse.json({ error: `Event slug "${baseSlug}" already exists.` }, { status: 400 });
    }

    const parsedSchedule = scheduledAt ? new Date(scheduledAt) : null;
    const finalStatus =
      status === 'scheduled' && (!parsedSchedule || isNaN(parsedSchedule.getTime()))
        ? 'draft'
        : status;

    const event = await prisma.event.create({
      data: {
        slug: baseSlug,
        title,
        shortName: shortName || title.slice(0, 48),
        edition: edition || null,
        eventType,
        timelineType,
        statusLabel: statusLabel || (timelineType === 'past' ? 'Successfully Concluded Expo' : 'Upcoming Showcase'),
        category,
        year: String(year || new Date().getFullYear()),
        dateLabel: dateLabel || isoDate || 'TBA',
        isoDate: isoDate || null,
        endDate: endDate || null,
        startTime: startTime || null,
        venueName: venueName || location,
        location,
        city: city || null,
        state: state || null,
        country,
        booth: booth || null,
        registrationUrl: registrationUrl || null,
        expectedAttendees: expectedAttendees || null,
        ctaText: ctaText || 'Register / Book Meeting',
        featuredImage: featuredImage || '/assets/images/logo.png',
        galleryImagesJson: JSON.stringify(Array.isArray(galleryImages) ? galleryImages : []),
        description,
        overviewHtml: overviewHtml || '',
        contentJson: contentJson ? (typeof contentJson === 'string' ? contentJson : JSON.stringify(contentJson)) : null,
        achievementsJson: JSON.stringify(Array.isArray(achievements) ? achievements : []),
        boothPerksJson: JSON.stringify(Array.isArray(boothPerks) ? boothPerks : []),
        recapHighlightsJson: JSON.stringify(Array.isArray(recapHighlights) ? recapHighlights : []),
        productsShowcaseJson: JSON.stringify(Array.isArray(productsShowcase) ? productsShowcase : []),
        customFieldsJson: JSON.stringify(customFields || {}),
        status: finalStatus,
        visibility,
        scheduledAt: finalStatus === 'scheduled' ? parsedSchedule : null,
        publishedAt: finalStatus === 'published' ? new Date() : null,
        lastEditorName: user.name,
      },
    });

    if (seo) {
      await prisma.seoMetadata.upsert({
        where: { entityType_entitySlug: { entityType: 'event', entitySlug: event.slug } },
        update: {
          entityId: event.id,
          title: seo.title || event.title,
          description: seo.description || event.description,
          focusKeyword: seo.focusKeyword || '',
          canonicalUrl: seo.canonicalUrl || `/events/${event.slug}/`,
          robotsIndex: seo.robotsIndex !== undefined ? seo.robotsIndex : true,
          robotsFollow: seo.robotsFollow !== undefined ? seo.robotsFollow : true,
          ogTitle: seo.ogTitle || event.title,
          ogDescription: seo.ogDescription || event.description,
          ogImage: seo.ogImage || event.featuredImage,
          schemaType: seo.schemaType || 'Event',
          schemaJson: seo.schemaJson || '',
        },
        create: {
          entityType: 'event',
          entityId: event.id,
          entitySlug: event.slug,
          title: seo.title || event.title,
          description: seo.description || event.description,
          focusKeyword: seo.focusKeyword || '',
          canonicalUrl: seo.canonicalUrl || `/events/${event.slug}/`,
          robotsIndex: seo.robotsIndex !== undefined ? seo.robotsIndex : true,
          robotsFollow: seo.robotsFollow !== undefined ? seo.robotsFollow : true,
          ogTitle: seo.ogTitle || event.title,
          ogDescription: seo.ogDescription || event.description,
          ogImage: seo.ogImage || event.featuredImage,
          schemaType: seo.schemaType || 'Event',
          schemaJson: seo.schemaJson || '',
        },
      });
    }

    await createAuditLog({
      userId: user.id,
      userName: user.name,
      action: 'CREATE_EVENT',
      entityType: 'event',
      entityId: event.id,
      details: { slug: event.slug, status: event.status, eventType: event.eventType },
    });

    revalidateSite(['/events', `/events/${event.slug}`]);
    return NextResponse.json({ success: true, event }, { status: 201 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  const user = await authenticateRequest(request);
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await request.json();
    const { id, bulkIds, bulkAction, seo } = body;

    if (Array.isArray(bulkIds) && bulkAction) {
      if (bulkAction === 'trash') {
        await prisma.event.updateMany({
          where: { id: { in: bulkIds } },
          data: { status: 'trash', deletedAt: new Date(), lastEditorName: user.name },
        });
      } else if (bulkAction === 'restore') {
        await prisma.event.updateMany({
          where: { id: { in: bulkIds } },
          data: { status: 'draft', deletedAt: null, lastEditorName: user.name },
        });
      } else if (['published', 'draft', 'archived', 'pending_review'].includes(bulkAction)) {
        await prisma.event.updateMany({
          where: { id: { in: bulkIds } },
          data: { status: bulkAction, deletedAt: null, lastEditorName: user.name },
        });
      }
      revalidateSite(['/events']);
      return NextResponse.json({ success: true, updatedCount: bulkIds.length });
    }

    if (!id) return NextResponse.json({ error: 'Event ID required' }, { status: 400 });

    const existing = await prisma.event.findUnique({
      where: { id },
      include: { _count: { select: { revisions: true } } },
    });
    if (!existing) return NextResponse.json({ error: 'Event not found' }, { status: 404 });

    await prisma.eventRevision.create({
      data: {
        eventId: existing.id,
        title: existing.title,
        description: existing.description,
        overviewHtml: existing.overviewHtml,
        contentJson: existing.contentJson,
        authorName: user.name,
        revisionNumber: existing._count.revisions + 1,
      },
    });

    await prisma.systemRevision.create({
      data: {
        entityType: 'event',
        entityId: existing.id,
        title: existing.title,
        changeSummary: `Updated event "${existing.shortName}"`,
        previousJson: JSON.stringify(existing),
        newJson: JSON.stringify(body),
        authorId: user.id,
        authorName: user.name,
        revisionNumber: existing._count.revisions + 1,
      },
    });

    const targetSlug =
      body.slug && body.slug !== existing.slug
        ? String(body.slug)
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/(^-|-$)/g, '')
        : existing.slug;

    const updated = await prisma.event.update({
      where: { id },
      data: {
        title: body.title ?? existing.title,
        shortName: body.shortName ?? existing.shortName,
        slug: targetSlug,
        edition: body.edition !== undefined ? body.edition : existing.edition,
        eventType: body.eventType ?? existing.eventType,
        timelineType: body.timelineType ?? existing.timelineType,
        statusLabel: body.statusLabel !== undefined ? body.statusLabel : existing.statusLabel,
        category: body.category ?? existing.category,
        year: body.year !== undefined ? String(body.year) : existing.year,
        dateLabel: body.dateLabel ?? existing.dateLabel,
        isoDate: body.isoDate !== undefined ? body.isoDate : existing.isoDate,
        endDate: body.endDate !== undefined ? body.endDate : existing.endDate,
        startTime: body.startTime !== undefined ? body.startTime : existing.startTime,
        venueName: body.venueName !== undefined ? body.venueName : existing.venueName,
        location: body.location ?? existing.location,
        city: body.city !== undefined ? body.city : existing.city,
        state: body.state !== undefined ? body.state : existing.state,
        country: body.country ?? existing.country,
        booth: body.booth !== undefined ? body.booth : existing.booth,
        registrationUrl: body.registrationUrl !== undefined ? body.registrationUrl : existing.registrationUrl,
        expectedAttendees: body.expectedAttendees !== undefined ? body.expectedAttendees : existing.expectedAttendees,
        ctaText: body.ctaText !== undefined ? body.ctaText : existing.ctaText,
        featuredImage: body.featuredImage !== undefined ? body.featuredImage : existing.featuredImage,
        galleryImagesJson:
          body.galleryImages !== undefined
            ? JSON.stringify(body.galleryImages)
            : existing.galleryImagesJson,
        description: body.description ?? existing.description,
        overviewHtml: body.overviewHtml !== undefined ? body.overviewHtml : existing.overviewHtml,
        contentJson:
          body.contentJson !== undefined
            ? typeof body.contentJson === 'string'
              ? body.contentJson
              : JSON.stringify(body.contentJson)
            : existing.contentJson,
        achievementsJson:
          body.achievements !== undefined
            ? JSON.stringify(body.achievements)
            : existing.achievementsJson,
        boothPerksJson:
          body.boothPerks !== undefined
            ? JSON.stringify(body.boothPerks)
            : existing.boothPerksJson,
        recapHighlightsJson:
          body.recapHighlights !== undefined
            ? JSON.stringify(body.recapHighlights)
            : existing.recapHighlightsJson,
        productsShowcaseJson:
          body.productsShowcase !== undefined
            ? JSON.stringify(body.productsShowcase)
            : existing.productsShowcaseJson,
        customFieldsJson:
          body.customFields !== undefined
            ? JSON.stringify(body.customFields)
            : existing.customFieldsJson,
        status: body.status ?? existing.status,
        visibility: body.visibility ?? existing.visibility,
        scheduledAt:
          body.status === 'scheduled' && body.scheduledAt
            ? new Date(body.scheduledAt)
            : body.status && body.status !== 'scheduled'
              ? null
              : existing.scheduledAt,
        publishedAt:
          body.status === 'published' && existing.status !== 'published'
            ? new Date()
            : existing.publishedAt,
        deletedAt: body.status === 'trash' ? new Date() : body.status ? null : existing.deletedAt,
        lastEditorName: user.name,
      },
    });

    if (seo) {
      await prisma.seoMetadata.upsert({
        where: { entityType_entitySlug: { entityType: 'event', entitySlug: updated.slug } },
        update: {
          entityId: updated.id,
          title: seo.title || updated.title,
          description: seo.description || updated.description,
          focusKeyword: seo.focusKeyword || '',
          canonicalUrl: seo.canonicalUrl || `/events/${updated.slug}/`,
          robotsIndex: seo.robotsIndex !== undefined ? seo.robotsIndex : true,
          robotsFollow: seo.robotsFollow !== undefined ? seo.robotsFollow : true,
          ogTitle: seo.ogTitle || updated.title,
          ogDescription: seo.ogDescription || updated.description,
          ogImage: seo.ogImage || updated.featuredImage,
          schemaType: seo.schemaType || 'Event',
          schemaJson: seo.schemaJson || '',
        },
        create: {
          entityType: 'event',
          entityId: updated.id,
          entitySlug: updated.slug,
          title: seo.title || updated.title,
          description: seo.description || updated.description,
          focusKeyword: seo.focusKeyword || '',
          canonicalUrl: seo.canonicalUrl || `/events/${updated.slug}/`,
          robotsIndex: seo.robotsIndex !== undefined ? seo.robotsIndex : true,
          robotsFollow: seo.robotsFollow !== undefined ? seo.robotsFollow : true,
          ogTitle: seo.ogTitle || updated.title,
          ogDescription: seo.ogDescription || updated.description,
          ogImage: seo.ogImage || updated.featuredImage,
          schemaType: seo.schemaType || 'Event',
          schemaJson: seo.schemaJson || '',
        },
      });
    }

    await createAuditLog({
      userId: user.id,
      userName: user.name,
      action: 'UPDATE_EVENT',
      entityType: 'event',
      entityId: updated.id,
      details: { slug: updated.slug, status: updated.status },
    });

    revalidateSite(['/events', `/events/${updated.slug}`, `/events/${existing.slug}`]);
    return NextResponse.json({ success: true, event: updated });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  const user = await authenticateRequest(request);
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    const permanent = searchParams.get('permanent') === 'true';

    if (!id) return NextResponse.json({ error: 'Event ID required' }, { status: 400 });

    const existing = await prisma.event.findUnique({ where: { id } });
    if (!existing) return NextResponse.json({ error: 'Event not found' }, { status: 404 });

    if (permanent) {
      await prisma.event.delete({ where: { id } });
    } else {
      await prisma.event.update({
        where: { id },
        data: { status: 'trash', deletedAt: new Date(), lastEditorName: user.name },
      });
    }

    await createAuditLog({
      userId: user.id,
      userName: user.name,
      action: permanent ? 'PERMANENT_DELETE_EVENT' : 'TRASH_EVENT',
      entityType: 'event',
      entityId: id,
      details: { slug: existing.slug, title: existing.title },
    });

    revalidateSite(['/events', `/events/${existing.slug}`]);
    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
