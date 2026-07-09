import { Injectable, NotFoundException } from '@nestjs/common';
import { prisma } from '@logicalis/db';
import type { CreateRiskDto, UpdateRiskDto } from './dto/risk.dto.js';
import type { PaginatedResult } from '../../common/dto/pagination.dto.js';

@Injectable()
export class RisksService {
  async list(
    tenantId: string,
    projectId: string,
    page = 1,
    pageSize = 20,
  ): Promise<PaginatedResult<unknown>> {
    const where = { tenantId, projectId };
    const [data, total] = await prisma.$transaction([
      prisma.risk.findMany({
        where,
        orderBy: [{ impact: 'desc' }, { createdAt: 'desc' }],
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      prisma.risk.count({ where }),
    ]);
    return { data, total, page, pageSize };
  }

  async get(tenantId: string, id: string): Promise<unknown> {
    const r = await prisma.risk.findFirst({ where: { tenantId, id } });
    if (!r) throw new NotFoundException(`Risk ${id} not found`);
    return r;
  }

  async create(tenantId: string, dto: CreateRiskDto): Promise<unknown> {
    return prisma.risk.create({ data: { tenantId, ...dto } });
  }

  async update(tenantId: string, id: string, dto: UpdateRiskDto): Promise<unknown> {
    await this.get(tenantId, id);
    return prisma.risk.update({ where: { id }, data: dto as never });
  }

  /**
   * Delete a risk. The Risk model does not carry `deletedAt`, so this
   * is a hard delete (audit_logs retains the trail).
   */
  async softDelete(tenantId: string, id: string): Promise<{ deleted: true; id: string }> {
    await this.get(tenantId, id); // 404 if missing
    await prisma.risk.delete({ where: { id } });
    return { deleted: true, id };
  }
}
