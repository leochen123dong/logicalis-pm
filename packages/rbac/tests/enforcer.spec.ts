/**
 * Unit tests for the @logicalis/rbac package.
 *
 * Run with: pnpm --filter @logicalis/rbac test
 *
 * Every test resets the cached enforcer so the CSV file is the
 * single source of truth — there is no in-test policy mutation.
 */

import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { can, evaluateAbac, ForbiddenError, getEnforcer, require, resetEnforcer } from '../src/index.js';
import type { AccessContext } from '../src/types.js';

const TENANT = 'tenant-demo';

const ctx = (overrides: Partial<AccessContext>): AccessContext => ({
  userId: 'user-1',
  tenantId: TENANT,
  roles: [],
  resource: 'project',
  action: 'read',
  domain: TENANT,
  ...overrides,
});

beforeEach(() => {
  resetEnforcer();
});

afterEach(() => {
  resetEnforcer();
});

describe('enforcer bootstrap', () => {
  it('loads policies from disk and returns a working enforcer', async () => {
    const e = await getEnforcer();
    // tenant_admin catch-all is the easiest positive smoke test.
    expect(await e.enforce('tenant_admin', TENANT, 'opportunity', 'create')).toBe(true);
    // And a negative smoke test: a customer can't create opportunities.
    expect(await e.enforce('customer', TENANT, 'opportunity', 'create')).toBe(false);
  });
});

describe('tenant_admin', () => {
  it('can do anything globally within the tenant', async () => {
    expect(
      await can(
        ctx({
          roles: [{ role: 'tenant_admin', projectId: null }],
          resource: 'opportunity',
          action: 'create',
          domain: TENANT,
        }),
      ),
    ).toBe(true);

    expect(
      await can(
        ctx({
          roles: [{ role: 'tenant_admin', projectId: null }],
          resource: 'audit',
          action: 'export',
          domain: TENANT,
        }),
      ),
    ).toBe(true);

    expect(
      await can(
        ctx({
          roles: [{ role: 'tenant_admin', projectId: null }],
          resource: 'billing',
          action: 'create',
          domain: TENANT,
        }),
      ),
    ).toBe(true);
  });
});

describe('pm', () => {
  it('can manage milestones in their own project', async () => {
    expect(
      await can(
        ctx({
          roles: [{ role: 'pm', projectId: 'prj-a' }],
          resource: 'milestone',
          action: 'complete',
          domain: 'project:prj-a',
        }),
      ),
    ).toBe(true);
  });

  it('cannot manage milestones in another project they are not a member of', async () => {
    // pm is bound to project:prj-a but asks about project:prj-b —
    // the binding's derived domain is "project:prj-a", which does
    // not match the request domain, so the union returns false.
    expect(
      await can(
        ctx({
          roles: [{ role: 'pm', projectId: 'prj-a' }],
          resource: 'milestone',
          action: 'complete',
          domain: 'project:prj-b',
        }),
      ),
    ).toBe(false);
  });

  it('cannot act on the tenant when only bound to a project', async () => {
    // pm has project-scoped binding only; the request domain is the
    // raw tenant id which doesn't match any "project:*" policy line.
    expect(
      await can(
        ctx({
          roles: [{ role: 'pm', projectId: 'prj-a' }],
          resource: 'project',
          action: 'create',
          domain: TENANT,
        }),
      ),
    ).toBe(false);
  });
});

describe('customer', () => {
  it('can read their own project documents', async () => {
    expect(
      await can(
        ctx({
          roles: [{ role: 'customer', projectId: 'prj-a' }],
          resource: 'project',
          action: 'read',
          domain: 'project:prj-a',
          resourceCustomerId: 'cust-1',
          userBoundCustomerId: 'cust-1',
        }),
      ),
    ).toBe(true);
  });

  it('cannot read another customer\'s tickets (ABAC isolation)', async () => {
    expect(
      await can(
        ctx({
          roles: [{ role: 'customer', projectId: 'prj-a' }],
          resource: 'ticket',
          action: 'read',
          domain: 'project:prj-a',
          resourceCustomerId: 'cust-1',
          userBoundCustomerId: 'cust-2',
        }),
      ),
    ).toBe(false);
  });

  it('blocks customer even when Casbin would allow, if ABAC mismatches', async () => {
    // Casbin says customer can read project:* — but ABAC overlay
    // must run first and reject the cross-tenant request.
    expect(
      await can(
        ctx({
          roles: [{ role: 'customer', projectId: 'prj-a' }],
          resource: 'project',
          action: 'read',
          domain: 'project:prj-a',
          resourceCustomerId: 'cust-A',
          userBoundCustomerId: 'cust-B',
        }),
      ),
    ).toBe(false);
  });
});

