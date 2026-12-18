import { NextRequest, NextResponse } from 'next/server';
import { promises as fs } from 'fs';
import path from 'path';
import { prisma } from '@/lib/prisma';
import { authenticateRequest } from '@/lib/auth';
import { createAuditLog } from '@/lib/audit';
import { revalidateSite } from '@/lib/revalidateSite';

const BACKUP_DIR = path.join(process.cwd(), 'backups');

async function buildFullSnapshot(creatorName: string) {
  const [
    pages,
    posts,
    products,
    productCategories,
    categories,
    tags,
    events,
    authors,
    blogComments,
    menus,
    menuItems,
    settings,
    clients,
    seoMetadata,
    redirects,
    forms,
    formFields,
    submissions,
    customFieldGroups,
    customFieldDefinitions,
    customFieldValues,
    builderTemplates,
    conversionFunnels,
    llmsTxtVersions,
  ] = await Promise.all([
    prisma.page.findMany(),
    prisma.post.findMany(),
    prisma.product.findMany(),
    prisma.productCategory.findMany(),
    prisma.category.findMany(),
    prisma.tag.findMany(),
    prisma.event.findMany(),
    prisma.authorProfile.findMany(),
    prisma.blogComment.findMany(),
    prisma.menu.findMany(),
    prisma.menuItem.findMany(),
    prisma.websiteSetting.findMany(),
    prisma.client.findMany(),
    prisma.seoMetadata.findMany(),
    prisma.redirect.findMany(),
    prisma.form.findMany(),
    prisma.formField.findMany(),
    prisma.formSubmission.findMany(),
    prisma.customFieldGroup.findMany(),
    prisma.customFieldDefinition.findMany(),
    prisma.customFieldValue.findMany(),
    prisma.builderTemplate.findMany(),
    prisma.conversionFunnel.findMany(),
    prisma.llmsTxtVersion.findMany(),
  ]);

  return {
    meta: {
      site: 'Neptune Automatic Pvt. Ltd.',
      timestamp: new Date().toISOString(),
      version: '2.0.0',
      creator: creatorName,
    },
    data: {
      pages,
      posts,
      products,
      productCategories,
      categories,
      tags,
      events,
      authors,
      blogComments,
      menus,
      menuItems,
      settings,
      clients,
      seoMetadata,
      redirects,
      forms,
      formFields,
      submissions,
      customFieldGroups,
      customFieldDefinitions,
      customFieldValues,
      builderTemplates,
      conversionFunnels,
      llmsTxtVersions,
    },
  };
}

