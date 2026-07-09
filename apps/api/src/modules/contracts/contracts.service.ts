/**
 * ContractsService — CRUD over the `contracts` table.
 *
 * - `sign()` records the customer signature timestamp and optional
 *   signed copy upload key.
 * - Contract has no `deletedAt` column, so delete is hard.
 */

import { Injectable, NotFoundException } from '@nestjs/common';
import { prisma } from '@logicalis/db';
import type {
  CreateContractDto,
  ListContractsQuery,
  SignContractDto,
  UpdateContractDto,
} from './dto/contract.dto.js';
import type { PaginatedResult } from '../../common/dto/pagination.dto.js';

@Injectable()
export class ContractsService {
  async list(
    tenantId: string,
    query: ListContractsQuery,
  ): Promise<PaginatedResult<unknown>> {
    const { customerId, page, pageSize } = query;
    const where = {
      tenantId,
      ...(customerId ? { customerId } : {}),
    };
    const [data, total] = await prisma.$transaction([
      prisma.contract.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
        include: { customer: true, sows: true },
      }),
      prisma.contract.count({ where }),
    ]);
    return { data, total, page, pageSize };
  }

  async get(tenantId: string, id: string): Promise<unknown> {
    const c = await prisma.contract.findFirst({
      where: { tenantId, id },
      include: { customer: true, sows: true, projects: true, tickets: true },
    });
    if (!c) throw new NotFoundException(`Contract ${id} not found`);
    return c;
  }

  async create(tenantId: string, dto: CreateContractDto): Promise<unknown> {
    return prisma.contract.create({
      data: { tenantId, ...dto } as never,
    });
  }

  async update(tenantId: string, id: string, dto: UpdateContractDto): Promise<unknown> {
    await this.get(tenantId, id);
    return prisma.contract.update({ where: { id }, data: dto as never });
  }

  async softDelete(tenantId: string, id: string): Promise<{ deleted: true; id: string }> {
    await this.get(tenantId, id); // 404 if missing
    await prisma.contract.delete({ where: { id } });
    return { deleted: true, id };
  }

  /** Record a customer signature on the contract. */
  async sign(tenantId: string, id: string, dto: SignContractDto): Promise<unknown> {
    await this.get(tenantId, id);
    const signedAt = dto.signedAt ?? new Date();
    const existing = await prisma.contract.findFirst({
      where: { tenantId, id },
      select: { metadata: true },
    });
    const meta = (existing?.metadata as Record<string, unknown> | null) ?? {};
    return prisma.contract.update({
      where: { id },
      data: {
        signedAt,
        fileStorageKey: dto.fileStorageKey,
        metadata: {
          ...meta,
          signerName: dto.signerName,
          ...(dto.signerRole ? { signerRole: dto.signerRole } : {}),
          signedAt: signedAt.toISOString(),
        } as never,
      },
    });
  }
}