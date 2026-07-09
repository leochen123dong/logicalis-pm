/**
 * DocumentsService — upload (via presigned MinIO PUT), record, and
 * approval workflow. The actual virus scan happens asynchronously in
 * `document-scan.processor.ts`.
 */

import { Injectable, NotFoundException } from '@nestjs/common';
import { prisma } from '@logicalis/db';
import { Client as MinioClient } from 'minio';
import { ConfigService as NestConfigService } from '@nestjs/config';
import { DocumentScanQueue } from '../../jobs/queues/document-scan.queue.js';
import type {
  ApproveDocumentDto,
  CreateDocumentDto,
} from './dto/document.dto.js';

@Injectable()
export class DocumentsService {
  private readonly minio: MinioClient;

  constructor(
    private readonly config: NestConfigService,
    private readonly scanQueue: DocumentScanQueue,
  ) {
    this.minio = new MinioClient({
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      endPoint: config.get('app.minio.endpoint' as any) as string,
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      port: config.get('app.minio.port' as any) as number,
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      useSSL: config.get('app.minio.useSsl' as any) as boolean,
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      accessKey: config.get('app.minio.accessKey' as any) as string,
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      secretKey: config.get('app.minio.secretKey' as any) as string,
    });
  }

  /** Returns a presigned PUT URL the browser can upload to. */
  async presignUpload(tenantId: string, filename: string): Promise<{ url: string; storageKey: string }> {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const bucket = this.config.get('app.minio.bucket' as any) as string;
    const key = `tenants/${tenantId}/docs/${Date.now()}-${encodeURIComponent(filename)}`;
    const url = await this.minio.presignedPutObject(bucket, key, 60 * 10); // 10 min
    return { url, storageKey: key };
  }

  /** Register an uploaded document and enqueue a virus scan. */
  async create(tenantId: string, dto: CreateDocumentDto): Promise<unknown> {
    const doc = await prisma.document.create({
      data: { tenantId, status: 'draft', ...dto },
    });
    await this.scanQueue.enqueue({
      documentId: doc.id,
      tenantId,
      storageKey: dto.storageKey,
      sha256: dto.sha256,
    });
    return doc;
  }

  async list(
    tenantId: string,
    filters: { projectId?: string; milestoneId?: string },
  ): Promise<unknown[]> {
    return prisma.document.findMany({
      where: { tenantId, deletedAt: null, ...filters },
      orderBy: { createdAt: 'desc' },
    });
  }

  async get(tenantId: string, id: string): Promise<unknown> {
    const d = await prisma.document.findFirst({ where: { tenantId, id, deletedAt: null } });
    if (!d) throw new NotFoundException(`Document ${id} not found`);
    return d;
  }

  async approve(tenantId: string, id: string, dto: ApproveDocumentDto): Promise<unknown> {
    await this.get(tenantId, id);
    return prisma.document.update({
      where: { id },
      data: {
        status: dto.decision === 'approve' ? 'approved' : 'rejected',
      } as never,
    });
  }

  /** Soft-delete a document by setting `deletedAt`. */
  async softDelete(tenantId: string, id: string): Promise<{ deleted: true; id: string }> {
    await this.get(tenantId, id); // 404 if missing
    await prisma.document.update({
      where: { id },
      data: { deletedAt: new Date() },
    });
    return { deleted: true, id };
  }
}