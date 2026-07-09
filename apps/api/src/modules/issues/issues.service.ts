import { Injectable, NotFoundException } from '@nestjs/common';
import { prisma } from '@logicalis/db';
import type { CreateIssueDto, UpdateIssueDto } from './dto/issue.dto.js';
import type { PaginatedResult } from '../../common/dto/pagination.dto.js';

@Injectable()
export class IssuesService {
  async list(
    tenantId: string,
    projectId: string,
    page = 1,
    pageSize = 20,
  ): Promise<PaginatedResult<unknown>> {
    const where = { tenantId, projectId };
    const [data, total] = await prisma.$transaction([
      prisma.issue.findMany({
        where,
        orderBy: [{ severity: 'desc' }, { createdAt: 'desc' }],
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      prisma.issue.count({ where }),
    ]);
    return { data, total, page, pageSize };
  }

  async get(tenantId: string, id: string): Promise<unknown> {
    const i = await prisma.issue.findFirst({ where: { tenantId, id } });
    if (!i) throw new NotFoundException(`Issue ${id} not found`);
    return i;
  }

  async create(tenantId: string, dto: CreateIssueDto): Promise<unknown> {
    const { projectId, ...rest } = dto;
    return prisma.issue.create({
      data: {
        tenantId,
        ...rest,
        project: { connect: { id: projectId } },
      } as never,
    });
  }

  async update(tenantId: string, id: string, dto: UpdateIssueDto): Promise<unknown> {
    await this.get(tenantId, id);
    return prisma.issue.update({ where: { id }, data: dto as never });
  }

  /**
   * Delete an issue. The Issue model does not carry `deletedAt`, so
   * this is a hard delete (audit_logs retains the trail).
   */
  async softDelete(tenantId: string, id: string): Promise<{ deleted: true; id: string }> {
    await this.get(tenantId, id); // 404 if missing
    await prisma.issue.delete({ where: { id } });
    return { deleted: true, id };
  }
}
