import { Injectable, NotFoundException } from '@nestjs/common';
import { prisma } from '@logicalis/db';
import type { CreateAssetDto, UpdateAssetDto } from './dto/asset.dto.js';
import type { PaginatedResult } from '../../common/dto/pagination.dto.js';

@Injectable()
export class AssetsService {
  async list(
    tenantId: string,
    page = 1,
    pageSize = 20,
  ): Promise<PaginatedResult<unknown>> {
    const where = { tenantId };
    const [data, total] = await prisma.$transaction([
      prisma.assetDevice.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      prisma.assetDevice.count({ where }),
    ]);
    return { data, total, page, pageSize };
  }

  async get(tenantId: string, id: string): Promise<unknown> {
    const a = await prisma.assetDevice.findFirst({ where: { tenantId, id } });
    if (!a) throw new NotFoundException(`Asset ${id} not found`);
    return a;
  }

  async create(tenantId: string, dto: CreateAssetDto): Promise<unknown> {
    return prisma.assetDevice.create({ data: { tenantId, ...(dto as object) } as never });
  }

  async update(tenantId: string, id: string, dto: UpdateAssetDto): Promise<unknown> {
    await this.get(tenantId, id);
    return prisma.assetDevice.update({ where: { id }, data: dto as never });
  }

  /**
   * Delete an asset. The AssetDevice model does not carry `deletedAt`,
   * so this is a hard delete (audit_logs retains the trail).
   */
  async softDelete(tenantId: string, id: string): Promise<{ deleted: true; id: string }> {
    await this.get(tenantId, id); // 404 if missing
    await prisma.assetDevice.delete({ where: { id } });
    return { deleted: true, id };
  }
}
