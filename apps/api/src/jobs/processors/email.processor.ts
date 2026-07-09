/**
 * Email processor — picks jobs off the `email` queue and sends via
 * `@logicalis/notifications`'s SMTP adapter. Mailhog in dev.
 */

import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Logger } from '@nestjs/common';
import { Job } from 'bullmq';
import { EMAIL_QUEUE_NAME, type EmailJob } from '../queues/email.queue.js';

@Processor(EMAIL_QUEUE_NAME)
export class EmailProcessor extends WorkerHost {
  private readonly logger = new Logger(EmailProcessor.name);

  async process(job: Job<EmailJob>): Promise<void> {
    const { to, subject, template } = job.data;
    this.logger.log(`Sending email "${subject}" to ${to} (template=${template})`);
    // TODO: delegate to @logicalis/notifications SMTP adapter when shipped.
    // For now we just acknowledge — prevents the queue from filling
    // up in dev while the SMTP adapter is being built.
  }
}