describe('sales', () => {
  it('can create opportunities but cannot approve quotes', async () => {
    expect(
      await can(
        ctx({
          roles: [{ role: 'sales', projectId: null }],
          resource: 'opportunity',
          action: 'create',
          domain: TENANT,
        }),
      ),
    ).toBe(true);

    expect(
      await can(
        ctx({
          roles: [{ role: 'sales', projectId: null }],
          resource: 'quote',
          action: 'approve',
          domain: TENANT,
        }),
      ),
    ).toBe(false);
  });

  it('cannot create users (tenant_admin only)', async () => {
    expect(
      await can(
        ctx({
          roles: [{ role: 'sales', projectId: null }],
          resource: 'user',
          action: 'create',
          domain: TENANT,
        }),
      ),
    ).toBe(false);
  });
});

describe('auditor', () => {
  it('can read audit logs and export them', async () => {
    expect(
      await can(
        ctx({
          roles: [{ role: 'auditor', projectId: null }],
          resource: 'audit',
          action: 'read',
          domain: TENANT,
        }),
      ),
    ).toBe(true);

    expect(
      await can(
        ctx({
          roles: [{ role: 'auditor', projectId: null }],
          resource: 'audit',
          action: 'export',
          domain: TENANT,
        }),
      ),
    ).toBe(true);
  });

  it('can read any resource but cannot create or delete anything', async () => {
    expect(
      await can(
        ctx({
          roles: [{ role: 'auditor', projectId: null }],
          resource: 'project',
          action: 'read',
          domain: TENANT,
        }),
      ),
    ).toBe(true);

    expect(
      await can(
        ctx({
          roles: [{ role: 'auditor', projectId: null }],
          resource: 'project',
          action: 'create',
          domain: TENANT,
        }),
      ),
    ).toBe(false);

    expect(
      await can(
        ctx({
          roles: [{ role: 'auditor', projectId: null }],
          resource: 'project',
          action: 'delete',
          domain: TENANT,
        }),
      ),
    ).toBe(false);
  });
});

describe('after_sales', () => {
  it('can resolve tickets in a project they are assigned to', async () => {
    expect(
      await can(
        ctx({
          roles: [{ role: 'after_sales', projectId: 'prj-a' }],
          resource: 'ticket',
          action: 'resolve',
          domain: 'project:prj-a',
        }),
      ),
    ).toBe(true);
  });

  it('cannot create invoices (no billing policy granted)', async () => {
    expect(
      await can(
        ctx({
          roles: [{ role: 'after_sales', projectId: 'prj-a' }],
          resource: 'billing',
          action: 'create',
          domain: TENANT,
        }),
      ),
    ).toBe(false);
  });
});

describe('unauthenticated / empty role set', () => {
  it('returns false everywhere when the user holds no roles', async () => {
    expect(
      await can(
        ctx({
          roles: [],
          resource: 'project',
          action: 'read',
          domain: TENANT,
        }),
      ),
    ).toBe(false);
  });

  it('throws ForbiddenError when require() is called on an empty role set', async () => {
    await expect(
      require(
        ctx({
          roles: [],
          resource: 'project',
          action: 'read',
          domain: TENANT,
        }),
      ),
    ).rejects.toBeInstanceOf(ForbiddenError);
  });
});

describe('ABAC overlay (evaluateAbac)', () => {
  it('allows non-customer roles unconditionally', () => {
    const decision = evaluateAbac(
      ctx({
        roles: [{ role: 'pm', projectId: 'prj-a' }],
      }),
    );
    expect(decision.allow).toBe(true);
  });

  it('blocks customer role when isolation metadata is missing', () => {
    const decision = evaluateAbac(
      ctx({
        roles: [{ role: 'customer', projectId: 'prj-a' }],
        resource: 'ticket',
        action: 'read',
        // Note: no resourceCustomerId / userBoundCustomerId supplied.
      }),
    );
    expect(decision.allow).toBe(false);
    if (!decision.allow) {
      expect(decision.reason).toMatch(/customer/i);
    }
  });

  it('blocks customer role when ids differ', () => {
    const decision = evaluateAbac(
      ctx({
        roles: [{ role: 'customer', projectId: 'prj-a' }],
        resource: 'document',
        action: 'read',
        resourceCustomerId: 'cust-1',
        userBoundCustomerId: 'cust-2',
      }),
    );
    expect(decision.allow).toBe(false);
  });
});

describe('role union semantics', () => {
  it('a user with multiple bindings gets the union of permissions', async () => {
    // Alice is `sales` tenant-wide AND `pm` on project A.
    // She should be able to do sales stuff AND pm stuff in project A.
    expect(
      await can(
        ctx({
          roles: [
            { role: 'sales', projectId: null },
            { role: 'pm', projectId: 'prj-a' },
          ],
          resource: 'opportunity',
          action: 'create',
          domain: TENANT,
        }),
      ),
    ).toBe(true);

    expect(
      await can(
        ctx({
          roles: [
            { role: 'sales', projectId: null },
            { role: 'pm', projectId: 'prj-a' },
          ],
          resource: 'milestone',
          action: 'complete',
          domain: 'project:prj-a',
        }),
      ),
    ).toBe(true);
  });
});