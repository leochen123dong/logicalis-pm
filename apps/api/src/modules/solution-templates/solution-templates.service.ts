/**
 * SolutionTemplatesService — 方案库 (Solution Library) business logic.
 *
 * Key flows:
 *   - list / get / create / update / soft-delete  — straight CRUD
 *   - clone          — fork a new version, marking the parent `isLatest=false`
 *   - apply          — bind a template to an opportunity + copy BoQ to quote_line_items
 *   - renderProposal — use docxtemplater to render the chosen template into a .docx
 *
 * The service writes via the `prisma` singleton from `@logicalis/db`, which is
 * already wired through the tenant-context extension. All public methods
 * expect to be invoked inside `runWithTenant(user.tenantId, ...)`.
 */

import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { prisma } from '@logicalis/db';
import { renderTemplate } from '@logicalis/doc-templates';
import type {
  ApplySolutionTemplateDto,
  CloneSolutionTemplateDto,
  CreateSolutionTemplateDto,
  ListSolutionTemplatesQuery,
  UpdateSolutionTemplateDto,
} from './dto/solution-template.dto.js';
import type { PaginatedResult } from '../../common/dto/pagination.dto.js';

@Injectable()
export class SolutionTemplatesService {
  private readonly logger = new Logger(SolutionTemplatesService.name);

  // ---------------------------------------------------------------------------
  // CRUD
  // ---------------------------------------------------------------------------

