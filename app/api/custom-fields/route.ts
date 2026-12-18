import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { authenticateRequest } from '@/lib/auth';
import { createAuditLog } from '@/lib/audit';

export async function GET(request: NextRequest) {
  const user = await authenticateRequest(request);
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const entityType = searchParams.get('entityType') || '';
    const entityId = searchParams.get('entityId') || '';

    const where: any = {};
    if (entityType && entityType !== 'all') where.entityType = entityType;

    const groups = await prisma.customFieldGroup.findMany({
      where,
      orderBy: [{ orderIndex: 'asc' }, { createdAt: 'asc' }],
      include: {
        fields: {
          orderBy: [{ orderIndex: 'asc' }, { createdAt: 'asc' }],
        },
      },
    });

    let valuesMap: Record<string, any> = {};
    if (entityId) {
      const vals = await prisma.customFieldValue.findMany({
        where: { entityId, ...(entityType ? { entityType } : {}) },
      });
      for (const v of vals) {
        try {
          valuesMap[v.definitionId] = JSON.parse(v.valueJson);
        } catch {
          valuesMap[v.definitionId] = v.valueJson;
        }
      }
    }

    const parsed = groups.map((g) => ({
      ...g,
      fields: g.fields.map((f) => ({
        ...f,
        options: f.optionsJson ? JSON.parse(f.optionsJson) : [],
        conditional: f.conditionalJson ? JSON.parse(f.conditionalJson) : null,
      })),
    }));

    return NextResponse.json({ groups: parsed, valuesMap });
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
    const { action } = body;

    if (action === 'create_group') {
      const { name, entityType, conditionField, conditionOperator, conditionValue } = body;
      if (!name || !entityType) {
        return NextResponse.json({ error: 'Group name and entityType required' }, { status: 400 });
      }
      const baseSlug = name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '');
      const slug = `${entityType}-${baseSlug}-${Date.now().toString(36).slice(-4)}`;

      const group = await prisma.customFieldGroup.create({
        data: {
          name,
          slug,
          entityType,
          conditionField: conditionField || null,
          conditionOperator: conditionOperator || null,
          conditionValue: conditionValue || null,
        },
      });

      await createAuditLog({
        userId: user.id,
        userName: user.name,
        action: 'CREATE_CUSTOM_FIELD_GROUP',
        entityType: 'custom_field',
        entityId: group.id,
        details: { name, entityType },
      });

      return NextResponse.json({ success: true, group }, { status: 201 });
    }

    if (action === 'create_field') {
      const {
        groupId,
        label,
        key,
        fieldType = 'text',
        placeholder,
        defaultValue,
        isRequired = false,
        options = [],
        conditional = null,
      } = body;

      if (!groupId || !label) {
        return NextResponse.json({ error: 'groupId and field label required' }, { status: 400 });
      }

      const finalKey = (key || label)
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '_')
        .replace(/(^_|_$)/g, '');

      const existingCount = await prisma.customFieldDefinition.count({ where: { groupId } });

      const field = await prisma.customFieldDefinition.create({
        data: {
          groupId,
          label,
          key: finalKey,
          fieldType,
          placeholder: placeholder || null,
          defaultValue: defaultValue || null,
          isRequired: Boolean(isRequired),
          optionsJson: JSON.stringify(Array.isArray(options) ? options : []),
          conditionalJson: conditional ? JSON.stringify(conditional) : null,
          orderIndex: existingCount,
        },
      });

      return NextResponse.json({ success: true, field }, { status: 201 });
    }

    if (action === 'save_values') {
      const { entityType, entityId, values } = body;
      if (!entityType || !entityId || !values || typeof values !== 'object') {
        return NextResponse.json({ error: 'entityType, entityId and values required' }, { status: 400 });
      }

      for (const [definitionId, val] of Object.entries(values)) {
        await prisma.customFieldValue.upsert({
          where: { definitionId_entityId: { definitionId, entityId } },
          update: { entityType, valueJson: JSON.stringify(val ?? '') },
          create: { definitionId, entityType, entityId, valueJson: JSON.stringify(val ?? '') },
        });
      }

      return NextResponse.json({ success: true });
    }

    return NextResponse.json({ error: 'Unsupported custom-fields action' }, { status: 400 });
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
    const { action, id } = body;

    if (action === 'reorder_fields' && Array.isArray(body.orderIds)) {
      for (let i = 0; i < body.orderIds.length; i++) {
        await prisma.customFieldDefinition.update({
          where: { id: body.orderIds[i] },
          data: { orderIndex: i },
        });
      }
      return NextResponse.json({ success: true });
    }

    if (action === 'update_field' && id) {
      const updated = await prisma.customFieldDefinition.update({
        where: { id },
        data: {
          label: body.label,
          fieldType: body.fieldType,
          placeholder: body.placeholder,
          defaultValue: body.defaultValue,
          isRequired: body.isRequired !== undefined ? Boolean(body.isRequired) : undefined,
          optionsJson: body.options ? JSON.stringify(body.options) : undefined,
          conditionalJson: body.conditional !== undefined ? (body.conditional ? JSON.stringify(body.conditional) : null) : undefined,
        },
      });
      return NextResponse.json({ success: true, field: updated });
    }

    if (action === 'update_group' && id) {
      const updated = await prisma.customFieldGroup.update({
        where: { id },
        data: {
          name: body.name,
          isActive: body.isActive !== undefined ? Boolean(body.isActive) : undefined,
          conditionField: body.conditionField !== undefined ? body.conditionField : undefined,
          conditionOperator: body.conditionOperator !== undefined ? body.conditionOperator : undefined,
          conditionValue: body.conditionValue !== undefined ? body.conditionValue : undefined,
        },
      });
      return NextResponse.json({ success: true, group: updated });
    }

    return NextResponse.json({ error: 'Invalid PUT request' }, { status: 400 });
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
    const groupId = searchParams.get('groupId');
    const fieldId = searchParams.get('fieldId');

    if (fieldId) {
      await prisma.customFieldDefinition.delete({ where: { id: fieldId } });
      return NextResponse.json({ success: true });
    }
    if (groupId) {
      await prisma.customFieldGroup.delete({ where: { id: groupId } });
      return NextResponse.json({ success: true });
    }

    return NextResponse.json({ error: 'groupId or fieldId required' }, { status: 400 });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
