/**
 * Express Request augmentation for Logicalis PM.
 *
 * Adds the custom fields that ClerkGuard + TenantContextMiddleware
 * populate on every request. Kept as a global declaration so it does
 * not depend on `express-serve-static-core` being installed as a
 * directly-importable sub-module — `express` re-exports the core types
 * and the global namespace merge reaches every `Request` reference in
 * the project.
 */

declare global {
  namespace Express {
    // eslint-disable-next-line @typescript-eslint/no-empty-interface
    interface Request {
      tenantId?: string;
      userId?: string;
      requestId?: string;
      auth?: {
        userId: string;
        tenantId: string;
        roles: Array<{ role: string; projectId: string | null }>;
      };
    }
  }
}

export {};
