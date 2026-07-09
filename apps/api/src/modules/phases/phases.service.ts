import { Injectable, NotFoundException } from '@nestjs/common';
import { prisma } from '@logicalis/db';
import type { CreatePhaseDto, UpdatePhaseDto } from './dto/phase.dto.js';

@Injectable()
export class PhasesService {
  async listByProject(tenantId: string, projectId: string): Promise<unknown[]> {
    const data = await prisma.phase.findMany({
      where: { projectId, project: { tenantId } },
      orderBy: { order: 'asc' },
      include: { milestones: true },
    });
    return data;
  }

  async get(tenantId: string, id: string): Promise<unknown> {
    const phase = await prisma.phase.findFirst({
      where: { id, project: { tenantId } },
      include: { milestones: true },
    });
    if (!phase) throw new NotFoundException(`Phase ${id} not found`);
    return phase;
  }

  async create(_tenantId: string, dto: CreatePhaseDto): Promise<unknown> {
    return prisma.phase.create({ data: { ...dto, project: { connect: { id: dto.projectId } } } as never });
  }

  async update(tenantId: string, id: string, dto: UpdatePhaseDto): Promise<unknown> {
    await this.get(tenantId, id);
    return prisma.phase.update({ where: { id }, data: dto as never });
  }

  /**
   * Hard-delete a phase. Children (milestones, tasks) cascade via the FK
   * onDelete rules defined in the Prisma schema.
   */
  async hardDelete(tenantId: string, id: string): Promise<{ deleted: true; id: string }> {
    await this.get(tenantId, id); // 404 if missing
    await prisma.phase.delete({ where: { id } });
    return { deleted: true, id };
  }
}
