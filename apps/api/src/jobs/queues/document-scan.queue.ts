/**
 * Document scan queue — uploads are stored in MinIO with status
 * `pending_scan`; a worker here streams the object to ClamAV and
 * promotes / quarantines the document.
 */

import { Queue, type ConnectionOptions } from 'bullmq';
import { Inject, Injectable, OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

export interface DocumentScanJob {
  documentId: string;
  tenantId: string;
  storageKey: string;
  sha256: string;
}

export const DOCUMENT_SCAN_QUEUE_NAME = 'document-scan';

@Injectable()
export class DocumentScanQueue implements OnModuleDestroy {
  readonly queue: Queue<DocumentScanJob>;

  constructor(@Inject(ConfigService) config: ConfigService) {
    const connection: ConnectionOptions = { url: config.get('app.redis.url' as any) as string };
    this.queue = new Queue<DocumentScanJob>(DOCUMENT_SCAN_QUEUE_NAME, { connection });
  }

  async enqueue(job: DocumentScanJob): Promise<void> {
    await this.queue.add('scan', job, {
      removeOnComplete: { age: 3600, count: 500 },
      removeOnFail: { age: 86_400 },
      attempts: 2,
    });
  }

  async onModuleDestroy(): Promise<void> {
    await this.queue.close();
  }
}