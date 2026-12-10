import type { Prisma } from '@prisma/client';
import { prisma } from './prisma';
import { logger } from './logger';

export interface AuditEntry {
  actorId?: string | null;
  actorRole?: string | null;
  action: string;
  targetType?: string;
  targetId?: string;
  reason?: string;
  details?: Prisma.InputJsonValue;
  ip?: string;
}

/**
 * AuditLog (PRO-03, SEC-20): admin actions, verification decisions, account actions, configuration
 * changes. Append-only – the database refuses UPDATE and DELETE on audit_logs (migration trigger).
 * Details must contain identifiers only, never document content or full ID numbers (SEC-64).
 */
export async function audit(entry: AuditEntry, tx: Prisma.TransactionClient = prisma): Promise<void> {
  await tx.auditLog.create({ data: { ...entry, actorId: entry.actorId ?? null, actorRole: entry.actorRole ?? null } });
  logger.info({ audit: true, action: entry.action, targetType: entry.targetType, targetId: entry.targetId }, 'audit');
}
