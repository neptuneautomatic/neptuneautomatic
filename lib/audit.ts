import { NextRequest } from 'next/server';
import { prisma } from './prisma';
import { authenticateRequest } from './auth';

export interface LogOptions {
  req?: NextRequest;
  userId?: string | null;
  userName?: string | null;
  action: string;
  entityType: string;
  entityId?: string | null;
  details?: any;
  ipAddress?: string | null;
  userAgent?: string | null;
}

export async function createAuditLog(options: LogOptions) {
  try {
    let resolvedUserId = options.userId;
    let resolvedUserName = options.userName;
    let ipAddress = options.ipAddress;
    let userAgent = options.userAgent;

    if (options.req) {
      userAgent = options.req.headers.get('user-agent') || userAgent;
      const forwarded = options.req.headers.get('x-forwarded-for');
      ipAddress = forwarded ? forwarded.split(',')[0].trim() : options.req.headers.get('x-real-ip') || ipAddress || '127.0.0.1';

      if (!resolvedUserId) {
        const authUser = await authenticateRequest(options.req);
        if (authUser) {
          resolvedUserId = authUser.id;
          resolvedUserName = authUser.name;
        }
      }
    }

    const detailsStr = options.details
      ? typeof options.details === 'object'
        ? JSON.stringify({
            ...options.details,
            timestamp: new Date().toISOString(),
            correlationId: `audit_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
          })
        : String(options.details)
      : null;

    return await prisma.auditLog.create({
      data: {
        userId: resolvedUserId || null,
        userName: resolvedUserName || 'Administrator',
        action: options.action,
        entityType: options.entityType,
        entityId: options.entityId ? String(options.entityId) : null,
        detailsJson: detailsStr,
        ipAddress: ipAddress || '127.0.0.1',
        userAgent: userAgent ? userAgent.substring(0, 255) : null,
      },
    });
  } catch (err) {
    console.error('Failed to create audit log:', err);
    return null;
  }
}

export const logAdminAudit = createAuditLog;
