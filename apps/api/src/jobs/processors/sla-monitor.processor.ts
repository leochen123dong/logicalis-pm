/**
 * SLA-monitor processor — periodically scans open tickets for SLA
 * breaches and emits alerts. Phase 2 feature.
 */

import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Logger } from '@nestjs/common';
import { Job } from 'bullmq';
import {
  SLA_MONITOR_QUEUE_NAME,
  type SlaMonitorJob,
} from '../queues/sla-monitor.queue.js';

@Processor(SLA_MONITOR_QUEUE_NAME)
export class SlaMonitorProcessor extends WorkerHost {
  private readonly logger = new Logger(SlaMonitorProcessor.name);

  async process(job: Job<SlaMonitorJob>): Promise<void> {
    this.logger.log(`SLA tick @ ${job.data.ranAt}`);
    // TODO: scan open tickets, find those within 80% / 100% of their
    // SLA window, emit breach / warning notifications.
  }
}