/**
 * Notification queue — fans out a single event to multiple channels
 * (Feishu, DingTalk, email, SSE). Lets the API return 202 quickly
 * while the worker handles the slow IO.
 */

import { Queue, type ConnectionOptions } from 'bullmq';
import { Inject, Injectable, OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

export interface NotificationJob {
  tenantId: string;
  userId: string;
  eventType: string;
  payload: Record<string, unknown>;
  channels: Array<'sse' | 'feishu' | 'dingtalk' | 'email'>;
}

export const NOTIFICATION_QUEUE_NAME = 'notification';

@Injectable()
export class NotificationQueue implements OnModuleDestroy {
  readonly queue: Queue<NotificationJob>;

  constructor(@Inject(ConfigService) config: ConfigService) {
    const connection: ConnectionOptions = { url: config.get('app.redis.url' as any) as string };
    this.queue = new Queue<NotificationJob>(NOTIFICATION_QUEUE_NAME, { connection });
  }

  async enqueue(job: NotificationJob): Promise<void> {
    await this.queue.add('fanout', job, {
      removeOnComplete: { age: 3600, count: 1000 },
      removeOnFail: { age: 86_400 },
      attempts: 3,
      backoff: { type: 'exponential', delay: 2_000 },
    });
  }

  async onModuleDestroy(): Promise<void> {
    await this.queue.close();
  }
}