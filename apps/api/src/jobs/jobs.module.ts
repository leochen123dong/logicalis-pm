/**
 * JobsModule — wires BullMQ queues + workers.
 *
 * Imports `@nestjs/bullmq` so Workers/Processors can be auto-discovered
 * via the `@Processor` decorator.
 */

import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { ConfigService } from '@nestjs/config';

import { EmailQueue } from './queues/email.queue.js';
import { DocumentScanQueue } from './queues/document-scan.queue.js';
import { NotificationQueue } from './queues/notification.queue.js';
import { SlaMonitorQueue } from './queues/sla-monitor.queue.js';

import { EmailProcessor } from './processors/email.processor.js';
import { DocumentScanProcessor } from './processors/document-scan.processor.js';
import { NotificationProcessor } from './processors/notification.processor.js';
import { SlaMonitorProcessor } from './processors/sla-monitor.processor.js';

@Module({
  imports: [
    BullModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        connection: {
          url: config.get<string>('app.redis.url'),
        },
      }),
    }),
  ],
  providers: [
    EmailQueue,
    DocumentScanQueue,
    NotificationQueue,
    SlaMonitorQueue,
    EmailProcessor,
    DocumentScanProcessor,
    NotificationProcessor,
    SlaMonitorProcessor,
  ],
  exports: [
    EmailQueue,
    DocumentScanQueue,
    NotificationQueue,
    SlaMonitorQueue,
  ],
})
export class JobsModule {}