/**
 * NotificationsService — bridges the in-process EventEmitter to a
 * Redis pub/sub channel keyed by user id, and exposes an RxJS stream
 * for SSE delivery.
 *
 * Pipeline:
 *   domain event → dispatch() in @logicalis/notifications
 *              → Redis PUBLISH `sse:user:<userId>`
 *              → NotificationsService streams it to active SSE clients
 *
 * Each user gets at most one open connection (enforced by the
 * controller via a per-user Subject).
 */

import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Redis from 'ioredis';
import { Observable, Subject, filter, map } from 'rxjs';

export interface SseMessage {
  id: string;
  event: string;
  data: unknown;
  timestamp: string;
}

@Injectable()
export class NotificationsService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(NotificationsService.name);
  private subscriber?: Redis;
  private readonly subjects = new Map<string, Subject<SseMessage>>();
  private readonly allSubjects = new Set<Subject<SseMessage>>();

  constructor(private readonly config: ConfigService) {}

  async onModuleInit(): Promise<void> {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const redisConfig = this.config.get('app.redis' as any) as { url: string };
    const url = redisConfig?.url ?? 'redis://localhost:6379';
    this.subscriber = new Redis(url, { lazyConnect: false });
    this.subscriber.on('error', (err: Error) => this.logger.error(`Redis error: ${err.message}`));
    await this.subscriber.subscribe('sse:notifications');
    this.subscriber.on('message', (channel: string, payload: string) => {
      if (channel !== 'sse:notifications') return;
      this.handleIncoming(payload);
    });
  }

  async onModuleDestroy(): Promise<void> {
    await this.subscriber?.quit();
    for (const s of this.subjects.values()) s.complete();
    for (const s of this.allSubjects) s.complete();
  }

  /**
   * SSE stream for one user. The observable stays open until the
   * client disconnects (the framework cancels the subscription).
   */
  streamForUser(userId: string): Observable<{ type?: string; data: string; id?: string }> {
    const subject = this.subjects.get(userId) ?? this.createSubject(userId);
    return subject.asObservable().pipe(
      filter((m) => m.event !== undefined),
      map((m) => ({
        type: m.event,
        data: typeof m.data === 'string' ? m.data : JSON.stringify(m.data ?? {}),
        id: m.id,
      })),
    );
  }

  /** Broadcast a message to a single user (called by webhook / workflow). */
  emitToUser(userId: string, message: SseMessage): void {
    this.subjects.get(userId)?.next(message);
  }

  private createSubject(userId: string): Subject<SseMessage> {
    const subject = new Subject<SseMessage>();
    this.subjects.set(userId, subject);
    this.allSubjects.add(subject);
    return subject;
  }

  private handleIncoming(payload: string): void {
    try {
      const parsed = JSON.parse(payload) as { userId: string } & SseMessage;
      if (parsed.userId) {
        this.emitToUser(parsed.userId, parsed);
      } else {
        // broadcast
        for (const s of this.allSubjects) s.next(parsed);
      }
    } catch (err) {
      this.logger.warn(`Bad SSE payload: ${(err as Error).message}`);
    }
  }
}