import { Request } from 'express';
import { prisma } from '../lib/prisma';
import { AuditAction } from '@prisma/client';

interface AuditLogParams {
  userId?: string;
  action: AuditAction;
  entity: string;
  entityId?: string;
  description: string;
  req?: Request;
  metadata?: Record<string, unknown>;
}

export async function auditLog(params: AuditLogParams): Promise<void> {
  try {
    await prisma.auditLog.create({
      data: {
        userId: params.userId,
        action: params.action,
        entity: params.entity,
        entityId: params.entityId,
        description: params.description,
        ipAddress: params.req?.ip,
        userAgent: params.req?.headers['user-agent'],
        metadata: params.metadata as any,
      },
    });
  } catch {
    // Audit logging should never crash the application
  }
}
