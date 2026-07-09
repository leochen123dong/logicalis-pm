import { Injectable, NotFoundException } from '@nestjs/common';
import { prisma } from '@logicalis/db';
import type {
  ApproveChangeOrderDto,
  CreateChangeOrderDto,
  UpdateChangeOrderDto,
} from './dto/change-order.dto.js';
import type { PaginatedResult } from '../../common/dto/pagination.dto.js';

@Injectable()
export class ChangeOrdersService {
  async list(
    tenantId: string,
    projectId: string,
    page = 1,
    pageSize = 20,
  ): Promise<PaginatedResult<unknown>> {
    const where = { tenantId, projectId };
    const [data, total] = await prisma.$transaction([
      prisma.changeOrder.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      prisma.changeOrder.count({ where }),
    ]);
    return { data, total, page, pageSize };
  }

  async get(tenantId: string, id: string): Promise<unknown> {
    const c = await prisma.changeOrder.findFirst({ where: { tenantId, id } });
    if (!c) throw new NotFoundException(`ChangeOrder ${id} not found`);
    return c;
  }

  async create(tenantId: string, dto: CreateChangeOrderDto): Promise<unknown> {
    const { projectId, ...rest } = dto;
    return prisma.changeOrder.create({
      data: {
        tenantId,
        ...rest,
        project: { connect: { id: projectId } },
      } as never,
    });
  }

  async update(tenantId: string, id: string, dto: UpdateChangeOrderDto): Promise<unknown> {
    await this.get(tenantId, id);
    return prisma.changeOrder.update({ where: { id }, data: dto as never });
  }

  async approve(
    tenantId: string,
    id: string,
    dto: ApproveChangeOrderDto,
  ): Promise<unknown> {
    await this.get(tenantId, id);
    return prisma.changeOrder.update({
      where: { id },
      data: {
        status: dto.decision === 'approve' ? 'approved' : 'rejected',
        decisionNotes: dto.note,
        decidedAt: new Date(),
      } as never,
    });
  }

  /**
   * Delete a change order. The ChangeOrder model does not carry
   * `deletedAt`, so this is a hard delete (audit_logs retains the
   * trail).
   */
  async softDelete(tenantId: string, id: string): Promise<{ deleted: true; id: string }> {
    await this.get(tenantId, id); // 404 if missing
    await prisma.changeOrder.delete({ where: { id } });
    return { deleted: true, id };
  }
}
