/**
 * SLA monitor queue — recurring scan for tickets approaching /
 * breaching their SLA. Stub for Phase 2.
 */

import { Queue, type ConnectionOptions } from 'bullmq';
import { Inject, Injectable, OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

export interface SlaMonitorJob {
  triggeredBy: 'cron' | 'manual';
  ranAt: string;
}

export const SLA_MONITOR_QUEUE_NAME = 'sla-monitor';

@Injectable()
export class SlaMonitorQueue implements OnModuleDestroy {
  readonly queue: Queue<SlaMonitorJob>;

  constructor(@Inject(ConfigService) config: ConfigService) {
    const connection: ConnectionOptions = { url: config.get('app.redis.url' as any) as string };
    this.queue = new Queue<SlaMonitorJob>(SLA_MONITOR_QUEUE_NAME, { connection });
  }

  async scheduleCron(): Promise<void> {
    // every 5 minutes
    await this.queue.add(
      'sla-tick',
      { triggeredBy: 'cron', ranAt: new Date().toISOString() },
      {
        repeat: { pattern: '*/5 * * * *' },
        removeOnComplete: { age: 600 },
        removeOnFail: { age: 3600 },
      },
    );
  }

  async onModuleDestroy(): Promise<void> {
    await this.queue.close();
  }
}