/**
 * AuditService — append-only audit log writer.
 *
 * Designed for fire-and-forget logging — never block a controller's
 * response on an audit insert. Errors here are swallowed + logged
 * (audit failures must NOT fail user requests, but they MUST be loud).
 */

import { Injectable, Logger } from '@nestjs/common';
import { prisma } from '@logicalis/db';

export interface AuditEvent {
  tenantId: string;
  actorUserId?: string;
  action: string; // e.g. 'opportunity.update'
  resourceType: string;
  resourceId: string;
  before?: unknown;
  after?: unknown;
  ip?: string;
  userAgent?: string;
  requestId?: string;
}

@Injectable()
export class AuditService {
  private readonly logger = new Logger(AuditService.name);

  async record(event: AuditEvent): Promise<void> {
    try {
      await prisma.$transaction(async (tx) => {
        // The audit log table is itself tenant-scoped; RLS will block
        // inserts outside the current tenant context. We rely on the
        // caller to have already wrapped this in runWithTenant().
        await tx.auditLog.create({
          data: {
            tenantId: event.tenantId,
            actorUserId: event.actorUserId,
            action: event.action as never,
            resourceType: event.resourceType,
            resourceId: event.resourceId,
            before: event.before as object,
            after: event.after as object,
            ip: event.ip,
            userAgent: event.userAgent,
          } as never,
        });
      });
    } catch (err) {
      this.logger.error(
        `Audit log failed for ${event.action} on ${event.resourceType}:${event.resourceId}`,
        err instanceof Error ? err.stack : String(err),
      );
    }
  }
}
