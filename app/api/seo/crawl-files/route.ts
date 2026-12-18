import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { authenticateRequest } from '@/lib/auth';
import { createAuditLog } from '@/lib/audit';
import { revalidateSite } from '@/lib/revalidateSite';
import { getCrawlFilesState } from '@/lib/seo/crawlFiles';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const user = await authenticateRequest(request);
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const origin = new URL(request.url).origin;
    const state = await getCrawlFilesState(origin);
    return NextResponse.json(state);
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

async function handleSaveOrUpload(request: NextRequest) {
  const user = await authenticateRequest(request);
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const contentType = request.headers.get('content-type') || '';
    let target: 'robots' | 'sitemap' | '' = '';
    let action: 'save_custom' | 'reset_auto' | 'upload' = 'save_custom';
    let content = '';
    let uploadedFilename = '';

    if (contentType.includes('multipart/form-data')) {
      const formData = await request.formData();
      target = String(formData.get('target') || '').trim() as any;
      action = 'upload';
      const file = formData.get('file');
      if (!(file instanceof File)) {
        return NextResponse.json({ error: 'Please select a valid file to upload.' }, { status: 400 });
      }
      if (file.size > 2 * 1024 * 1024) {
        return NextResponse.json({ error: 'Uploaded file exceeds 2 MB size limit.' }, { status: 400 });
      }
      uploadedFilename = file.name;
      content = await file.text();
    } else {
      const body = await request.json();
      target = String(body?.target || '').trim() as any;
      action = String(body?.action || 'save_custom').trim() as any;
      content = typeof body?.content === 'string' ? body.content : '';
    }

    if (target !== 'robots' && target !== 'sitemap') {
      return NextResponse.json(
        { error: 'Target must be "robots" or "sitemap".' },
        { status: 400 }
      );
    }

    const modeKey = target === 'robots' ? 'seo_robots_txt_mode' : 'seo_sitemap_xml_mode';
    const contentKey = target === 'robots' ? 'seo_robots_txt_content' : 'seo_sitemap_xml_content';

    if (action === 'reset_auto') {
      await prisma.websiteSetting.upsert({
        where: { key: modeKey },
        update: { value: 'auto', group: 'seo', isPublic: false },
        create: { key: modeKey, value: 'auto', group: 'seo', isPublic: false },
      });

      await createAuditLog({
        userId: user.id,
        userName: user.name,
        action: `RESET_${target.toUpperCase()}_AUTO`,
        entityType: 'seo',
        details: { target, mode: 'auto' },
      });

      revalidateSite();
      const state = await getCrawlFilesState(new URL(request.url).origin);
      return NextResponse.json({
        success: true,
        message: `${target === 'robots' ? 'robots.txt' : 'sitemap.xml'} reset to automatic dynamic generation.`,
        ...state,
      });
    }

    const trimmed = content.trim();
    if (!trimmed) {
      return NextResponse.json(
        { error: `Content for ${target === 'robots' ? 'robots.txt' : 'sitemap.xml'} cannot be empty.` },
        { status: 400 }
      );
    }

    if (target === 'sitemap') {
      const hasValidRoot = /<(urlset|sitemapindex)\b/i.test(trimmed);
      if (!hasValidRoot) {
        return NextResponse.json(
          { error: 'Invalid sitemap.xml: XML must contain a <urlset> or <sitemapindex> root element.' },
          { status: 400 }
        );
      }
    } else if (target === 'robots') {
      const hasDirective = /(user-agent|sitemap|disallow|allow)\s*:/i.test(trimmed);
      if (!hasDirective) {
        return NextResponse.json(
          { error: 'Invalid robots.txt: must contain valid directives such as User-agent:, Disallow:, Allow:, or Sitemap:.' },
          { status: 400 }
        );
      }
    }

    await Promise.all([
      prisma.websiteSetting.upsert({
        where: { key: modeKey },
        update: { value: 'custom', group: 'seo', isPublic: false },
        create: { key: modeKey, value: 'custom', group: 'seo', isPublic: false },
      }),
      prisma.websiteSetting.upsert({
        where: { key: contentKey },
        update: { value: trimmed, group: 'seo', isPublic: false },
        create: { key: contentKey, value: trimmed, group: 'seo', isPublic: false },
      }),
    ]);

    await createAuditLog({
      userId: user.id,
      userName: user.name,
      action: action === 'upload' ? `UPLOAD_${target.toUpperCase()}` : `UPDATE_${target.toUpperCase()}`,
      entityType: 'seo',
      details: {
        target,
        mode: 'custom',
        bytes: Buffer.byteLength(trimmed, 'utf8'),
        filename: uploadedFilename || undefined,
      },
    });

    revalidateSite();
    const state = await getCrawlFilesState(new URL(request.url).origin);

    return NextResponse.json({
      success: true,
      message: `${target === 'robots' ? 'robots.txt' : 'sitemap.xml'} ${action === 'upload' ? 'uploaded' : 'saved'} and published live.`,
      ...state,
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  return handleSaveOrUpload(request);
}

export async function POST(request: NextRequest) {
  return handleSaveOrUpload(request);
}
