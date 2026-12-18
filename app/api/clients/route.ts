import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { authenticateRequest } from '@/lib/auth';
import { createAuditLog } from '@/lib/audit';
import { revalidateSite } from '@/lib/revalidateSite';

export async function GET(request: NextRequest) {
  const user = await authenticateRequest(request);
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const category = searchParams.get('category') || '';
  const search = searchParams.get('search') || '';

  const where: any = {};
  if (category && category !== 'all') where.category = category;
  if (search) {
    where.OR = [
      { name: { contains: search } },
      { sectorLabel: { contains: search } },
      { highlight: { contains: search } },
    ];
  }

  try {
    const clients = await prisma.client.findMany({
      where,
      orderBy: { orderIndex: 'asc' },
    });

    return NextResponse.json({ clients });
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
    const { name, logoSrc, category, sectorLabel, featured = false, highlight, orderIndex } = body;

    if (!name || !logoSrc || !category) {
      return NextResponse.json({ error: 'Name, logoSrc, and category required' }, { status: 400 });
    }

    const baseId = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');
    const existingSlug = await prisma.client.findUnique({ where: { clientId: baseId } });
    const clientId = existingSlug ? `${baseId}-${Date.now().toString(36)}` : baseId;

    const maxOrder = await prisma.client.aggregate({ _max: { orderIndex: true } });
    const nextOrder = typeof orderIndex === 'number' ? orderIndex : (maxOrder._max.orderIndex ?? 0) + 1;

    const client = await prisma.client.create({
      data: {
        clientId,
        name,
        logoSrc,
        category,
        sectorLabel: sectorLabel || 'Commercial / Enterprise',
        featured: Boolean(featured),
        highlight: highlight || null,
        orderIndex: nextOrder,
      },
    });

    await createAuditLog({
      userId: user.id,
      userName: user.name,
      action: 'CREATE_CLIENT',
      entityType: 'client',
      entityId: client.id,
      details: { name: client.name },
    });

    revalidateSite(['/', '/clientele']);

    return NextResponse.json({ success: true, client });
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
    const { id, name, logoSrc, category, sectorLabel, featured, highlight, orderIndex } = body;

    if (!id) {
      return NextResponse.json({ error: 'Client ID required' }, { status: 400 });
    }

    const existing = await prisma.client.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: 'Client not found' }, { status: 404 });
    }

    const client = await prisma.client.update({
      where: { id },
      data: {
        name: name !== undefined ? name : existing.name,
        logoSrc: logoSrc !== undefined ? logoSrc : existing.logoSrc,
        category: category !== undefined ? category : existing.category,
        sectorLabel: sectorLabel !== undefined ? sectorLabel : existing.sectorLabel,
        featured: featured !== undefined ? Boolean(featured) : existing.featured,
        highlight: highlight !== undefined ? (highlight || null) : existing.highlight,
        orderIndex: typeof orderIndex === 'number' ? orderIndex : existing.orderIndex,
      },
    });

    await createAuditLog({
      userId: user.id,
      userName: user.name,
      action: 'UPDATE_CLIENT',
      entityType: 'client',
      entityId: client.id,
      details: { name: client.name },
    });

    revalidateSite(['/', '/clientele']);

    return NextResponse.json({ success: true, client });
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
    if (!id) return NextResponse.json({ error: 'Client ID required' }, { status: 400 });

    const existing = await prisma.client.findUnique({ where: { id } });
    await prisma.client.delete({ where: { id } });

    await createAuditLog({
      userId: user.id,
      userName: user.name,
      action: 'DELETE_CLIENT',
      entityType: 'client',
      entityId: id,
      details: { name: existing?.name || id },
    });

    revalidateSite(['/', '/clientele']);

    return NextResponse.json({ success: true, message: 'Client deleted' });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
