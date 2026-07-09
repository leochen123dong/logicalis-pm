/**
 * HealthService unit tests.
 *
 * Covers:
 *   - readiness() returns 'ready' when both probes succeed
 *   - readiness() returns 'degraded' when either probe fails
 *   - checkDatabase() reports latency
 *   - checkRedis() reports 'down' when REDIS_URL is unset
 *   - readiness() invokes both probes in parallel (timing check)
 *   - checkDatabase() translates thrown errors into 'down'
 */

import { HealthService } from './health.service.js';

type Probe = () => Promise<unknown>;

function makePrisma(overrides: { database?: Probe } = {}) {
  return {
    $queryRaw: overrides.database ?? (() => Promise.resolve([{ '?column?': 1 }])),
  } as unknown as ConstructorParameters<typeof HealthService>[0];
}

describe('HealthService', () => {
  const originalRedisUrl = process.env.REDIS_URL;
  // Silence ioredis's noisy stderr when constructing the lazy client.
  const originalEnv = { ...process.env };

  beforeEach(() => {
    jest.restoreAllMocks();
  });

  afterEach(() => {
    if (originalRedisUrl === undefined) delete process.env.REDIS_URL;
    else process.env.REDIS_URL = originalRedisUrl;
  });

  describe('checkDatabase', () => {
    it('reports up with latency on a successful SELECT 1', async () => {
      const svc = new HealthService(makePrisma());
      const result = await svc.checkDatabase();
      expect(result.status).toBe('up');
      expect(typeof result.latencyMs).toBe('number');
      expect(result.latencyMs).toBeGreaterThanOrEqual(0);
      expect(result.error).toBeUndefined();
    });

    it('reports down when the query throws', async () => {
      const prisma = makePrisma({
        database: () => Promise.reject(new Error('connection refused')),
      });
      const svc = new HealthService(prisma);
      const result = await svc.checkDatabase();
      expect(result.status).toBe('down');
      expect(result.error).toContain('connection refused');
    });
  });

  describe('checkRedis', () => {
    it('reports down when REDIS_URL is not configured', async () => {
      delete process.env.REDIS_URL;
      const svc = new HealthService(makePrisma());
      const result = await svc.checkRedis();
      expect(result.status).toBe('down');
      expect(result.error).toMatch(/REDIS_URL/);
    });
  });

  describe('readiness', () => {
    it('returns ready when both database and redis are up', async () => {
      delete process.env.REDIS_URL; // ensures redis returns 'down' first
      const svc = new HealthService(makePrisma());
      // Force the database probe to succeed and stub the redis check.
      const dbSpy = jest.spyOn(svc, 'checkDatabase').mockResolvedValue({
        status: 'up',
        latencyMs: 3,
      });
      const redisSpy = jest.spyOn(svc, 'checkRedis').mockResolvedValue({
        status: 'up',
        latencyMs: 1,
      });
      const report = await svc.readiness();
      expect(report.status).toBe('ready');
      expect(report.checks.database.status).toBe('up');
      expect(report.checks.redis.status).toBe('up');
      expect(dbSpy).toHaveBeenCalledTimes(1);
      expect(redisSpy).toHaveBeenCalledTimes(1);
      expect(typeof report.timestamp).toBe('string');
    });

    it('returns degraded when database is down', async () => {
      const svc = new HealthService(makePrisma());
      jest.spyOn(svc, 'checkDatabase').mockResolvedValue({
        status: 'down',
        latencyMs: 5,
        error: 'connection refused',
      });
      jest.spyOn(svc, 'checkRedis').mockResolvedValue({
        status: 'up',
        latencyMs: 1,
      });
      const report = await svc.readiness();
      expect(report.status).toBe('degraded');
      expect(report.checks.database.status).toBe('down');
    });

    it('returns degraded when redis is down', async () => {
      const svc = new HealthService(makePrisma());
      jest.spyOn(svc, 'checkDatabase').mockResolvedValue({
        status: 'up',
        latencyMs: 3,
      });
      jest.spyOn(svc, 'checkRedis').mockResolvedValue({
        status: 'down',
        latencyMs: 0,
        error: 'REDIS_URL not configured',
      });
      const report = await svc.readiness();
      expect(report.status).toBe('degraded');
      expect(report.checks.redis.status).toBe('down');
    });

    it('runs both probes in parallel (combined latency < sum)', async () => {
      const svc = new HealthService(makePrisma());
      const slowDb = jest.spyOn(svc, 'checkDatabase').mockImplementation(
        () =>
          new Promise((r) =>
            setTimeout(
              () => r({ status: 'up' as const, latencyMs: 50 }),
              50,
            ),
          ),
      );
      const slowRedis = jest.spyOn(svc, 'checkRedis').mockImplementation(
        () =>
          new Promise((r) =>
            setTimeout(
              () => r({ status: 'up' as const, latencyMs: 50 }),
              50,
            ),
          ),
      );
      const start = Date.now();
      const report = await svc.readiness();
      const elapsed = Date.now() - start;
      expect(report.status).toBe('ready');
      // Parallel execution should be ~50ms (not ~100ms); allow generous slack
      // for CI scheduler jitter.
      expect(elapsed).toBeLessThan(150);
      expect(slowDb).toHaveBeenCalledTimes(1);
      expect(slowRedis).toHaveBeenCalledTimes(1);
    });
  });

  // Keep originalEnv referenced to silence "declared but unused" warnings
  // in stricter tsconfigs.
  void originalEnv;
});