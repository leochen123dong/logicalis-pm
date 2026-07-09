/**
 * SSE (Server-Sent Events) adapter.
 *
 * Strategy: the dispatcher PUBLISHES to a Redis pub/sub channel keyed
 * by user. The NestJS SSE controller (in apps/api) SUBSCRIBES to the
 * user's channel and pushes each message to the connected HTTP client.
 *
 * This indirection means the dispatcher doesn't need an in-process
 * reference to live SSE connections — workers can publish, multiple
 * API replicas can each hold some clients, and Redis fans out.
 */

import Redis from 'ioredis';
import type { NotificationPayload, NotificationResult } from '../types.js';

let _redis: Redis | null = null;

function getRedis(): Redis {
  if (_redis) return _redis;
  const url = process.env.REDIS_URL;
  if (!url) {
    throw new Error('REDIS_URL is not set — SSE adapter cannot publish');
  }
  _redis = new Redis(url, {
    lazyConnect: false,
    maxRetriesPerRequest: 2,
    enableReadyCheck: true,
  });
  return _redis;
}

/**
 * Test-only hook to inject a Redis-compatible client (e.g. ioredis-mock).
 */
export function __setRedisForTest(client: Redis | null): void {
  _redis = client;
}

const CHANNEL_PREFIX = 'sse:user:';

export async function sseAdapter(
  payload: NotificationPayload
): Promise<NotificationResult> {
  const start = Date.now();
  try {
    const redis = getRedis();
    const channel = `${CHANNEL_PREFIX}${payload.userId}`;
    const envelope = {
      id: cryptoRandomId(),
      userId: payload.userId,
      tenantId: payload.tenantId,
      eventType: payload.eventType,
      title: payload.title,
      body: payload.body,
      data: payload.data ?? {},
      publishedAt: new Date().toISOString(),
    };
    await redis.publish(channel, JSON.stringify(envelope));
    return {
      channel: 'sse',
      success: true,
      messageId: envelope.id,
      durationMs: Date.now() - start,
    };
  } catch (e) {
    return {
      channel: 'sse',
      success: false,
      error: e instanceof Error ? e.message : String(e),
      durationMs: Date.now() - start,
    };
  }
}

function cryptoRandomId(): string {
  // 16 random bytes → 32 hex chars. Avoids pulling node:crypto for tests.
  const bytes = new Uint8Array(16);
  // globalThis.crypto is available in Node 20+ and modern test envs.
  globalThis.crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}