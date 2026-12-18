import { NextRequest, NextResponse } from 'next/server';
import { promises as fs } from 'fs';
import path from 'path';
import crypto from 'crypto';
import { prisma } from '@/lib/prisma';
import { authenticateRequest } from '@/lib/auth';
import { createAuditLog } from '@/lib/audit';

const UPLOAD_DIR = path.join(process.cwd(), 'public', 'assets', 'uploads');
const MAX_FILE_BYTES = 25 * 1024 * 1024; // 25 MB per file

const ALLOWED_EXTENSIONS = [
  'jpg', 'jpeg', 'png', 'webp', 'avif', 'svg', 'gif',
  'pdf', 'doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx',
  'mp4', 'mov', 'webm', 'txt', 'xml',
];

async function findLiveMediaReferences(url: string): Promise<string[]> {
  if (!url) return [];
  const refs: string[] = [];

  const [pages, posts, products, categories, events, authors, clients, settings] = await Promise.all([
    prisma.page.findMany({
      where: {
        OR: [
          { featuredImage: url },
          { contentHtml: { contains: url } },
          { contentJson: { contains: url } },
        ],
      },
      select: { title: true, slug: true },
      take: 10,
    }),
    prisma.post.findMany({
      where: {
        OR: [
          { featuredImage: url },
          { contentHtml: { contains: url } },
          { contentJson: { contains: url } },
        ],
      },
      select: { title: true, slug: true },
      take: 10,
    }),
    prisma.product.findMany({
      where: {
        OR: [
          { imagesJson: { contains: url } },
          { brochureUrl: url },
          { datasheetUrl: url },
          { downloadsJson: { contains: url } },
        ],
      },
      select: { name: true, slug: true },
      take: 10,
    }),
    prisma.productCategory.findMany({
      where: {
        OR: [{ heroImage: url }, { bannerImage: url }],
      },
      select: { name: true, slug: true },
      take: 10,
    }),
    prisma.event.findMany({
      where: {
        OR: [{ featuredImage: url }, { galleryImagesJson: { contains: url } }],
      },
      select: { shortName: true, slug: true },
      take: 10,
    }),
    prisma.authorProfile.findMany({
      where: { photoUrl: url },
      select: { displayName: true, slug: true },
      take: 10,
    }),
    prisma.client.findMany({
      where: { logoSrc: url },
      select: { name: true },
      take: 10,
    }),
    prisma.websiteSetting.findMany({
      where: { value: { contains: url } },
      select: { key: true },
      take: 10,
    }),
  ]);

  pages.forEach((p) => refs.push(`Page: ${p.title} (/${p.slug})`));
  posts.forEach((p) => refs.push(`Blog: ${p.title} (/blogs/${p.slug})`));
  products.forEach((p) => refs.push(`Product: ${p.name}`));
  categories.forEach((c) => refs.push(`Product Category: ${c.name}`));
  events.forEach((e) => refs.push(`Event: ${e.shortName}`));
  authors.forEach((a) => refs.push(`Author: ${a.displayName}`));
  clients.forEach((c) => refs.push(`Client: ${c.name}`));
  settings.forEach((s) => refs.push(`Setting: ${s.key}`));

  return refs;
}

