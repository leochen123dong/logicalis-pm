/**
 * Helper service: resolve a Clerk user id to internal role bindings.
 *
 * Pure DAL helper — kept out of RbacGuard itself for testability.
 */

import { Injectable } from '@nestjs/common';
import { prisma } from '@logicalis/db';
import type { RoleBinding } from '@logicalis/rbac';

@Injectable()
export class RbacUserService {
  /**
   * Resolve all role bindings for a Clerk user within a tenant.
   *
   * Runs OUTSIDE of `runWithTenant` so the query can do a
   * cross-tenant lookup (we filter by `tenantId` explicitly). This is
   * the only place in the API that does this — everywhere else goes
   * through the ALS-bound `prisma`.
   */
  async resolveRoles(tenantId: string, clerkUserId: string): Promise<RoleBinding[]> {
    const user = await prisma.user.findFirst({
      where: { tenantId, clerkUserId },
      include: {
        userRoles: {
          include: { role: { select: { code: true } } },
        },
      },
    });
    if (!user) return [];

    return user.userRoles.map((ur) => ({
      role: ur.role.code as RoleBinding['role'],
      projectId: ur.projectId ?? null,
    }));
  }
}