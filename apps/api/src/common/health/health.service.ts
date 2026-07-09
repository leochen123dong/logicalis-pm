/**
 * HealthService — runs dependency probes for the readiness check.
 *
 * Each probe is wrapped in a timeout so a hanging dependency cannot
 * stall the entire readiness response (which k8s would interpret as a
 * fail). Probes never throw — failures are reported in the result.
 */

import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service.js';
import Redis from 'ioredis';

export interface CheckResult {
  status: 'up' | 'down';
  latencyMs: number;
  error?: string;
}

export interface ReadinessReport {
  status: 'ready' | 'degraded';
  checks: {
    database: CheckResult;
    redis: CheckResult;
  };
  timestamp: string;
}

const PROBE_TIMEOUT_MS = 2000;

async function withTimeout<T>(label: string, p: Promise<T>): Promise<T> {
  return Promise.race<T>([
    p,
    new Promise<T>((_, reject) =>
      setTimeout(
        () => reject(new Error(`${label} probe timed out after ${PROBE_TIMEOUT_MS}ms`)),
        PROBE_TIMEOUT_MS,
      ),
    ),
  ]);
}

@Injectable()
export class HealthService {
  private readonly redis: Redis | null;

  constructor(private readonly prisma: PrismaService) {
    // Lazy Redis client — only constructed if REDIS_URL is set. The
    // health check tolerates absence by reporting `down` with a clear
    // error message rather than throwing at construction time.
    const url = process.env.REDIS_URL;
    this.redis = url
      ? new Redis(url, {
          lazyConnect: true,
          maxRetriesPerRequest: 1,
          enableOfflineQueue: false,
        })
      : null;
  }

  async checkDatabase(): Promise<CheckResult> {
    const start = Date.now();
    try {
      await withTimeout('database', this.prisma.$queryRaw`SELECT 1`);
      return { status: 'up', latencyMs: Date.now() - start };
    } catch (e) {
      return {
        status: 'down',
        latencyMs: Date.now() - start,
        error: (e as Error).message,
      };
    }
  }

  async checkRedis(): Promise<CheckResult> {
    const start = Date.now();
    if (!this.redis) {
      return {
        status: 'down',
        latencyMs: 0,
        error: 'REDIS_URL not configured',
      };
    }
    try {
      // Ensure we have an open connection. ioredis `lazyConnect: true`
      // defers the handshake until the first command; `.ping()` both
      // connects and probes.
      await withTimeout('redis', this.redis.ping());
      return { status: 'up', latencyMs: Date.now() - start };
    } catch (e) {
      return {
        status: 'down',
        latencyMs: Date.now() - start,
        error: (e as Error).message,
      };
    }
  }

  async readiness(): Promise<ReadinessReport> {
    const [database, redis] = await Promise.all([
      this.checkDatabase(),
      this.checkRedis(),
    ]);
    const allUp = database.status === 'up' && redis.status === 'up';
    return {
      status: allUp ? 'ready' : 'degraded',
      checks: { database, redis },
      timestamp: new Date().toISOString(),
    };
  }
}