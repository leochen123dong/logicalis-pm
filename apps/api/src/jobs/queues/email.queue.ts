/**
 * Email queue — outbound transactional email (welcome, milestone
 * approved, password reset, etc.). Mailhog in dev, real SMTP in prod.
 */

import { Queue, type ConnectionOptions } from 'bullmq';
import { Inject, Injectable, OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

export interface EmailJob {
  to: string;
  subject: string;
  template: string; // template name registered in @logicalis/notifications
  context: Record<string, unknown>;
  tenantId: string;
}

export const EMAIL_QUEUE_NAME = 'email';

@Injectable()
export class EmailQueue implements OnModuleDestroy {
  readonly queue: Queue<EmailJob>;

  constructor(@Inject(ConfigService) config: ConfigService) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const connection: ConnectionOptions = { url: config.get('app.redis.url' as any) as string };
    this.queue = new Queue<EmailJob>(EMAIL_QUEUE_NAME, { connection });
  }

  async enqueue(job: EmailJob): Promise<void> {
    await this.queue.add('send', job, {
      removeOnComplete: { age: 3600, count: 1000 },
      removeOnFail: { age: 86_400 },
      attempts: 3,
      backoff: { type: 'exponential', delay: 5_000 },
    });
  }

  async onModuleDestroy(): Promise<void> {
    await this.queue.close();
  }
}