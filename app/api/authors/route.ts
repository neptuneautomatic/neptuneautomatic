import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { authenticateRequest } from '@/lib/auth';
import { createAuditLog } from '@/lib/audit';
import { revalidateSite } from '@/lib/revalidateSite';

function buildDefaultPersonSchema(author: {
  fullName: string;
  displayName: string;
  slug: string;
  designation?: string | null;
  shortBio?: string | null;
  photoUrl?: string | null;
  website?: string | null;
  linkedin?: string | null;
  facebook?: string | null;
  instagram?: string | null;
  twitter?: string | null;
}) {
  const sameAs = [
    author.website,
    author.linkedin,
    author.facebook,
    author.instagram,
    author.twitter,
  ].filter(Boolean);

  return JSON.stringify(
    {
      '@context': 'https://schema.org',
      '@type': 'Person',
      name: author.displayName || author.fullName,
      jobTitle: author.designation || undefined,
      description: author.shortBio || undefined,
      image: author.photoUrl || undefined,
      url: `/author/${author.slug}/`,
      sameAs: sameAs.length > 0 ? sameAs : undefined,
    },
    null,
    2
  );
}

export async function GET(request: NextRequest) {
  const user = await authenticateRequest(request);
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const search = (searchParams.get('search') || '').trim().toLowerCase();
    const status = searchParams.get('status') || 'all';
    const includeUsers = searchParams.get('includeUsers') === '1';

    const [authors, publishedPosts, users] = await Promise.all([
      prisma.authorProfile.findMany({
        orderBy: { updatedAt: 'desc' },
        include: {
          user: { select: { id: true, name: true, email: true, role: { select: { name: true, slug: true } } } },
          _count: { select: { posts: true } },
        },
      }),
      prisma.post.findMany({
        where: { deletedAt: null },
        select: { id: true, status: true, authorProfileId: true, authorName: true },
      }),
      includeUsers
        ? prisma.user.findMany({
            where: { status: 'active' },
            select: { id: true, name: true, email: true },
            orderBy: { name: 'asc' },
          })
        : Promise.resolve([]),
    ]);

    const enriched = authors.map((a) => {
      const publishedCount = publishedPosts.filter(
        (p) =>
          p.status === 'published' &&
          (p.authorProfileId === a.id ||
            p.authorName.toLowerCase() === a.displayName.toLowerCase() ||
            p.authorName.toLowerCase() === a.fullName.toLowerCase())
      ).length;

      return {
        ...a,
        otherSocials: a.otherSocialsJson ? JSON.parse(a.otherSocialsJson) : [],
        publishedArticlesCount: publishedCount,
        totalArticlesCount: a._count.posts,
      };
    });

    const filtered = enriched.filter((a) => {
      if (status === 'active' && !a.isActive) return false;
      if (status === 'inactive' && a.isActive) return false;
      if (search) {
        const hay = `${a.fullName} ${a.displayName} ${a.designation || ''} ${a.email || ''} ${a.slug}`.toLowerCase();
        if (!hay.includes(search)) return false;
      }
      return true;
    });

    return NextResponse.json({
      authors: filtered,
      users,
      stats: {
        total: enriched.length,
        active: enriched.filter((a) => a.isActive).length,
        inactive: enriched.filter((a) => !a.isActive).length,
        totalArticles: publishedPosts.filter((p) => p.status === 'published').length,
      },
    });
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

    if (body.action === 'duplicate' && body.id) {
      const src = await prisma.authorProfile.findUnique({ where: { id: body.id } });
      if (!src) return NextResponse.json({ error: 'Author not found' }, { status: 404 });
      const copy = await prisma.authorProfile.create({
        data: {
          slug: `${src.slug}-copy-${Date.now().toString(36).slice(-4)}`,
          fullName: `${src.fullName} (Copy)`,
          displayName: `${src.displayName} (Copy)`,
          photoUrl: src.photoUrl,
          designation: src.designation,
          shortBio: src.shortBio,
          detailedBio: src.detailedBio,
          email: src.email,
          website: src.website,
          linkedin: src.linkedin,
          facebook: src.facebook,
          instagram: src.instagram,
          twitter: src.twitter,
          otherSocialsJson: src.otherSocialsJson,
          seoTitle: src.seoTitle,
          metaDescription: src.metaDescription,
          isActive: false,
        },
      });
      return NextResponse.json({ success: true, author: copy });
    }

    const {
      fullName,
      displayName,
      slug,
      photoUrl,
      designation,
      shortBio,
      detailedBio,
      email,
      website,
      linkedin,
      facebook,
      instagram,
      twitter,
      otherSocials = [],
      seoTitle,
      metaDescription,
      canonicalUrl,
      schemaJson,
      isActive = true,
      userId,
    } = body;

    if (!fullName) {
      return NextResponse.json({ error: 'Author full name is required.' }, { status: 400 });
    }

    const finalDisplayName = displayName || fullName;
    const baseSlug = (slug || finalDisplayName)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
    if (!baseSlug) return NextResponse.json({ error: 'Valid author slug required.' }, { status: 400 });

    const existing = await prisma.authorProfile.findUnique({ where: { slug: baseSlug } });
    if (existing) {
      return NextResponse.json({ error: `Author slug "${baseSlug}" already exists.` }, { status: 400 });
    }

    if (userId) {
      const linked = await prisma.authorProfile.findUnique({ where: { userId } });
      if (linked) {
        return NextResponse.json({ error: 'Selected backend account is already linked to another author profile.' }, { status: 409 });
      }
    }

    const personSchema =
      schemaJson && String(schemaJson).trim()
        ? String(schemaJson)
        : buildDefaultPersonSchema({
            fullName,
            displayName: finalDisplayName,
            slug: baseSlug,
            designation,
            shortBio,
            photoUrl,
            website,
            linkedin,
            facebook,
            instagram,
            twitter,
          });

    const author = await prisma.authorProfile.create({
      data: {
        slug: baseSlug,
        fullName,
        displayName: finalDisplayName,
        photoUrl: photoUrl || null,
        designation: designation || null,
        shortBio: shortBio || null,
        detailedBio: detailedBio || null,
        email: email || null,
        website: website || null,
        linkedin: linkedin || null,
        facebook: facebook || null,
        instagram: instagram || null,
        twitter: twitter || null,
        otherSocialsJson: JSON.stringify(Array.isArray(otherSocials) ? otherSocials : []),
        seoTitle: seoTitle || `${finalDisplayName} — Author Profile | Neptune Automatic`,
        metaDescription: metaDescription || shortBio || `${finalDisplayName}${designation ? `, ${designation}` : ''}`,
        canonicalUrl: canonicalUrl || `/author/${baseSlug}/`,
        schemaJson: personSchema,
        isActive: Boolean(isActive),
        userId: userId || null,
      },
    });

    await createAuditLog({
      userId: user.id,
      userName: user.name,
      action: 'CREATE_AUTHOR',
      entityType: 'author',
      entityId: author.id,
      details: { displayName: author.displayName, slug: author.slug },
    });

    revalidateSite([`/author/${author.slug}`, '/blogs']);
    return NextResponse.json({ success: true, author }, { status: 201 });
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
    const { id, action } = body;
    if (!id) return NextResponse.json({ error: 'Author ID required' }, { status: 400 });

    const existing = await prisma.authorProfile.findUnique({ where: { id } });
    if (!existing) return NextResponse.json({ error: 'Author not found' }, { status: 404 });

    if (action === 'duplicate') {
      const copy = await prisma.authorProfile.create({
        data: {
          slug: `${existing.slug}-copy-${Date.now().toString(36).slice(-4)}`,
          fullName: `${existing.fullName} (Copy)`,
          displayName: `${existing.displayName} (Copy)`,
          photoUrl: existing.photoUrl,
          designation: existing.designation,
          shortBio: existing.shortBio,
          detailedBio: existing.detailedBio,
          email: existing.email,
          website: existing.website,
          linkedin: existing.linkedin,
          facebook: existing.facebook,
          instagram: existing.instagram,
          twitter: existing.twitter,
          otherSocialsJson: existing.otherSocialsJson,
          seoTitle: existing.seoTitle,
          metaDescription: existing.metaDescription,
          isActive: false,
        },
      });
      return NextResponse.json({ success: true, author: copy });
    }

    if (action === 'activate' || action === 'deactivate') {
      const updated = await prisma.authorProfile.update({
        where: { id },
        data: { isActive: action === 'activate' },
      });
      revalidateSite([`/author/${updated.slug}`, '/blogs']);
      return NextResponse.json({ success: true, author: updated });
    }

    await prisma.systemRevision.create({
      data: {
        entityType: 'author',
        entityId: existing.id,
        title: existing.displayName,
        changeSummary: `Updated author "${existing.displayName}"`,
        previousJson: JSON.stringify(existing),
        newJson: JSON.stringify(body),
        authorId: user.id,
        authorName: user.name,
      },
    });

    const nextDisplayName = body.displayName ?? existing.displayName;
    const nextSlug =
      body.slug && body.slug !== existing.slug
        ? String(body.slug)
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/(^-|-$)/g, '')
        : existing.slug;

    if (body.userId && body.userId !== existing.userId) {
      const conflict = await prisma.authorProfile.findUnique({ where: { userId: body.userId } });
      if (conflict && conflict.id !== existing.id) {
        return NextResponse.json({ error: 'User is already linked to another author.' }, { status: 409 });
      }
    }

    const updated = await prisma.authorProfile.update({
      where: { id },
      data: {
        slug: nextSlug,
        fullName: body.fullName ?? existing.fullName,
        displayName: nextDisplayName,
        photoUrl: body.photoUrl !== undefined ? body.photoUrl || null : existing.photoUrl,
        designation: body.designation !== undefined ? body.designation : existing.designation,
        shortBio: body.shortBio !== undefined ? body.shortBio : existing.shortBio,
        detailedBio: body.detailedBio !== undefined ? body.detailedBio : existing.detailedBio,
        email: body.email !== undefined ? body.email : existing.email,
        website: body.website !== undefined ? body.website : existing.website,
        linkedin: body.linkedin !== undefined ? body.linkedin : existing.linkedin,
        facebook: body.facebook !== undefined ? body.facebook : existing.facebook,
        instagram: body.instagram !== undefined ? body.instagram : existing.instagram,
        twitter: body.twitter !== undefined ? body.twitter : existing.twitter,
        otherSocialsJson:
          body.otherSocials !== undefined ? JSON.stringify(body.otherSocials) : existing.otherSocialsJson,
        seoTitle: body.seoTitle !== undefined ? body.seoTitle : existing.seoTitle,
        metaDescription: body.metaDescription !== undefined ? body.metaDescription : existing.metaDescription,
        canonicalUrl: body.canonicalUrl !== undefined ? body.canonicalUrl : existing.canonicalUrl,
        schemaJson: body.schemaJson !== undefined ? body.schemaJson : existing.schemaJson,
        isActive: body.isActive !== undefined ? Boolean(body.isActive) : existing.isActive,
        userId: body.userId !== undefined ? body.userId || null : existing.userId,
      },
    });

    // Keep linked posts' authorName in sync when author displayName changes
    if (updated.displayName !== existing.displayName) {
      await prisma.post.updateMany({
        where: { authorProfileId: updated.id },
        data: { authorName: updated.displayName },
      });
    }

    await createAuditLog({
      userId: user.id,
      userName: user.name,
      action: 'UPDATE_AUTHOR',
      entityType: 'author',
      entityId: updated.id,
      details: { displayName: updated.displayName, isActive: updated.isActive },
    });

    revalidateSite([`/author/${updated.slug}`, `/author/${existing.slug}`, '/blogs']);
    return NextResponse.json({ success: true, author: updated });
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
    const reassignToId = searchParams.get('reassignToId');
    if (!id) return NextResponse.json({ error: 'Author ID required' }, { status: 400 });

    const target = await prisma.authorProfile.findUnique({ where: { id } });
    if (!target) return NextResponse.json({ error: 'Author not found' }, { status: 404 });

    const assignedPostsCount = await prisma.post.count({
      where: {
        OR: [{ authorProfileId: id }, { authorName: target.displayName }],
      },
    });

    if (assignedPostsCount > 0) {
      if (!reassignToId) {
        return NextResponse.json(
          {
            error: `Cannot delete "${target.displayName}": ${assignedPostsCount} article(s) are assigned to this author. Select a fallback/replacement author to reassign posts before deletion.`,
            requiresReassignment: true,
            assignedPostsCount,
          },
          { status: 409 }
        );
      }

      if (reassignToId === 'fallback_editorial') {
        await prisma.post.updateMany({
          where: { OR: [{ authorProfileId: id }, { authorName: target.displayName }] },
          data: { authorProfileId: null, authorName: 'Neptune Editorial' },
        });
      } else {
        const replacement = await prisma.authorProfile.findUnique({ where: { id: reassignToId } });
        if (!replacement || replacement.id === id) {
          return NextResponse.json({ error: 'Valid replacement author required.' }, { status: 400 });
        }
        await prisma.post.updateMany({
          where: { OR: [{ authorProfileId: id }, { authorName: target.displayName }] },
          data: { authorProfileId: replacement.id, authorName: replacement.displayName },
        });
      }
    }

    await prisma.authorProfile.delete({ where: { id } });

    await createAuditLog({
      userId: user.id,
      userName: user.name,
      action: 'DELETE_AUTHOR',
      entityType: 'author',
      entityId: id,
      details: { deletedAuthor: target.displayName, reassignedTo: reassignToId || 'none' },
    });

    revalidateSite([`/author/${target.slug}`, '/blogs']);
    return NextResponse.json({ success: true, message: 'Author deleted cleanly while preserving all articles.' });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