export async function GET(request: NextRequest) {
  const user = await authenticateRequest(request);
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const search = (searchParams.get('search') || '').trim();
  const type = searchParams.get('type') || '';
  const folder = searchParams.get('folder') || '';
  const sort = searchParams.get('sort') || 'date_desc';
  const limit = Math.min(200, Math.max(1, parseInt(searchParams.get('limit') || '60', 10)));
  const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10));
  const skip = (page - 1) * limit;

  const where: any = {};
  if (folder && folder !== 'all') where.folder = folder;
  if (type === 'image') where.mimeType = { startsWith: 'image/' };
  else if (type === 'video') where.mimeType = { startsWith: 'video/' };
  else if (type === 'pdf') where.extension = 'pdf';
  else if (type === 'document') {
    where.extension = { in: ['pdf', 'doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx', 'txt', 'xml'] };
  }

  if (search) {
    where.OR = [
      { filename: { contains: search } },
      { originalName: { contains: search } },
      { title: { contains: search } },
      { altText: { contains: search } },
      { caption: { contains: search } },
    ];
  }

  let orderBy: any = { createdAt: 'desc' };
  if (sort === 'date_asc') orderBy = { createdAt: 'asc' };
  else if (sort === 'size_desc') orderBy = { size: 'desc' };
  else if (sort === 'size_asc') orderBy = { size: 'asc' };
  else if (sort === 'name_asc') orderBy = { originalName: 'asc' };

  try {
    const [media, total, allMediaStats, folderRecords] = await Promise.all([
      prisma.media.findMany({
        where,
        skip,
        take: limit,
        orderBy,
        include: {
          uploadedBy: { select: { id: true, name: true, email: true } },
          _count: { select: { usages: true } },
        },
      }),
      prisma.media.count({ where }),
      prisma.media.findMany({
        select: { mimeType: true, extension: true, size: true, folder: true },
      }),
      prisma.mediaFolder.findMany({ orderBy: { name: 'asc' } }),
    ]);

    const folderMap = new Map<string, { name: string; slug: string; count: number; isSystem?: boolean }>();
    folderMap.set('general', { name: 'General', slug: 'general', count: 0, isSystem: true });
    for (const f of folderRecords) {
      folderMap.set(f.slug, { name: f.name, slug: f.slug, count: 0 });
    }

    let imagesCount = 0;
    let videosCount = 0;
    let pdfsCount = 0;
    let docsCount = 0;
    let totalBytes = 0;

    for (const item of allMediaStats) {
      totalBytes += item.size || 0;
      if (item.mimeType.startsWith('image/')) imagesCount++;
      else if (item.mimeType.startsWith('video/')) videosCount++;
      if (item.extension.toLowerCase() === 'pdf') pdfsCount++;
      if (['pdf', 'doc', 'docx', 'xls', 'xlsx', 'ppt', 'pptx', 'txt'].includes(item.extension.toLowerCase())) {
        docsCount++;
      }
      const fSlug = item.folder || 'general';
      if (!folderMap.has(fSlug)) {
        folderMap.set(fSlug, { name: fSlug, slug: fSlug, count: 0 });
      }
      folderMap.get(fSlug)!.count++;
    }

    return NextResponse.json({
      media,
      stats: {
        totalFiles: allMediaStats.length,
        imagesCount,
        videosCount,
        pdfsCount,
        docsCount,
        totalBytes,
      },
      folders: Array.from(folderMap.values()),
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.max(1, Math.ceil(total / limit)),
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
    const contentType = request.headers.get('content-type') || '';

    // JSON actions: create_folder, move_folder, bulk_delete, attach_webp, check_usage
    if (contentType.includes('application/json')) {
      const body = await request.json();
      const action = body?.action;

      if (action === 'create_folder') {
        const rawName = String(body.name || '').trim();
        if (!rawName) return NextResponse.json({ error: 'Folder name is required.' }, { status: 400 });
        const slug = rawName
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/(^-|-$)/g, '');
        if (!slug) return NextResponse.json({ error: 'Invalid folder name.' }, { status: 400 });

        const existing = await prisma.mediaFolder.findUnique({ where: { slug } });
        if (existing) {
          return NextResponse.json({ error: `Folder "${rawName}" already exists.` }, { status: 409 });
        }

        const folder = await prisma.mediaFolder.create({
          data: { name: rawName, slug, parentId: body.parentId || null },
        });
        await createAuditLog({
          userId: user.id,
          userName: user.name,
          action: 'CREATE_MEDIA_FOLDER',
          entityType: 'media',
          entityId: folder.id,
          details: { name: rawName, slug },
        });
        return NextResponse.json({ success: true, folder });
      }

      if (action === 'move_folder') {
        const ids: string[] = Array.isArray(body.ids) ? body.ids : [];
        const targetFolder = String(body.folder || 'general').trim() || 'general';
        if (ids.length === 0) return NextResponse.json({ error: 'No media items selected.' }, { status: 400 });

        await prisma.media.updateMany({
          where: { id: { in: ids } },
          data: { folder: targetFolder },
        });
        return NextResponse.json({ success: true, movedCount: ids.length, folder: targetFolder });
      }

      if (action === 'check_usage') {
        const id = String(body.id || '');
        const media = await prisma.media.findUnique({ where: { id } });
        if (!media) return NextResponse.json({ error: 'Media not found' }, { status: 404 });
        const references = await findLiveMediaReferences(media.url);
        return NextResponse.json({ success: true, references, count: references.length });
      }

      if (action === 'bulk_delete') {
        const ids: string[] = Array.isArray(body.ids) ? body.ids : [];
        const force = Boolean(body.force);
        if (ids.length === 0) return NextResponse.json({ error: 'No items selected.' }, { status: 400 });

        const items = await prisma.media.findMany({
          where: { id: { in: ids } },
          include: { _count: { select: { usages: true } } },
        });

        if (!force) {
          const inUseWarnings: { id: string; filename: string; references: string[] }[] = [];
          for (const item of items) {
            const liveRefs = await findLiveMediaReferences(item.url);
            if (liveRefs.length > 0 || item._count.usages > 0) {
              inUseWarnings.push({
                id: item.id,
                filename: item.originalName,
                references: liveRefs.length > 0 ? liveRefs : [`${item._count.usages} recorded media usage link(s)`],
              });
            }
          }
          if (inUseWarnings.length > 0) {
            return NextResponse.json(
              {
                error: `${inUseWarnings.length} selected file(s) are currently referenced by live content. Confirm force delete to remove them anyway.`,
                inUse: true,
                warnings: inUseWarnings,
              },
              { status: 409 }
            );
          }
        }

        let deleted = 0;
        for (const item of items) {
          try {
            if (item.path && (await fs.stat(item.path).catch(() => null))) {
              await fs.unlink(item.path);
            }
          } catch {}
          await prisma.media.delete({ where: { id: item.id } });
          deleted++;
        }

        await createAuditLog({
          userId: user.id,
          userName: user.name,
          action: 'BULK_DELETE_MEDIA',
          entityType: 'media',
          details: { count: deleted, force },
        });

        return NextResponse.json({ success: true, deletedCount: deleted });
      }

      return NextResponse.json({ error: 'Unsupported media JSON action.' }, { status: 400 });
    }

    // Multipart upload / replacement / WebP attachment
    const formData = await request.formData();
    const multiFiles = formData.getAll('files') as File[];
    const singleFile = formData.get('file') as File | null;
    const files: File[] = multiFiles.length > 0 ? multiFiles : singleFile ? [singleFile] : [];

    const altText = (formData.get('altText') as string) || '';
    const title = (formData.get('title') as string) || '';
    const caption = (formData.get('caption') as string) || '';
    const description = (formData.get('description') as string) || '';
    const folder = (formData.get('folder') as string) || 'general';
    const replaceId = (formData.get('replaceId') as string) || '';
    const webpForId = (formData.get('webpForId') as string) || '';
    const allowDuplicate = formData.get('allowDuplicate') === 'true';

    if (files.length === 0) {
      return NextResponse.json({ error: 'No files uploaded.' }, { status: 400 });
    }

    await fs.mkdir(UPLOAD_DIR, { recursive: true });

    // Attach converted WebP version next to original image
    if (webpForId && files[0]) {
      const original = await prisma.media.findUnique({ where: { id: webpForId } });
      if (!original) return NextResponse.json({ error: 'Original media record not found.' }, { status: 404 });
      const file = files[0];
      const base = path.basename(original.filename, path.extname(original.filename));
      const webpFilename = `${base}.webp`;
      const webpPath = path.join(UPLOAD_DIR, webpFilename);
      const webpUrl = `/assets/uploads/${webpFilename}`;
      const buffer = Buffer.from(await file.arrayBuffer());
      await fs.writeFile(webpPath, buffer);

      const updated = await prisma.media.update({
        where: { id: original.id },
        data: { optimizedWebpUrl: webpUrl },
      });
      return NextResponse.json({ success: true, media: updated, webpUrl });
    }

    // Replace existing media file in-place (preserving record & existing URL path where possible)
    if (replaceId && files[0]) {
      const existing = await prisma.media.findUnique({ where: { id: replaceId } });
      if (!existing) return NextResponse.json({ error: 'Target media item not found.' }, { status: 404 });

      const file = files[0];
      const rawExt = path.extname(file.name).toLowerCase().replace('.', '');
      if (!ALLOWED_EXTENSIONS.includes(rawExt)) {
        return NextResponse.json({ error: `File type ".${rawExt}" is not allowed.` }, { status: 400 });
      }
      if (file.size > MAX_FILE_BYTES) {
        return NextResponse.json({ error: 'File exceeds maximum 25 MB limit.' }, { status: 400 });
      }

      const bytes = await file.arrayBuffer();
      const buffer = Buffer.from(bytes);
      const checksum = crypto.createHash('sha256').update(buffer).digest('hex');

      const sameExt = rawExt === existing.extension.toLowerCase();
      const targetFilename = sameExt
        ? existing.filename
        : `${path.basename(existing.filename, path.extname(existing.filename))}-${Date.now()}.${rawExt}`;
      const targetPath = path.join(UPLOAD_DIR, targetFilename);
      const targetUrl = `/assets/uploads/${targetFilename}`;

      if (!sameExt && existing.path) {
        try {
          await fs.unlink(existing.path);
        } catch {}
      }
      await fs.writeFile(targetPath, buffer);

      const updated = await prisma.media.update({
        where: { id: existing.id },
        data: {
          filename: targetFilename,
          originalName: file.name,
          mimeType: file.type || `application/${rawExt}`,
          extension: rawExt,
          size: file.size,
          path: targetPath,
          url: targetUrl,
          checksum,
        },
      });

      await createAuditLog({
        userId: user.id,
        userName: user.name,
        action: 'REPLACE_MEDIA',
        entityType: 'media',
        entityId: updated.id,
        details: { previousUrl: existing.url, newUrl: updated.url, size: file.size },
      });

      return NextResponse.json({ success: true, media: updated, replaced: true });
    }

    const uploadedMediaRecords: any[] = [];
    const duplicatesDetected: { filename: string; existingUrl: string; existingId: string }[] = [];

    for (const file of files) {
      const originalName = file.name;
      const rawExt = path.extname(originalName).toLowerCase().replace('.', '');

      if (!ALLOWED_EXTENSIONS.includes(rawExt)) {
        return NextResponse.json(
          { error: `File type ".${rawExt}" is not permitted for security.` },
          { status: 400 }
        );
      }

      if (file.size > MAX_FILE_BYTES) {
        return NextResponse.json(
          { error: `File "${originalName}" exceeds the 25 MB upload limit.` },
          { status: 400 }
        );
      }

      const bytes = await file.arrayBuffer();
      const buffer = Buffer.from(bytes);
      const checksum = crypto.createHash('sha256').update(buffer).digest('hex');

      const existingDuplicate = await prisma.media.findFirst({
        where: { checksum },
        select: { id: true, url: true, originalName: true },
      });

      if (existingDuplicate && !allowDuplicate && files.length === 1) {
        return NextResponse.json(
          {
            error: `Duplicate file detected: identical binary already exists as "${existingDuplicate.originalName}".`,
            duplicate: existingDuplicate,
          },
          { status: 409 }
        );
      }

      if (existingDuplicate) {
        duplicatesDetected.push({
          filename: originalName,
          existingUrl: existingDuplicate.url,
          existingId: existingDuplicate.id,
        });
      }

      const baseName = path
        .basename(originalName, path.extname(originalName))
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '') || 'asset';

      const uniqueFilename = `${baseName}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}.${rawExt}`;
      const filePath = path.join(UPLOAD_DIR, uniqueFilename);
      const publicUrl = `/assets/uploads/${uniqueFilename}`;

      await fs.writeFile(filePath, buffer);

      const mediaRecord = await prisma.media.create({
        data: {
          filename: uniqueFilename,
          originalName,
          mimeType: file.type || `application/${rawExt}`,
          extension: rawExt,
          size: file.size,
          path: filePath,
          url: publicUrl,
          altText: altText || baseName.replace(/-/g, ' '),
          title: title || originalName,
          caption: caption || null,
          description: description || null,
          folder,
          checksum,
          uploadedById: user.id,
        },
      });

      uploadedMediaRecords.push(mediaRecord);

      await createAuditLog({
        userId: user.id,
        userName: user.name,
        action: 'UPLOAD_MEDIA',
        entityType: 'media',
        entityId: mediaRecord.id,
        details: { filename: uniqueFilename, size: file.size, folder },
      });
    }

    return NextResponse.json({
      success: true,
      media: uploadedMediaRecords[0] || null,
      items: uploadedMediaRecords,
      duplicatesDetected,
    });
  } catch (error: any) {
    console.error('Media upload error:', error);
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
    const { id, altText, title, caption, description, folder, newFilename } = body;

    if (!id) return NextResponse.json({ error: 'Media ID required' }, { status: 400 });

    const existing = await prisma.media.findUnique({ where: { id } });
    if (!existing) return NextResponse.json({ error: 'Media not found' }, { status: 404 });

    let nextFilename = existing.filename;
    let nextPath = existing.path;
    let nextUrl = existing.url;

    if (newFilename && typeof newFilename === 'string') {
      const cleanBase = path
        .basename(newFilename.trim(), path.extname(newFilename.trim()))
        .toLowerCase()
        .replace(/[^a-z0-9-_]+/g, '-')
        .replace(/(^-|-$)/g, '');
      if (!cleanBase) {
        return NextResponse.json({ error: 'Invalid filename' }, { status: 400 });
      }
      const candidateFilename = `${cleanBase}.${existing.extension}`;
      if (candidateFilename !== existing.filename) {
        const candidatePath = path.join(UPLOAD_DIR, candidateFilename);
        const alreadyExists = await fs.stat(candidatePath).catch(() => null);
        if (alreadyExists) {
          return NextResponse.json(
            { error: `A physical file named "${candidateFilename}" already exists.` },
            { status: 409 }
          );
        }
        if (existing.path && (await fs.stat(existing.path).catch(() => null))) {
          await fs.rename(existing.path, candidatePath);
        }
        nextFilename = candidateFilename;
        nextPath = candidatePath;
        nextUrl = `/assets/uploads/${candidateFilename}`;
      }
    }

    const updated = await prisma.media.update({
      where: { id },
      data: {
        filename: nextFilename,
        path: nextPath,
        url: nextUrl,
        altText: altText !== undefined ? altText : undefined,
        title: title !== undefined ? title : undefined,
        caption: caption !== undefined ? caption : undefined,
        description: description !== undefined ? description : undefined,
        folder: folder !== undefined ? folder : undefined,
      },
    });

    await createAuditLog({
      userId: user.id,
      userName: user.name,
      action: 'UPDATE_MEDIA',
      entityType: 'media',
      entityId: updated.id,
      details: { filename: updated.filename, folder: updated.folder },
    });

    return NextResponse.json({ success: true, media: updated });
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
    const force = searchParams.get('force') === 'true';

    if (!id) return NextResponse.json({ error: 'Media ID required' }, { status: 400 });

    const media = await prisma.media.findUnique({
      where: { id },
      include: { _count: { select: { usages: true } } },
    });

    if (!media) {
      return NextResponse.json({ error: 'Media not found' }, { status: 404 });
    }

    const liveRefs = await findLiveMediaReferences(media.url);
    if ((media._count.usages > 0 || liveRefs.length > 0) && !force) {
      return NextResponse.json(
        {
          error: `Referenced on ${Math.max(media._count.usages, liveRefs.length)} live item(s): ${liveRefs.slice(0, 3).join(', ')}. Confirm force delete if you still want to remove it.`,
          inUse: true,
          usageCount: Math.max(media._count.usages, liveRefs.length),
          references: liveRefs,
        },
        { status: 409 }
      );
    }

    try {
      if (media.path && (await fs.stat(media.path).catch(() => null))) {
        await fs.unlink(media.path);
      }
    } catch (fsErr) {
      console.warn('Could not remove file from disk:', fsErr);
    }

    await prisma.media.delete({ where: { id } });

    await createAuditLog({
      userId: user.id,
      userName: user.name,
      action: 'DELETE_MEDIA',
      entityType: 'media',
      entityId: id,
      details: { filename: media.filename, force },
    });

    return NextResponse.json({ success: true, message: 'Media deleted successfully' });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
