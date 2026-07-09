/**
 * Notification processor — fan-out dispatcher.
 * Receives a single NotificationJob and calls the matching channel
 * adapters via `@logicalis/notifications`.
 */

import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Logger } from '@nestjs/common';
import { Job } from 'bullmq';
import { dispatch, type NotificationPayload } from '@logicalis/notifications';
import {
  NOTIFICATION_QUEUE_NAME,
  type NotificationJob,
} from '../queues/notification.queue.js';

@Processor(NOTIFICATION_QUEUE_NAME)
export class NotificationProcessor extends WorkerHost {
  private readonly logger = new Logger(NotificationProcessor.name);

  async process(job: Job<NotificationJob>): Promise<void> {
    const data = job.data;
    this.logger.log(
      `Dispatching ${data.eventType} → ${data.userId} via ${data.channels.join(',')}`,
    );
    // job.data may not yet include title/body — they are filled in by the
    // service layer before enqueue in Phase 2. For Phase 1 we accept the
    // narrower NotificationJob shape and pass it through cast.
    await dispatch(data as unknown as NotificationPayload);
  }
}