export async function GET(request: NextRequest) {
  const user = await authenticateRequest(request);
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const downloadId = searchParams.get('download');

  try {
    if (downloadId) {
      const backup = await prisma.backup.findUnique({ where: { id: downloadId } });
      if (!backup || !(await fs.stat(backup.filePath).catch(() => null))) {
        return NextResponse.json({ error: 'Backup file not found on disk' }, { status: 404 });
      }

      const fileData = await fs.readFile(backup.filePath, 'utf-8');
      return new Response(fileData, {
        headers: {
          'Content-Type': 'application/json',
          'Content-Disposition': `attachment; filename="${backup.filename}"`,
        },
      });
    }

    const [backups, scheduleRow] = await Promise.all([
      prisma.backup.findMany({
        orderBy: { createdAt: 'desc' },
        take: 30,
      }),
      prisma.websiteSetting.findUnique({ where: { key: 'backup_schedule_interval' } }),
    ]);

    return NextResponse.json({
      backups: backups.map((b) => ({
        ...b,
        size: b.fileSize,
      })),
      scheduleInterval: scheduleRow?.value || 'manual',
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
    const body = await request.json().catch(() => ({}));
    const action = body?.action || 'create';

    if (action === 'save_schedule') {
      const interval = String(body.scheduleInterval || 'manual');
      await prisma.websiteSetting.upsert({
        where: { key: 'backup_schedule_interval' },
        update: { value: interval, group: 'system', isPublic: false },
        create: { key: 'backup_schedule_interval', value: interval, group: 'system', isPublic: false },
      });
      return NextResponse.json({ success: true, scheduleInterval: interval });
    }

    if (action === 'restore') {
      const backupId = String(body.backupId || '');
      if (!backupId) return NextResponse.json({ error: 'backupId is required.' }, { status: 400 });

      const target = await prisma.backup.findUnique({ where: { id: backupId } });
      if (!target) return NextResponse.json({ error: 'Backup record not found.' }, { status: 404 });

      const rawJson = await fs.readFile(target.filePath, 'utf-8');
      const parsed = JSON.parse(rawJson);
      const data = parsed?.data;
      if (!data || typeof data !== 'object') {
        return NextResponse.json({ error: 'Invalid backup archive format.' }, { status: 400 });
      }

      // Create an automatic pre-restore safety snapshot before modifying any rows
      await fs.mkdir(BACKUP_DIR, { recursive: true });
      const safetyPayload = await buildFullSnapshot(`${user.name} (Pre-Restore Safety)`);
      const safetyFilename = `pre-restore-${new Date().toISOString().replace(/[:.]/g, '-')}.json`;
      const safetyPath = path.join(BACKUP_DIR, safetyFilename);
      await fs.writeFile(safetyPath, JSON.stringify(safetyPayload, null, 2), 'utf-8');
      const safetyStat = await fs.stat(safetyPath);
      await prisma.backup.create({
        data: {
          filename: safetyFilename,
          filePath: safetyPath,
          fileSize: safetyStat.size,
          type: 'pre_restore',
          status: 'completed',
          createdBy: user.name,
        },
      });

      // Upsert restored CMS entities safely
      const restoredCounts: Record<string, number> = {};

      if (Array.isArray(data.pages)) {
        for (const p of data.pages) {
          const { id, authorId, ...rest } = p;
          await prisma.page.upsert({ where: { slug: p.slug }, update: rest, create: { ...p, authorId: null } });
        }
        restoredCounts.pages = data.pages.length;
      }

      if (Array.isArray(data.posts)) {
        for (const p of data.posts) {
          const { id, authorId, authorProfileId, ...rest } = p;
          await prisma.post.upsert({ where: { slug: p.slug }, update: rest, create: { ...rest, id, authorId: null, authorProfileId: null } });
        }
        restoredCounts.posts = data.posts.length;
      }

      if (Array.isArray(data.productCategories)) {
        for (const c of data.productCategories) {
          const { parentId, ...rest } = c;
          await prisma.productCategory.upsert({ where: { slug: c.slug }, update: rest, create: { ...rest, parentId: null } });
        }
        restoredCounts.productCategories = data.productCategories.length;
      }

      if (Array.isArray(data.products)) {
        for (const pr of data.products) {
          const { categoryId, ...rest } = pr;
          await prisma.product.upsert({ where: { slug: pr.slug }, update: rest, create: { ...rest, categoryId: null } });
        }
        restoredCounts.products = data.products.length;
      }

      if (Array.isArray(data.events)) {
        for (const ev of data.events) {
          await prisma.event.upsert({ where: { slug: ev.slug }, update: ev, create: ev });
        }
        restoredCounts.events = data.events.length;
      }

      if (Array.isArray(data.seoMetadata)) {
        for (const s of data.seoMetadata) {
          if (s.entitySlug) {
            await prisma.seoMetadata.upsert({
              where: { entityType_entitySlug: { entityType: s.entityType, entitySlug: s.entitySlug } },
              update: s,
              create: s,
            });
          }
        }
        restoredCounts.seoMetadata = data.seoMetadata.length;
      }

      if (Array.isArray(data.redirects)) {
        for (const r of data.redirects) {
          await prisma.redirect.upsert({ where: { sourceUrl: r.sourceUrl }, update: r, create: r });
        }
        restoredCounts.redirects = data.redirects.length;
      }

      await createAuditLog({
        userId: user.id,
        userName: user.name,
        action: 'RESTORE_BACKUP',
        entityType: 'backup',
        entityId: target.id,
        details: { filename: target.filename, restoredCounts, safetyBackup: safetyFilename },
      });

      revalidateSite();
      return NextResponse.json({
        success: true,
        message: `Snapshot "${target.filename}" restored cleanly (safety backup saved as ${safetyFilename}).`,
        restoredCounts,
      });
    }

    await fs.mkdir(BACKUP_DIR, { recursive: true });
    const backupPayload = await buildFullSnapshot(user.name);
    const filename = `backup-neptune-${new Date().toISOString().replace(/[:.]/g, '-')}.json`;
    const filePath = path.join(BACKUP_DIR, filename);
    const content = JSON.stringify(backupPayload, null, 2);

    await fs.writeFile(filePath, content, 'utf-8');
    const stats = await fs.stat(filePath);

    const backupRecord = await prisma.backup.create({
      data: {
        filename,
        filePath,
        fileSize: stats.size,
        type: 'full_cms_json',
        status: 'completed',
        createdBy: user.name,
      },
    });

    await createAuditLog({
      userId: user.id,
      userName: user.name,
      action: 'CREATE_BACKUP',
      entityType: 'backup',
      entityId: backupRecord.id,
      details: { filename, size: stats.size },
    });

    return NextResponse.json({
      success: true,
      message: 'Full database backup snapshot generated successfully',
      backup: { ...backupRecord, size: backupRecord.fileSize },
    });
  } catch (error: any) {
    console.error('Backup error:', error);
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
    if (!id) return NextResponse.json({ error: 'Backup ID required' }, { status: 400 });

    const existing = await prisma.backup.findUnique({ where: { id } });
    if (!existing) return NextResponse.json({ error: 'Backup not found' }, { status: 404 });

    try {
      if (existing.filePath && (await fs.stat(existing.filePath).catch(() => null))) {
        await fs.unlink(existing.filePath);
      }
    } catch {}

    await prisma.backup.delete({ where: { id } });

    await createAuditLog({
      userId: user.id,
      userName: user.name,
      action: 'DELETE_BACKUP',
      entityType: 'backup',
      entityId: id,
      details: { filename: existing.filename },
    });

    return NextResponse.json({ success: true, message: 'Backup deleted successfully' });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
