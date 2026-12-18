import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { authenticateRequest } from '@/lib/auth';

const SENSITIVE_KEY_RE = /password|secret|private_key|refresh_token|access_token|otp|hash|credential/i;

function redactSecrets(val: any): any {
  if (Array.isArray(val)) return val.map(redactSecrets);
  if (val && typeof val === 'object') {
    const out: Record<string, any> = {};
    for (const [k, v] of Object.entries(val)) {
      if (SENSITIVE_KEY_RE.test(k)) {
        out[k] = '[REDACTED]';
      } else {
        out[k] = redactSecrets(v);
      }
    }
    return out;
  }
  return val;
}

export async function GET(request: NextRequest) {
  const user = await authenticateRequest(request);
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const limit = Math.min(200, Math.max(10, parseInt(searchParams.get('limit') || '80', 10)));
  const entityFilter = searchParams.get('entity') || '';
  const actionFilter = searchParams.get('action') || '';

  try {
    const where: any = {};
    if (entityFilter && entityFilter !== 'all') where.entity = entityFilter;
    if (actionFilter && actionFilter !== 'all') where.action = { contains: actionFilter };

    const logs = await prisma.auditLog.findMany({
      where,
      take: limit,
      orderBy: { createdAt: 'desc' },
      include: {
        user: { select: { id: true, name: true, email: true } },
      },
    });

    const parsed = logs.map((l) => {
      let detailsObj: any = null;
      if (l.detailsJson) {
        try {
          detailsObj = redactSecrets(JSON.parse(l.detailsJson));
        } catch {
          detailsObj = null;
        }
      }
      return {
        ...l,
        details: detailsObj ? JSON.stringify(detailsObj) : null,
      };
    });

    return NextResponse.json({ logs: parsed });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
