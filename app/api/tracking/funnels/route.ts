import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { authenticateRequest } from '@/lib/auth';
import { createAuditLog } from '@/lib/audit';

export const dynamic = 'force-dynamic';

interface FunnelStepDef {
  label: string;
  eventName: string;
  pageUrlPattern?: string;
}

export async function GET(request: NextRequest) {
  const user = await authenticateRequest(request);
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const days = Math.max(1, parseInt(searchParams.get('days') || '30', 10));
    const device = searchParams.get('device');
    const source = searchParams.get('source');
    const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);

    const [funnels, presets] = await Promise.all([
      prisma.conversionFunnel.findMany({ orderBy: { updatedAt: 'desc' } }),
      prisma.analyticsFilterPreset.findMany({
        where: { module: 'analytics' },
        orderBy: { createdAt: 'desc' },
      }),
    ]);

    // Ensure baseline default funnel exists in query result only if DB has none yet (stored only when created)
    const evaluatedFunnels = await Promise.all(
      funnels.map(async (f) => {
        let steps: FunnelStepDef[] = [];
        try {
          steps = JSON.parse(f.stepsJson);
        } catch {}

        const results: {
          step: number;
          label: string;
          eventName: string;
          pageUrlPattern?: string;
          sessionsCount: number;
          stepConversionRate: number;
          dropOffCount: number;
          dropOffRate: number;
        }[] = [];

        let activeSessionIds: Set<string> | null = null;
        let firstCount = 0;

        for (let i = 0; i < steps.length; i++) {
          const st = steps[i];
          const whereClause: any = {
            timestamp: { gte: since },
            eventName: st.eventName,
          };
          if (st.pageUrlPattern && st.pageUrlPattern.trim()) {
            whereClause.pageUrl = { contains: st.pageUrlPattern.trim() };
          }
          if (device && device !== 'all') {
            whereClause.deviceType = device;
          }
          if (source && source !== 'all') {
            whereClause.session = { trafficSource: source };
          }

          const matches = await prisma.trackingEvent.findMany({
            where: whereClause,
            select: { sessionId: true },
            distinct: ['sessionId'],
          });

          const stepSet = new Set(matches.map((m) => m.sessionId));
          if (activeSessionIds === null) {
            activeSessionIds = stepSet;
            firstCount = stepSet.size;
          } else {
            // Sequential funnel progression within the same session
            const prevSet: Set<string> = activeSessionIds;
            activeSessionIds = new Set(Array.from(stepSet).filter((sid) => prevSet.has(sid)));
          }

          const count = activeSessionIds.size;
          const prevCount = i === 0 ? count : results[i - 1].sessionsCount;
          const dropOffCount = i === 0 ? 0 : Math.max(0, prevCount - count);

          results.push({
            step: i + 1,
            label: st.label,
            eventName: st.eventName,
            pageUrlPattern: st.pageUrlPattern,
            sessionsCount: count,
            stepConversionRate: prevCount > 0 ? Math.round((count / prevCount) * 100) : 0,
            dropOffCount,
            dropOffRate: prevCount > 0 ? Math.round((dropOffCount / prevCount) * 100) : 0,
          });
        }

        const lastCount = results.length > 0 ? results[results.length - 1].sessionsCount : 0;
        const overallRate = firstCount > 0 ? Number(((lastCount / firstCount) * 100).toFixed(1)) : 0;

        return {
          ...f,
          steps,
          evaluatedSteps: results,
          overallConversionRate: overallRate,
        };
      })
    );

    return NextResponse.json({ funnels: evaluatedFunnels, presets });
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

    // Presets sub-action
    if (body.mode === 'save_preset') {
      if (!body.name || !body.filters) {
        return NextResponse.json({ error: 'Preset name and filters required' }, { status: 400 });
      }
      const preset = await prisma.analyticsFilterPreset.create({
        data: {
          name: String(body.name).trim(),
          module: 'analytics',
          userId: user.id,
          filtersJson: JSON.stringify(body.filters),
        },
      });
      return NextResponse.json({ success: true, preset }, { status: 201 });
    }

    if (body.mode === 'duplicate' && body.id) {
      const src = await prisma.conversionFunnel.findUnique({ where: { id: body.id } });
      if (!src) return NextResponse.json({ error: 'Funnel not found' }, { status: 404 });
      const copy = await prisma.conversionFunnel.create({
        data: {
          name: `${src.name} (Copy)`,
          description: src.description,
          stepsJson: src.stepsJson,
          deviceFilter: src.deviceFilter,
          sourceFilter: src.sourceFilter,
          conversionWindow: src.conversionWindow,
        },
      });
      return NextResponse.json({ success: true, funnel: copy });
    }

    const { name, description, steps, deviceFilter, sourceFilter, conversionWindow = 30 } = body;
    if (!name || !Array.isArray(steps) || steps.length < 2) {
      return NextResponse.json(
        { error: 'Funnel name and at least 2 sequential event steps are required.' },
        { status: 400 }
      );
    }

    const funnel = await prisma.conversionFunnel.create({
      data: {
        name: String(name).trim(),
        description: description || null,
        stepsJson: JSON.stringify(steps),
        deviceFilter: deviceFilter || null,
        sourceFilter: sourceFilter || null,
        conversionWindow: Number(conversionWindow) || 30,
      },
    });

    await createAuditLog({
      userId: user.id,
      userName: user.name,
      action: 'CREATE_FUNNEL',
      entityType: 'tracking',
      entityId: funnel.id,
      details: { name: funnel.name, stepCount: steps.length },
    });

    return NextResponse.json({ success: true, funnel }, { status: 201 });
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
    const { id, name, description, steps, deviceFilter, sourceFilter, conversionWindow } = body;
    if (!id) return NextResponse.json({ error: 'Funnel ID required' }, { status: 400 });

    const existing = await prisma.conversionFunnel.findUnique({ where: { id } });
    if (!existing) return NextResponse.json({ error: 'Funnel not found' }, { status: 404 });

    const funnel = await prisma.conversionFunnel.update({
      where: { id },
      data: {
        name: name ?? existing.name,
        description: description !== undefined ? description : existing.description,
        stepsJson: Array.isArray(steps) ? JSON.stringify(steps) : existing.stepsJson,
        deviceFilter: deviceFilter !== undefined ? deviceFilter : existing.deviceFilter,
        sourceFilter: sourceFilter !== undefined ? sourceFilter : existing.sourceFilter,
        conversionWindow: conversionWindow !== undefined ? Number(conversionWindow) : existing.conversionWindow,
      },
    });

    return NextResponse.json({ success: true, funnel });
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
    const mode = searchParams.get('mode');
    if (!id) return NextResponse.json({ error: 'ID required' }, { status: 400 });

    if (mode === 'preset') {
      await prisma.analyticsFilterPreset.delete({ where: { id } });
      return NextResponse.json({ success: true });
    }

    await prisma.conversionFunnel.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
