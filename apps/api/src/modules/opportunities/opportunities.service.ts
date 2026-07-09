import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { prisma } from '@logicalis/db';
import type {
  CreateOpportunityDto,
  ListOpportunitiesQuery,
  OpportunityStage,
  TransitionStageDto,
  UpdateOpportunityDto,
} from './dto/opportunity.dto.js';
import type { PaginatedResult } from '../../common/dto/pagination.dto.js';
import { G1HandoffService } from '../../workflows/g1-handoff.service.js';

const ALLOWED_TRANSITIONS: Record<OpportunityStage, OpportunityStage[]> = {
  lead: ['qualified', 'lost'],
  qualified: ['proposal', 'lost'],
  proposal: ['negotiation', 'lost'],
  negotiation: ['won', 'lost'],
  won: [],
  lost: [],
};

@Injectable()
export class OpportunitiesService {
  constructor(private readonly g1: G1HandoffService) {}

  async list(
    tenantId: string,
    query: ListOpportunitiesQuery,
  ): Promise<PaginatedResult<unknown>> {
    const { stage, customerId, q, page, pageSize } = query;
    const where = {
      tenantId,
      deletedAt: null,
      ...(stage ? { stage } : {}),
      ...(customerId ? { customerId } : {}),
      ...(q ? { name: { contains: q, mode: 'insensitive' as const } } : {}),
    };
    const [data, total] = await prisma.$transaction([
      prisma.opportunity.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      prisma.opportunity.count({ where }),
    ]);
    return { data, total, page, pageSize };
  }

  async get(tenantId: string, id: string): Promise<unknown> {
    const opp = await prisma.opportunity.findFirst({
      where: { tenantId, id, deletedAt: null },
      include: { customer: true, quotes: true },
    });
    if (!opp) throw new NotFoundException(`Opportunity ${id} not found`);
    return opp;
  }

  async create(tenantId: string, dto: CreateOpportunityDto): Promise<unknown> {
    return prisma.opportunity.create({
      data: { tenantId, ...dto },
    });
  }

  async update(tenantId: string, id: string, dto: UpdateOpportunityDto): Promise<unknown> {
    await this.get(tenantId, id);
    return prisma.opportunity.update({ where: { id }, data: dto });
  }

  async softDelete(tenantId: string, id: string): Promise<{ deleted: true; id: string }> {
    await this.get(tenantId, id); // 404 if missing
    await prisma.opportunity.update({
      where: { id },
      data: { deletedAt: new Date() },
    });
    return { deleted: true, id };
  }

  async transitionStage(
    tenantId: string,
    id: string,
    dto: TransitionStageDto,
  ): Promise<unknown> {
    const opp = (await this.get(tenantId, id)) as { stage: OpportunityStage; id: string };
    const allowed = ALLOWED_TRANSITIONS[opp.stage] ?? [];
    if (!allowed.includes(dto.stage)) {
      throw new BadRequestException(
        `Cannot transition ${opp.stage} → ${dto.stage}`,
      );
    }
    const updated = await prisma.opportunity.update({
      where: { id: opp.id },
      data: { stage: dto.stage },
    });

    // When an opportunity is WON, kick off the G1 handoff workflow.
    if (dto.stage === 'won') {
      await this.g1.onOpportunityWon(opp.id, tenantId);
    }

    return updated;
  }
}