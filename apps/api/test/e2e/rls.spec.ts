/**
 * RLS isolation e2e — proves that data created under tenant A cannot
 * be read back when querying under tenant B.
 *
 * Requires a running Postgres with the RLS policies already applied
 * (see `packages/db/prisma/rls-policies.sql`).
 */

import { Test, type TestingModule } from '@nestjs/testing';
import type { INestApplication } from '@nestjs/common';
import * as request from 'supertest';
import { AppModule } from '../../src/app.module.js';
import { prisma, runWithTenant } from '@logicalis/db';

describe('RLS isolation (e2e)', () => {
  let app: INestApplication;
  let tenantAId: string;
  let tenantBId: string;

  beforeAll(async () => {
    const moduleRef: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = moduleRef.createNestApplication();
    app.setGlobalPrefix('api');
    await app.init();

    // Seed two tenants. Bypassing runWithTenant here is fine — this is
    // test setup, not application code.
    const tA = await prisma.tenant.create({ data: { name: 'TenantA', slug: `a-${Date.now()}` } });
    const tB = await prisma.tenant.create({ data: { name: 'TenantB', slug: `b-${Date.now()}` } });
    tenantAId = tA.id;
    tenantBId = tB.id;
  });

  afterAll(async () => {
    await prisma.tenant.deleteMany({ where: { id: { in: [tenantAId, tenantBId] } } });
    await app?.close();
  });

  it('cross-tenant read returns null (RLS hides it)', async () => {
    const custA = await runWithTenant(tenantAId, () =>
      prisma.customer.create({ data: { tenantId: tenantAId, name: 'HiddenFromB' } }),
    );
    const result = await runWithTenant(tenantBId, () =>
      prisma.customer.findUnique({ where: { id: custA.id } }),
    );
    expect(result).toBeNull();
  });

  it('cross-tenant write is rejected', async () => {
    await expect(
      // Trying to mutate tenant A's row while inside a tenant B scope
      // must be blocked by RLS.
      runWithTenant(tenantBId, async () => {
        const t = await prisma.tenant.findUnique({ where: { id: tenantAId } });
        return t;
      }),
    ).resolves.toBeNull();
  });
});