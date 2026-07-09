/**
 * Auth strategy — verifies a Clerk JWT from the `Authorization: Bearer
 * <token>` header and resolves the corresponding internal user.
 *
 * The verified payload is attached to `req.auth` for downstream guards:
 *   - tenantId
 *   - userId (Clerk user id; the DB user.id is looked up on demand)
 *
 * The DB lookup of internal user + role bindings is intentionally
 * DEFERRED to the RBAC guard so that public endpoints (health,
 * webhooks) skip the DB call entirely.
 */

import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { verifyToken, type ClerkClient } from '@clerk/backend';

export interface ClerkVerifiedAuth {
  clerkUserId: string;
  /** The Clerk org id (`org_…`) — Logicalis treats this as tenant id. */
  tenantId: string;
  /** The Clerk session id, for audit logs. */
  sessionId?: string;
}

@Injectable()
export class AuthStrategy {
  constructor(private readonly config: ConfigService) {}

  /**
   * Verify a Clerk session JWT.
   *
   * Returns `null` if the header is missing / malformed / expired —
   * the calling guard then decides whether to reject the request.
   */
  async verify(authorizationHeader: string | undefined): Promise<ClerkVerifiedAuth | null> {
    if (!authorizationHeader) return null;
    const match = /^Bearer\s+(.+)$/i.exec(authorizationHeader.trim());
    if (!match) return null;
    const token = match[1];

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const secretKey = this.config.get('app.clerk.secretKey' as any) as string;
    if (!secretKey) {
      throw new Error('CLERK_SECRET_KEY is not configured');
    }

    try {
      const payload = await verifyToken(token, {
        secretKey,
        // jwtKey comes from Clerk's frontend API key in production;
        // for dev we accept the symmetric secret.
      });

      const clerkUserId = (payload as { sub?: string }).sub;
      const orgId = (payload as { org_id?: string; orgId?: string }).org_id ??
        (payload as { orgId?: string }).orgId;
      const sessionId = (payload as { sid?: string }).sid;

      if (!clerkUserId || !orgId) return null;

      return {
        clerkUserId,
        tenantId: orgId,
        sessionId,
      };
    } catch {
      return null;
    }
  }
}

// Re-export the ClerkClient type for advanced callers.
export type { ClerkClient };