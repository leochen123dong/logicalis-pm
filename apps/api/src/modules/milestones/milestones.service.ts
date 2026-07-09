import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { prisma } from '@logicalis/db';
import type {
  CompleteMilestoneDto,
  CreateMilestoneDto,
  UpdateMilestoneDto,
} from './dto/milestone.dto.js';

@Injectable()
export class MilestonesService {
  async listByProject(tenantId: string, projectId: string): Promise<unknown[]> {
    return prisma.milestone.findMany({
      where: { tenantId, projectId },
      orderBy: { dueDate: 'asc' },
      include: { phase: true },
    });
  }

  async get(tenantId: string, id: string): Promise<unknown> {
    const m = await prisma.milestone.findFirst({
      where: { tenantId, id },
      include: { phase: true, project: true },
    });
    if (!m) throw new NotFoundException(`Milestone ${id} not found`);
    return m;
  }

  async create(tenantId: string, dto: CreateMilestoneDto): Promise<unknown> {
    return prisma.milestone.create({ data: { tenantId, ...dto } });
  }

  async update(tenantId: string, id: string, dto: UpdateMilestoneDto): Promise<unknown> {
    await this.get(tenantId, id);
    return prisma.milestone.update({ where: { id }, data: dto });
  }

  /**
   * Soft-delete a milestone. The Milestone model does not carry a
   * `deletedAt` column in the current schema, so we hard-delete and
   * rely on the audit_logs trail for history.
   */
  async softDelete(
    tenantId: string,
    id: string,
  ): Promise<{ deleted: true; id: string }> {
    await this.get(tenantId, id); // 404 if missing
    await prisma.milestone.delete({ where: { id } });
    return { deleted: true, id };
  }

  /**
   * Mark a milestone as completed — but only when every required
   * artifact (Document.status=approved) is present. This is the heart
   * of the G1–G8 gate logic.
   */
  async complete(
    tenantId: string,
    id: string,
    _dto: CompleteMilestoneDto,
  ): Promise<unknown> {
    const m = (await this.get(tenantId, id)) as {
      id: string;
      requiredArtifacts: Array<{ templateCode: string }>;
      status: string;
    };

    if (m.status === 'completed') {
      throw new BadRequestException('Milestone already completed');
    }

    const approved = await prisma.document.findMany({
      where: { tenantId, milestoneId: id, status: 'approved' },
      select: { templateCode: true },
    });
    const approvedCodes = new Set(approved.map((d) => d.templateCode));
    const missing = (m.requiredArtifacts ?? []).filter((a) => !approvedCodes.has(a.templateCode));
    if (missing.length > 0) {
      throw new BadRequestException(
        `Missing approved artifacts: ${missing.map((a) => a.templateCode).join(', ')}`,
      );
    }

    return prisma.milestone.update({
      where: { id: m.id },
      data: { status: 'completed', completedAt: new Date() },
    });
  }
}