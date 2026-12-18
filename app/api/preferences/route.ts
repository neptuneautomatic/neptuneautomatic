import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { authenticateRequest } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const user = await authenticateRequest(request);
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const scope = new URL(request.url).searchParams.get('scope') || 'dashboard_widgets';
    const pref = await prisma.dashboardPreference.findFirst({
      where: { userId: user.id, scope },
    });

    let config: any = null;
    if (pref?.prefsJson) {
      try {
        config = JSON.parse(pref.prefsJson);
      } catch {}
    }

    return NextResponse.json({ scope, config });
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
    const scope = String(body?.scope || 'dashboard_widgets');
    const prefsJson = JSON.stringify(body?.config || {});

    const existing = await prisma.dashboardPreference.findFirst({
      where: { userId: user.id, scope },
    });

    if (existing) {
      await prisma.dashboardPreference.update({
        where: { id: existing.id },
        data: { prefsJson },
      });
    } else {
      await prisma.dashboardPreference.create({
        data: { userId: user.id, scope, prefsJson },
      });
    }

    return NextResponse.json({ success: true, scope });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
