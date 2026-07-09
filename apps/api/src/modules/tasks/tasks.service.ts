import { Injectable, NotFoundException } from '@nestjs/common';
import { prisma } from '@logicalis/db';
import type { CreateTaskDto, ListTasksQuery, UpdateTaskDto } from './dto/task.dto.js';
import type { PaginatedResult } from '../../common/dto/pagination.dto.js';

@Injectable()
export class TasksService {
  async list(tenantId: string, query: ListTasksQuery): Promise<PaginatedResult<unknown>> {
    const { projectId, milestoneId, assigneeUserId, status, page, pageSize } = query;
    const where = {
      tenantId,
      ...(projectId ? { projectId } : {}),
      ...(milestoneId ? { milestoneId } : {}),
      ...(assigneeUserId ? { assigneeUserId } : {}),
      ...(status ? { status } : {}),
    };
    const [data, total] = await prisma.$transaction([
      prisma.task.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      prisma.task.count({ where }),
    ]);
    return { data, total, page, pageSize };
  }

  async get(tenantId: string, id: string): Promise<unknown> {
    const t = await prisma.task.findFirst({ where: { tenantId, id } });
    if (!t) throw new NotFoundException(`Task ${id} not found`);
    return t;
  }

  async create(tenantId: string, dto: CreateTaskDto): Promise<unknown> {
    return prisma.task.create({ data: { tenantId, ...dto } });
  }

  async update(tenantId: string, id: string, dto: UpdateTaskDto): Promise<unknown> {
    await this.get(tenantId, id);
    return prisma.task.update({ where: { id }, data: dto as never });
  }

  /**
   * Delete a task. The Task model does not carry `deletedAt`, so this
   * is a hard delete (audit_logs retains the trail).
   */
  async softDelete(tenantId: string, id: string): Promise<{ deleted: true; id: string }> {
    await this.get(tenantId, id); // 404 if missing
    await prisma.task.delete({ where: { id } });
    return { deleted: true, id };
  }
}
