/**
 * Document-scan processor — pipes the MinIO object through ClamAV.
 * Updates `documents.scan_status` and (if clean) bumps status to
 * `approved` once all required artifacts for the parent milestone
 * are also clean.
 */

import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Logger } from '@nestjs/common';
import { Job } from 'bullmq';
import {
  DOCUMENT_SCAN_QUEUE_NAME,
  type DocumentScanJob,
} from '../queues/document-scan.queue.js';

@Processor(DOCUMENT_SCAN_QUEUE_NAME)
export class DocumentScanProcessor extends WorkerHost {
  private readonly logger = new Logger(DocumentScanProcessor.name);

  async process(job: Job<DocumentScanJob>): Promise<void> {
    const { documentId, storageKey } = job.data;
    this.logger.log(`Scanning document ${documentId} at ${storageKey}`);
    // TODO: stream object from MinIO → ClamAV TCP → update DB.
    // Stub: assume clean for now so the workflow can continue.
  }
}