import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { authenticateRequest } from '@/lib/auth';
import { createAuditLog } from '@/lib/audit';
import { revalidateSite } from '@/lib/revalidateSite';
import { DEFAULT_GLOBAL_DESIGN_TOKENS } from '@/components/admin/visual-builder/builderTypes';

export async function GET(request: NextRequest) {
  const user = await authenticateRequest(request);
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    const templateType = searchParams.get('type');
    const includeDesignTokens = searchParams.get('designTokens') === '1';

    if (id) {
      const tpl = await prisma.builderTemplate.findUnique({
        where: { id },
        include: { revisions: { orderBy: { revisionNumber: 'desc' }, take: 20 } },
      });
      if (!tpl) return NextResponse.json({ error: 'Template not found' }, { status: 404 });
      return NextResponse.json({ template: tpl });
    }

    const where: any = {};
    if (templateType && templateType !== 'all') where.templateType = templateType;

    const [templates, designRow] = await Promise.all([
      prisma.builderTemplate.findMany({
        where,
        orderBy: [{ isDefault: 'desc' }, { updatedAt: 'desc' }],
        include: { _count: { select: { revisions: true } } },
      }),
      includeDesignTokens
        ? prisma.websiteSetting.findUnique({ where: { key: 'global_design_tokens' } })
        : Promise.resolve(null),
    ]);

    let designTokens = DEFAULT_GLOBAL_DESIGN_TOKENS;
    if (designRow?.value) {
      try {
        designTokens = { ...DEFAULT_GLOBAL_DESIGN_TOKENS, ...JSON.parse(designRow.value) };
      } catch {}
    }

    return NextResponse.json({ templates, designTokens });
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

    // Save Global Design System Tokens (Module 2.7)
    if (body.action === 'save_design_tokens' && body.designTokens) {
      const merged = { ...DEFAULT_GLOBAL_DESIGN_TOKENS, ...body.designTokens };
      const serialized = JSON.stringify(merged);

      await prisma.websiteSetting.upsert({
        where: { key: 'global_design_tokens' },
        update: { value: serialized, group: 'branding', isPublic: true },
        create: { key: 'global_design_tokens', value: serialized, group: 'branding', isPublic: true },
      });

      // Also sync core brand CSS vars so existing layout theme updates automatically
      const syncPairs: [string, string][] = [
        ['brand_color_primary', merged.primaryColor],
        ['brand_color_accent', merged.accentColor],
        ['brand_color_cyan', merged.secondaryColor],
      ];
      for (const [key, value] of syncPairs) {
        await prisma.websiteSetting.upsert({
          where: { key },
          update: { value, group: 'branding', isPublic: true },
          create: { key, value, group: 'branding', isPublic: true },
        });
      }

      await prisma.systemRevision.create({
        data: {
          entityType: 'global_design',
          entityId: 'global_design_tokens',
          title: 'Global Design System Update',
          changeSummary: 'Updated global colors, typography, radius, and container widths',
          newJson: serialized,
          authorId: user.id,
          authorName: user.name,
        },
      });

      revalidateSite();
      return NextResponse.json({ success: true, designTokens: merged });
    }

    // Duplicate existing template
    if (body.action === 'duplicate' && body.id) {
      const src = await prisma.builderTemplate.findUnique({ where: { id: body.id } });
      if (!src) return NextResponse.json({ error: 'Template not found' }, { status: 404 });
      const copy = await prisma.builderTemplate.create({
        data: {
          name: `${src.name} (Copy)`,
          slug: `${src.slug}-copy-${Date.now().toString(36).slice(-4)}`,
          templateType: src.templateType,
          category: src.category,
          contentJson: src.contentJson,
          cssContent: src.cssContent,
          displayConditionsJson: src.displayConditionsJson,
          isGlobal: src.isGlobal,
          isDefault: false,
          status: 'draft',
          createdByName: user.name,
        },
      });
      return NextResponse.json({ success: true, template: copy });
    }

    // Import Template JSON (Module 2.8)
    const {
      name,
      slug,
      templateType = 'section',
      category = 'general',
      contentJson,
      cssContent = '',
      displayConditions,
      isGlobal = false,
      isDefault = false,
      status = 'published',
    } = body;

    if (!name || !contentJson) {
      return NextResponse.json({ error: 'Template name and contentJson required.' }, { status: 400 });
    }

    const cleanSlug = (slug || `${templateType}-${name}`)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');
    const uniqueSlug = (await prisma.builderTemplate.findUnique({ where: { slug: cleanSlug } }))
      ? `${cleanSlug}-${Date.now().toString(36).slice(-4)}`
      : cleanSlug;

    const serialized = typeof contentJson === 'string' ? contentJson : JSON.stringify(contentJson);

    const template = await prisma.builderTemplate.create({
      data: {
        name,
        slug: uniqueSlug,
        templateType,
        category,
        contentJson: serialized,
        cssContent: cssContent || null,
        displayConditionsJson: displayConditions ? JSON.stringify(displayConditions) : null,
        isGlobal: Boolean(isGlobal),
        isDefault: Boolean(isDefault),
        status,
        createdByName: user.name,
      },
    });

    await prisma.builderTemplateRevision.create({
      data: {
        templateId: template.id,
        contentJson: template.contentJson,
        cssContent: template.cssContent,
        authorName: user.name,
        revisionNumber: 1,
      },
    });

    await createAuditLog({
      userId: user.id,
      userName: user.name,
      action: 'CREATE_TEMPLATE',
      entityType: 'template',
      entityId: template.id,
      details: { name: template.name, templateType: template.templateType },
    });

    revalidateSite();
    return NextResponse.json({ success: true, template }, { status: 201 });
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
    const { id, action, revisionId, name, category, templateType, contentJson, cssContent, displayConditions, isGlobal, isDefault, status } = body;
    if (!id) return NextResponse.json({ error: 'Template ID required' }, { status: 400 });

    const existing = await prisma.builderTemplate.findUnique({
      where: { id },
      include: { _count: { select: { revisions: true } } },
    });
    if (!existing) return NextResponse.json({ error: 'Template not found' }, { status: 404 });

    if (action === 'restore_revision' && revisionId) {
      const rev = await prisma.builderTemplateRevision.findUnique({ where: { id: revisionId } });
      if (!rev || rev.templateId !== id) {
        return NextResponse.json({ error: 'Revision not found' }, { status: 404 });
      }
      await prisma.builderTemplateRevision.create({
        data: {
          templateId: id,
          contentJson: existing.contentJson,
          cssContent: existing.cssContent,
          authorName: user.name,
          revisionNumber: existing._count.revisions + 1,
        },
      });
      const restored = await prisma.builderTemplate.update({
        where: { id },
        data: { contentJson: rev.contentJson, cssContent: rev.cssContent },
      });
      revalidateSite();
      return NextResponse.json({ success: true, template: restored });
    }

    await prisma.builderTemplateRevision.create({
      data: {
        templateId: existing.id,
        contentJson: existing.contentJson,
        cssContent: existing.cssContent,
        authorName: user.name,
        revisionNumber: existing._count.revisions + 1,
      },
    });

    // If marking as default for a templateType (e.g. header/footer/single_product), clear other defaults of that type
    if (isDefault === true) {
      await prisma.builderTemplate.updateMany({
        where: { templateType: templateType || existing.templateType, id: { not: id } },
        data: { isDefault: false },
      });
    }

    const updated = await prisma.builderTemplate.update({
      where: { id },
      data: {
        name: name ?? existing.name,
        category: category ?? existing.category,
        templateType: templateType ?? existing.templateType,
        contentJson:
          contentJson !== undefined
            ? typeof contentJson === 'string'
              ? contentJson
              : JSON.stringify(contentJson)
            : existing.contentJson,
        cssContent: cssContent !== undefined ? cssContent : existing.cssContent,
        displayConditionsJson:
          displayConditions !== undefined ? JSON.stringify(displayConditions) : existing.displayConditionsJson,
        isGlobal: isGlobal !== undefined ? Boolean(isGlobal) : existing.isGlobal,
        isDefault: isDefault !== undefined ? Boolean(isDefault) : existing.isDefault,
        status: status ?? existing.status,
      },
    });

    await createAuditLog({
      userId: user.id,
      userName: user.name,
      action: 'UPDATE_TEMPLATE',
      entityType: 'template',
      entityId: updated.id,
      details: { name: updated.name, status: updated.status },
    });

    revalidateSite();
    return NextResponse.json({ success: true, template: updated });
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
    if (!id) return NextResponse.json({ error: 'Template ID required' }, { status: 400 });

    await prisma.builderTemplate.delete({ where: { id } });
    revalidateSite();
    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
