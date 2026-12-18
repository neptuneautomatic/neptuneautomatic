import { NextRequest, NextResponse } from 'next/server';
import bcrypt from 'bcryptjs';
import { prisma } from '@/lib/prisma';
import { authenticateRequest } from '@/lib/auth';
import { createAuditLog } from '@/lib/audit';
import { recordLoginSecurityEvent } from '@/lib/security/loginSecurity';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const user = await authenticateRequest(request);
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const [accessRequests, securityLogs, loginSessions] = await Promise.all([
      prisma.loginAccessRequest.findMany({
        orderBy: { lastAttemptAt: 'desc' },
        take: 100,
      }),
      prisma.loginSecurityLog.findMany({
        orderBy: { createdAt: 'desc' },
        take: 150,
      }),
      prisma.loginSession.findMany({
        orderBy: { createdAt: 'desc' },
        take: 50,
        include: {
          user: {
            select: { name: true, email: true },
          },
        },
      }),
    ]);

    return NextResponse.json({
      accessRequests,
      securityLogs,
      loginSessions,
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const adminUser = await authenticateRequest(request);
  if (!adminUser) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await request.json();
    const { requestId, action, name, password, roleId, notes } = body;

    if (!requestId || !['approve', 'reject'].includes(action)) {
      return NextResponse.json(
        { error: 'requestId and valid action (approve/reject) are required' },
        { status: 400 }
      );
    }

    const accessReq = await prisma.loginAccessRequest.findUnique({
      where: { id: requestId },
    });

    if (!accessReq) {
      return NextResponse.json({ error: 'Access request not found' }, { status: 404 });
    }

    if (action === 'reject') {
      const updated = await prisma.loginAccessRequest.update({
        where: { id: requestId },
        data: {
          status: 'rejected',
          reviewedByUserId: adminUser.id,
          reviewedByName: adminUser.name,
          reviewedAt: new Date(),
          notes: notes || 'Rejected by administrator',
        },
      });

      await recordLoginSecurityEvent({
        email: accessReq.email,
        status: 'admin_rejected',
        ipAddress: accessReq.lastIpAddress,
        location: accessReq.lastLocation,
        details: `Rejected by ${adminUser.name}`,
      });

      await createAuditLog({
        userId: adminUser.id,
        userName: adminUser.name,
        action: 'REJECT_LOGIN_REQUEST',
        entityType: 'user',
        entityId: requestId,
        details: { email: accessReq.email, ipAddress: accessReq.lastIpAddress },
      });

      return NextResponse.json({ success: true, request: updated });
    }

    // Approve & register user account
    const existingUser = await prisma.user.findUnique({
      where: { email: accessReq.email.toLowerCase().trim() },
    });

    if (existingUser) {
      await prisma.user.update({
        where: { id: existingUser.id },
        data: { status: 'active' },
      });
    } else {
      if (!password || String(password).length < 6) {
        return NextResponse.json(
          { error: 'Please set an initial password of at least 6 characters to approve and create the user account.' },
          { status: 400 }
        );
      }

      let role = roleId
        ? await prisma.role.findUnique({ where: { id: roleId } })
        : null;
      if (!role) {
        role =
          (await prisma.role.findUnique({ where: { slug: 'editor' } })) ||
          (await prisma.role.findFirst());
      }
      if (!role) {
        return NextResponse.json({ error: 'No valid role found' }, { status: 400 });
      }

      const passwordHash = bcrypt.hashSync(String(password), bcrypt.genSaltSync(10));
      await prisma.user.create({
        data: {
          name: String(name || accessReq.email.split('@')[0]).trim(),
          email: accessReq.email.toLowerCase().trim(),
          passwordHash,
          roleId: role.id,
          status: 'active',
          avatar: '/assets/images/logo.png',
        },
      });
    }

    const updatedReq = await prisma.loginAccessRequest.update({
      where: { id: requestId },
      data: {
        status: 'approved',
        reviewedByUserId: adminUser.id,
        reviewedByName: adminUser.name,
        reviewedAt: new Date(),
        notes: notes || 'Approved & registered by administrator',
      },
    });

    await recordLoginSecurityEvent({
      email: accessReq.email,
      status: 'admin_approved',
      ipAddress: accessReq.lastIpAddress,
      location: accessReq.lastLocation,
      details: `Approved by ${adminUser.name}`,
    });

    await createAuditLog({
      userId: adminUser.id,
      userName: adminUser.name,
      action: 'APPROVE_LOGIN_REQUEST',
      entityType: 'user',
      entityId: requestId,
      details: { email: accessReq.email },
    });

    return NextResponse.json({ success: true, request: updatedReq });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
