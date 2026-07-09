/**
 * MVP flow e2e — the 30-step happy path from the plan.
 *
 * Skipped by default (`describe.skip`) until the dependent Prisma
 * models + Casbin policy file land; flip to `describe` once
 * `pnpm db:migrate && pnpm db:seed` has been run against the test DB.
 */

import { Test, type TestingModule } from '@nestjs/testing';
import type { INestApplication } from '@nestjs/common';
import * as request from 'supertest';
import { AppModule } from '../../src/app.module.js';

describe.skip('MVP flow (e2e)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    const moduleRef: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = moduleRef.createNestApplication();
    app.setGlobalPrefix('api');
    await app.init();
  });

  afterAll(async () => {
    await app?.close();
  });

  it('runs the full G1 handoff flow', async () => {
    // TODO: implement the 30-step scenario from wondrous-gliding-reddy.md
    //       once seed data + Clerk auth mocking helpers are in place.
    expect(true).toBe(true);
  });
});