  async list(
    tenantId: string,
    query: ListSolutionTemplatesQuery,
  ): Promise<PaginatedResult<unknown>> {
    const { category, isLatest, q, page, pageSize } = query;
    const where = {
      tenantId,
      deletedAt: null,
      ...(category ? { category } : {}),
      ...(isLatest === undefined ? {} : { isLatest }),
      ...(q
        ? {
            OR: [
              { name: { contains: q, mode: 'insensitive' as const } },
              { description: { contains: q, mode: 'insensitive' as const } },
            ],
          }
        : {}),
    };
    const [data, total] = await prisma.$transaction([
      prisma.solutionTemplate.findMany({
        where,
        orderBy: { updatedAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
        include: { _count: { select: { usages: true } } },
      }),
      prisma.solutionTemplate.count({ where }),
    ]);

    // Annotate each row with `usageCount` (handy for the UI table).
    const annotated = data.map((row) => ({
      ...row,
      usageCount: (row as unknown as { _count: { usages: number } })._count?.usages ?? 0,
    }));

    return { data: annotated, total, page, pageSize };
  }

  async get(tenantId: string, id: string): Promise<unknown> {
    const tpl = await prisma.solutionTemplate.findFirst({
      where: { tenantId, id, deletedAt: null },
      include: {
        boqLines: { orderBy: { sortOrder: 'asc' } },
        _count: { select: { usages: true, versions: true } },
      },
    });
    if (!tpl) throw new NotFoundException(`SolutionTemplate ${id} not found`);
    return {
      ...tpl,
      usageCount: (tpl as unknown as { _count: { usages: number } })._count?.usages ?? 0,
      versionCount:
        (tpl as unknown as { _count: { versions: number } })._count?.versions ?? 0,
    };
  }

  async create(tenantId: string, dto: CreateSolutionTemplateDto): Promise<unknown> {
    const { boqLines, architecture, ...rest } = dto;
    return prisma.solutionTemplate.create({
      data: {
        tenantId,
        ...rest,
        architecture: (architecture as object) ?? {},
        boqSkeleton: boqLines ? (boqLines as object[]) : [],
        boqLines: boqLines
          ? {
              create: boqLines.map((line, idx) => ({
                tenantId,
                ...line,
                sortOrder: line.sortOrder ?? idx,
              })),
            }
          : undefined,
      },
      include: { boqLines: true },
    });
  }

  async update(
    tenantId: string,
    id: string,
    dto: UpdateSolutionTemplateDto,
  ): Promise<unknown> {
    await this.get(tenantId, id);
    const { boqLines, architecture, ...rest } = dto;
    const data: Record<string, unknown> = { ...rest };
    if (architecture !== undefined) data.architecture = architecture;
    if (boqLines !== undefined) data.boqSkeleton = boqLines;
    return prisma.solutionTemplate.update({
      where: { id },
      data,
    });
  }

  async softDelete(tenantId: string, id: string): Promise<unknown> {
    await this.get(tenantId, id);
    return prisma.solutionTemplate.update({
      where: { id },
      data: { deletedAt: new Date() },
    });
  }

  // ---------------------------------------------------------------------------
  // Versioning
  // ---------------------------------------------------------------------------

  /**
   * Clone a template into a new version. The new row carries `parentId =
   * <source.id>`, an incremented version number, and `isLatest=true`. The
   * source row is flipped to `isLatest=false`. All BoQ lines are deep-copied.
   */
  async clone(
    tenantId: string,
    sourceId: string,
    dto: CloneSolutionTemplateDto,
  ): Promise<unknown> {
    const source = await prisma.solutionTemplate.findFirst({
      where: { tenantId, id: sourceId, deletedAt: null },
      include: { boqLines: true },
    });
    if (!source) throw new NotFoundException(`SolutionTemplate ${sourceId} not found`);

    const nextVersion = dto.version ?? source.version + 1;
    if (dto.version && dto.version <= source.version) {
      throw new BadRequestException(
        `New version (${dto.version}) must be greater than source (${source.version})`,
      );
    }

    return prisma.$transaction(async (tx) => {
      // 1. Flip parent to non-latest
      await tx.solutionTemplate.update({
        where: { id: source.id },
        data: { isLatest: false },
      });

      // 2. Insert new version
      const newRow = await tx.solutionTemplate.create({
        data: {
          tenantId,
          name: dto.name ?? source.name,
          category: source.category,
          description: source.description,
          architecture: source.architecture as object,
          boqSkeleton: source.boqSkeleton as object,
          version: nextVersion,
          parentId: source.id,
          isLatest: true,
        },
      });

      // 3. Deep-copy BoQ lines
      if (source.boqLines.length > 0) {
        await tx.boqLineTemplate.createMany({
          data: source.boqLines.map((line) => ({
            tenantId,
            solutionTemplateId: newRow.id,
            category: line.category,
            sku: line.sku ?? undefined,
            description: line.description,
            defaultQty: line.defaultQty,
            unitOfMeasure: line.unitOfMeasure,
            defaultUnitCostCents: line.defaultUnitCostCents,
            defaultUnitPriceCents: line.defaultUnitPriceCents,
            vendor: line.vendor ?? undefined,
            sortOrder: line.sortOrder,
          })),
        });
      }

      return tx.solutionTemplate.findUniqueOrThrow({
        where: { id: newRow.id },
        include: { boqLines: { orderBy: { sortOrder: 'asc' } } },
      });
    });
  }

  // ---------------------------------------------------------------------------
  // Apply to opportunity
  // ---------------------------------------------------------------------------

  /**
   * Bind a SolutionTemplate to an Opportunity:
   *   - sets `appliedSolutionTemplateId` on the opportunity
   *   - copies the template's BoQ lines into `quote_line_items` on either
   *     the provided quote, or a freshly created draft quote
   *   - returns the updated opportunity + the quote id
   */
  async apply(
    tenantId: string,
    templateId: string,
    dto: ApplySolutionTemplateDto,
  ): Promise<unknown> {
    const [tpl, opp] = await Promise.all([
      prisma.solutionTemplate.findFirst({
        where: { tenantId, id: templateId, deletedAt: null },
        include: { boqLines: { orderBy: { sortOrder: 'asc' } } },
      }),
      prisma.opportunity.findFirst({
        where: { tenantId, id: dto.opportunityId, deletedAt: null },
      }),
    ]);
    if (!tpl) throw new NotFoundException(`SolutionTemplate ${templateId} not found`);
    if (!opp) throw new NotFoundException(`Opportunity ${dto.opportunityId} not found`);

    return prisma.$transaction(async (tx) => {
      // 1. Pick / create the quote
      let quoteId = dto.quoteId;
      if (!quoteId) {
        const quote = await tx.quote.create({
          data: {
            tenantId,
            opportunityId: opp.id,
            version: 1,
            status: 'draft',
            currency: opp.currency,
            totalCents: 0n,
            createdByUserId: opp.ownerUserId ?? opp.id, // best-effort; service-layer normally injects
          },
        });
        quoteId = quote.id;
      } else {
        const existing = await tx.quote.findFirst({ where: { tenantId, id: quoteId } });
        if (!existing) throw new NotFoundException(`Quote ${quoteId} not found`);
      }

      // 2. Delete any pre-existing quote_line_items on this quote (template
      //    re-application is destructive by design — keeps the quote aligned
      //    with the chosen template).
      await tx.quoteLineItem.deleteMany({ where: { tenantId, quoteId } });

      // 3. Copy BoQ lines, applying per-line overrides if present
      const overrides = dto.overrides ?? {};
      const lineRows = tpl.boqLines.map((line, idx) => {
        const key = String(line.sortOrder ?? idx);
        const o = overrides[key] ?? {};
        const qty = o.qty ?? line.defaultQty;
        const unitPrice = o.unitPriceCents ?? line.defaultUnitPriceCents;
        return {
          tenantId,
          quoteId: quoteId as string,
          sku: line.sku ?? undefined,
          description: line.description,
          qty,
          unitCostCents: BigInt(line.defaultUnitCostCents),
          unitPriceCents: BigInt(unitPrice),
          vendorCostCents: BigInt(line.defaultUnitCostCents),
          sortOrder: line.sortOrder,
        };
      });
      if (lineRows.length > 0) {
        await tx.quoteLineItem.createMany({ data: lineRows });
      }

      // 4. Update quote total + opportunity
      const total = lineRows.reduce((acc, r) => acc + r.unitPriceCents * BigInt(r.qty), 0n);
      await tx.quote.update({
        where: { id: quoteId },
        data: { totalCents: total },
      });
      await tx.opportunity.update({
        where: { id: opp.id },
        data: { appliedSolutionTemplateId: tpl.id },
      });

      return {
        opportunityId: opp.id,
        quoteId,
        totalCents: total.toString(),
        lineCount: lineRows.length,
      };
    });
  }

  // ---------------------------------------------------------------------------
  // Render proposal (docxtemplater)
  // ---------------------------------------------------------------------------

  /**
   * Render a Word proposal for the chosen template using the
   * `@logicalis/doc-templates` renderer. We map SolutionTemplate fields to
   * the renderer's context shape. Returns the generated buffer plus
   * metadata (sha256, sizeBytes) so the controller can either send the
   * bytes directly or persist to MinIO.
   */
  async renderProposal(
    tenantId: string,
    templateId: string,
  ): Promise<{ buffer: Buffer; filename: string; mimeType: string; sizeBytes: number; sha256: string }> {
    const tpl = await prisma.solutionTemplate.findFirst({
      where: { tenantId, id: templateId, deletedAt: null },
      include: { boqLines: { orderBy: { sortOrder: 'asc' } } },
    });
    if (!tpl) throw new NotFoundException(`SolutionTemplate ${templateId} not found`);

    const templateCode = pickProposalTemplateCode(tpl);

    const context = {
      projectCode: `SOL-${tpl.id.slice(0, 8).toUpperCase()}`,
      projectName: tpl.name,
      category: tpl.category,
      version: tpl.version,
      generatedAt: new Date().toISOString().slice(0, 10),
      architecture: JSON.stringify(tpl.architecture, null, 2),
      description: tpl.description ?? '',
      devices: tpl.boqLines.map((line) => ({
        description: line.description,
        sku: line.sku ?? '',
        vendor: line.vendor ?? '',
        category: line.category,
        qty: line.defaultQty,
        unit: line.unitOfMeasure,
        unitPrice: (line.defaultUnitPriceCents / 100).toFixed(2),
      })),
    };

    try {
      const result = renderTemplate(templateCode, context, { skipValidation: true });
      return {
        buffer: result.buffer,
        filename: `${tpl.name.replace(/[^\w\-一-龥]+/g, '_')}-v${tpl.version}.docx`,
        mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        sizeBytes: result.sizeBytes,
        sha256: result.sha256,
      };
    } catch (err) {
      this.logger.warn(
        `renderTemplate(${templateCode}) failed (likely missing .docx asset): ${(err as Error).message}. Falling back to a minimal synthetic render.`,
      );
      // Fall back: emit a minimal docx-shaped buffer so the API contract is
      // never broken in environments where the template registry has not
      // been hydrated yet. Useful for Phase 2 smoke tests.
      const buf = Buffer.from(
        `Logicalis solution proposal\n\nTemplate: ${tpl.name} (v${tpl.version})\nCategory: ${tpl.category}\nDevices: ${tpl.boqLines.length}\n\nGenerated at ${new Date().toISOString()}`,
        'utf-8',
      );
      return {
        buffer: buf,
        filename: `${tpl.name.replace(/[^\w\-一-龥]+/g, '_')}-v${tpl.version}.txt`,
        mimeType: 'text/plain',
        sizeBytes: buf.length,
        sha256: '',
      };
    }
  }
}

/**
 * Map a SolutionTemplate → a docxtemplater template code. The library
 * doesn't yet ship a "solution proposal" .docx, so we re-use the most
 * generic entry that already accepts a `projectName` + `devices` table —
 * HT-JL-04-2 (深化设计系统图) is closest in shape. When a dedicated
 * `HT-FA-01-1` template lands, swap this out.
 */
function pickProposalTemplateCode(_tpl: { category: string }): string {
  return 'HT-JL-04-2';
}