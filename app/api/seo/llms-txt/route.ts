import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { authenticateRequest } from '@/lib/auth';
import { createAuditLog } from '@/lib/audit';
import { revalidateSite } from '@/lib/revalidateSite';
import {
  generateDynamicLlmsTxt,
  validateLlmsTxtMarkdown,
  writePublicLlmsTxtFile,
  getConfiguredBaseDomain,
} from '@/lib/seo/llmsTxt';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const user = await authenticateRequest(request);
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const origin = new URL(request.url).origin;
    const verify = new URL(request.url).searchParams.get('verify') === '1';

    const [versions, published, draft, autoPreview, baseDomain] = await Promise.all([
      prisma.llmsTxtVersion.findMany({
        orderBy: { versionNumber: 'desc' },
        take: 25,
      }),
      prisma.llmsTxtVersion.findFirst({
        where: { status: 'published' },
        orderBy: { versionNumber: 'desc' },
      }),
      prisma.llmsTxtVersion.findFirst({
        where: { status: 'draft' },
        orderBy: { versionNumber: 'desc' },
      }),
      generateDynamicLlmsTxt(origin),
      getConfiguredBaseDomain(origin),
    ]);

    let liveCheck: { ok: boolean; status: number | null; byteSize: number; checkedAt: string } | null = null;
    if (verify) {
      try {
        const res = await fetch(`${origin}/llms.txt`, { cache: 'no-store' });
        const text = await res.text();
        liveCheck = {
          ok: res.ok,
          status: res.status,
          byteSize: Buffer.byteLength(text, 'utf8'),
          checkedAt: new Date().toISOString(),
        };
        if (published && res.ok) {
          await prisma.llmsTxtVersion.update({
            where: { id: published.id },
            data: { liveHttpStatus: res.status, liveVerifiedAt: new Date() },
          });
        }
      } catch {
        liveCheck = { ok: false, status: null, byteSize: 0, checkedAt: new Date().toISOString() };
      }
    }

    return NextResponse.json({
      livePublicUrl: `${baseDomain}/llms.txt`,
      localRootUrl: `${origin}/llms.txt`,
      published,
      draft,
      autoPreview,
      versions,
      liveCheck,
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const user = await authenticateRequest(request);
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const origin = new URL(request.url).origin;
    const baseDomain = await getConfiguredBaseDomain(origin);
    const contentType = request.headers.get('content-type') || '';

    // Upload .txt / .md file
    if (contentType.includes('multipart/form-data')) {
      const formData = await request.formData();
      const file = formData.get('file') as File | null;
      const publishNow = String(formData.get('publish') || 'true') === 'true';

      if (!file) return NextResponse.json({ error: 'No file selected.' }, { status: 400 });
      const lower = (file.name || '').toLowerCase();
      if (!lower.endsWith('.txt') && !lower.endsWith('.md')) {
        return NextResponse.json({ error: 'Upload a .txt or .md Markdown file.' }, { status: 400 });
      }
      const text = await file.text();
      const val = validateLlmsTxtMarkdown(text);
      if (val.status === 'invalid') {
        return NextResponse.json({ error: val.errors.join(' ') }, { status: 400 });
      }

      const maxRow = await prisma.llmsTxtVersion.findFirst({ orderBy: { versionNumber: 'desc' } });
      const nextVer = (maxRow?.versionNumber || 0) + 1;

      if (publishNow) {
        await prisma.llmsTxtVersion.updateMany({ where: { status: 'published' }, data: { status: 'archived' } });
      }

      const version = await prisma.llmsTxtVersion.create({
        data: {
          versionNumber: nextVer,
          mode: 'manual',
          content: text,
          sizeBytes: Buffer.byteLength(text, 'utf8'),
          validationStatus: val.status,
          validationErrors: JSON.stringify(val.errors),
          status: publishNow ? 'published' : 'draft',
          liveUrl: `${baseDomain}/llms.txt`,
          publishedAt: publishNow ? new Date() : null,
          createdByName: user.name,
        },
      });

      if (publishNow) {
        writePublicLlmsTxtFile(text);
        revalidateSite(['/llms.txt']);
      }

      return NextResponse.json({ success: true, version, validation: val });
    }

    const body = await request.json();
    const { action, content, mode = 'manual', versionId, confirmOverwrite } = body;

    if (action === 'generate') {
      const currentPublished = await prisma.llmsTxtVersion.findFirst({
        where: { status: 'published' },
        orderBy: { versionNumber: 'desc' },
      });
      if (currentPublished?.mode === 'manual' && !confirmOverwrite) {
        return NextResponse.json(
          {
            requiresConfirmation: true,
            warning: 'Current llms.txt is in Manual Override mode. Regenerating will replace manual edits in your draft preview.',
          },
          { status: 409 }
        );
      }
      const autoContent = await generateDynamicLlmsTxt(origin);
      const val = validateLlmsTxtMarkdown(autoContent);
      return NextResponse.json({ success: true, generatedContent: autoContent, validation: val });
    }

    if (action === 'validate') {
      const val = validateLlmsTxtMarkdown(String(content || ''));
      return NextResponse.json({ success: true, validation: val });
    }

    if (action === 'save_draft' || action === 'publish') {
      const text = String(content || '');
      const val = validateLlmsTxtMarkdown(text);
      if (val.status === 'invalid') {
        return NextResponse.json({ error: val.errors.join(' '), validation: val }, { status: 400 });
      }

      const maxRow = await prisma.llmsTxtVersion.findFirst({ orderBy: { versionNumber: 'desc' } });
      const nextVer = (maxRow?.versionNumber || 0) + 1;
      const isPub = action === 'publish';

      if (isPub) {
        await prisma.llmsTxtVersion.updateMany({ where: { status: 'published' }, data: { status: 'archived' } });
      }

      let liveHttpStatus: number | null = null;
      let liveVerifiedAt: Date | null = null;

      const version = await prisma.llmsTxtVersion.create({
        data: {
          versionNumber: nextVer,
          mode: mode === 'auto' ? 'auto' : 'manual',
          content: text,
          sizeBytes: Buffer.byteLength(text, 'utf8'),
          validationStatus: val.status,
          validationErrors: JSON.stringify(val.errors),
          status: isPub ? 'published' : 'draft',
          liveUrl: `${baseDomain}/llms.txt`,
          publishedAt: isPub ? new Date() : null,
          createdByName: user.name,
        },
      });

      if (isPub) {
        writePublicLlmsTxtFile(text);
        revalidateSite(['/llms.txt']);
        try {
          const checkRes = await fetch(`${origin}/llms.txt`, { cache: 'no-store' });
          liveHttpStatus = checkRes.status;
          liveVerifiedAt = new Date();
          await prisma.llmsTxtVersion.update({
            where: { id: version.id },
            data: { liveHttpStatus, liveVerifiedAt },
          });
        } catch {}
      }

      await createAuditLog({
        userId: user.id,
        userName: user.name,
        action: isPub ? 'PUBLISH_LLMS_TXT' : 'SAVE_LLMS_TXT_DRAFT',
        entityType: 'seo',
        entityId: version.id,
        details: { versionNumber: nextVer, sizeBytes: version.sizeBytes, mode: version.mode, liveHttpStatus },
      });

      return NextResponse.json({
        success: true,
        version: { ...version, liveHttpStatus, liveVerifiedAt },
        validation: val,
      });
    }

    if (action === 'restore' && versionId) {
      const target = await prisma.llmsTxtVersion.findUnique({ where: { id: versionId } });
      if (!target) return NextResponse.json({ error: 'Version not found' }, { status: 404 });

      const maxRow = await prisma.llmsTxtVersion.findFirst({ orderBy: { versionNumber: 'desc' } });
      const nextVer = (maxRow?.versionNumber || 0) + 1;

      await prisma.llmsTxtVersion.updateMany({ where: { status: 'published' }, data: { status: 'archived' } });

      const restored = await prisma.llmsTxtVersion.create({
        data: {
          versionNumber: nextVer,
          mode: target.mode,
          content: target.content,
          sizeBytes: target.sizeBytes,
          validationStatus: target.validationStatus,
          validationErrors: target.validationErrors,
          status: 'published',
          liveUrl: `${baseDomain}/llms.txt`,
          publishedAt: new Date(),
          createdByName: user.name,
        },
      });
      writePublicLlmsTxtFile(target.content);
      revalidateSite(['/llms.txt']);

      return NextResponse.json({ success: true, version: restored });
    }

    return NextResponse.json({ error: 'Unsupported action' }, { status: 400 });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
