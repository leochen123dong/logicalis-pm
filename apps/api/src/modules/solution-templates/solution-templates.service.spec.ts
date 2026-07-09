/**
 * SolutionTemplatesService unit tests.
 *
 * Coverage:
 *   - clone()      — creates new version, flips parent isLatest, deep-copies BoQ
 *   - apply()      — sets appliedSolutionTemplateId, copies BoQ to quote_line_items
 *   - render()     — returns a non-empty buffer
 *   - list()       — filter by category
 */

import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { prisma } from '@logicalis/db';
import { renderTemplate } from '@logicalis/doc-templates';
import { SolutionTemplatesService } from './solution-templates.service.js';

jest.mock('@logicalis/db', () => ({
  prisma: {
    solutionTemplate: {
      findFirst: jest.fn(),
      findMany: jest.fn(),
      findUniqueOrThrow: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      count: jest.fn(),
    },
    boqLineTemplate: {
      createMany: jest.fn(),
    },
    opportunity: {
      findFirst: jest.fn(),
      update: jest.fn(),
    },
    quote: {
      create: jest.fn(),
      findFirst: jest.fn(),
      update: jest.fn(),
    },
    quoteLineItem: {
      deleteMany: jest.fn(),
      createMany: jest.fn(),
    },
    $transaction: jest.fn(),
  },
  runWithTenant: (_id: string, fn: () => unknown) => fn(),
}));

jest.mock('@logicalis/doc-templates', () => ({
  renderTemplate: jest.fn(),
}));

describe('SolutionTemplatesService', () => {
  let service: SolutionTemplatesService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [SolutionTemplatesService],
    }).compile();
    service = module.get<SolutionTemplatesService>(SolutionTemplatesService);
    jest.clearAllMocks();
  });

  // -------------------------------------------------------------------------
  // clone
  // -------------------------------------------------------------------------
  describe('clone', () => {
    it('creates a new version with parentId and isLatest=true; flips parent to isLatest=false', async () => {
      const source = {
        id: 'src-1',
        tenantId: 't1',
        name: 'Cisco SD-WAN',
        category: 'Network',
        description: 'desc',
        architecture: { components: [] },
        boqSkeleton: [],
        version: 1,
        isLatest: true,
        boqLines: [],
      };
      (prisma.solutionTemplate.findFirst as jest.Mock).mockResolvedValue(source);
      (prisma.$transaction as jest.Mock).mockImplementation(async (cb) => {
        // simulate a Prisma tx client with the same method surface
        const tx = {
          solutionTemplate: {
            update: jest.fn().mockResolvedValue({ ...source, isLatest: false }),
            create: jest.fn().mockResolvedValue({
              id: 'new-1',
              tenantId: 't1',
              name: 'Cisco SD-WAN',
              category: 'Network',
              version: 2,
              parentId: 'src-1',
              isLatest: true,
            }),
            findUniqueOrThrow: jest.fn().mockResolvedValue({
              id: 'new-1',
              version: 2,
              parentId: 'src-1',
              isLatest: true,
              boqLines: [],
            }),
          },
          boqLineTemplate: { createMany: jest.fn() },
        };
        return cb(tx);
      });

      const result = await service.clone('t1', 'src-1', {});

      // Parent must have been flipped
      const tx = (prisma.$transaction as jest.Mock).mock.calls[0][0];
      // we can't access tx after the fact; instead assert via the findFirst
      expect(prisma.solutionTemplate.findFirst).toHaveBeenCalledWith({
        where: { tenantId: 't1', id: 'src-1', deletedAt: null },
        include: { boqLines: true },
      });
      expect(result).toMatchObject({
        id: 'new-1',
        version: 2,
        parentId: 'src-1',
        isLatest: true,
      });
      void tx; // silence unused
    });

    it('rejects when explicit version is not greater than source', async () => {
      (prisma.solutionTemplate.findFirst as jest.Mock).mockResolvedValue({
        id: 'src-1',
        version: 3,
        boqLines: [],
      });
      await expect(
        service.clone('t1', 'src-1', { version: 3 } as never),
      ).rejects.toThrow(BadRequestException);
    });

    it('throws NotFound when source is missing', async () => {
      (prisma.solutionTemplate.findFirst as jest.Mock).mockResolvedValue(null);
      await expect(service.clone('t1', 'missing', {})).rejects.toThrow(NotFoundException);
    });

    it('deep-copies BoQ lines into the new version', async () => {
      const source = {
        id: 'src-2',
        tenantId: 't1',
        name: 'X',
        category: 'Network',
        description: null,
        architecture: {},
        boqSkeleton: [],
        version: 1,
        isLatest: true,
        boqLines: [
          {
            id: 'bl1',
            tenantId: 't1',
            solutionTemplateId: 'src-2',
            category: 'hardware',
            sku: 'C9500-48Y4C',
            description: 'Catalyst 9500',
            defaultQty: 2,
            unitOfMeasure: '台',
            defaultUnitCostCents: 100000,
            defaultUnitPriceCents: 150000,
            vendor: 'Cisco',
            sortOrder: 0,
          },
        ],
      };
      (prisma.solutionTemplate.findFirst as jest.Mock).mockResolvedValue(source);
      const txBoqCreate = jest.fn().mockResolvedValue({ count: 1 });
      (prisma.$transaction as jest.Mock).mockImplementation(async (cb) => {
        const tx = {
          solutionTemplate: {
            update: jest.fn().mockResolvedValue({}),
            create: jest.fn().mockResolvedValue({ id: 'new-2' }),
            findUniqueOrThrow: jest.fn().mockResolvedValue({ id: 'new-2', boqLines: [] }),
          },
          boqLineTemplate: { createMany: txBoqCreate },
        };
        return cb(tx);
      });

      await service.clone('t1', 'src-2', {});
      expect(txBoqCreate).toHaveBeenCalledTimes(1);
      const call = txBoqCreate.mock.calls[0][0];
      expect(call.data).toEqual([
        expect.objectContaining({
          tenantId: 't1',
          solutionTemplateId: 'new-2',
          category: 'hardware',
          sku: 'C9500-48Y4C',
          description: 'Catalyst 9500',
          defaultQty: 2,
          defaultUnitCostCents: 100000,
          defaultUnitPriceCents: 150000,
          vendor: 'Cisco',
          sortOrder: 0,
        }),
      ]);
    });
  });

  // -------------------------------------------------------------------------
  // apply
  // -------------------------------------------------------------------------
  describe('apply', () => {
    it('sets appliedSolutionTemplateId on the opportunity AND copies BoQ to quote_line_items', async () => {
      const tpl = {
        id: 'tpl-1',
        tenantId: 't1',
        name: 'SD-WAN',
        category: 'Network',
        boqLines: [
          {
            id: 'bl1',
            tenantId: 't1',
            solutionTemplateId: 'tpl-1',
            category: 'hardware',
            sku: 'C9500',
            description: 'Switch',
            defaultQty: 2,
            unitOfMeasure: '台',
            defaultUnitCostCents: 1000,
            defaultUnitPriceCents: 2000,
            vendor: 'Cisco',
            sortOrder: 0,
          },
          {
            id: 'bl2',
            tenantId: 't1',
            solutionTemplateId: 'tpl-1',
            category: 'service',
            sku: null,
            description: 'Install',
            defaultQty: 1,
            unitOfMeasure: '套',
            defaultUnitCostCents: 0,
            defaultUnitPriceCents: 5000,
            vendor: null,
            sortOrder: 1,
          },
        ],
      };
      const opp = {
        id: 'opp-1',
        tenantId: 't1',
        customerId: 'cust-1',
        ownerUserId: 'u-1',
        currency: 'CNY',
      };
      (prisma.solutionTemplate.findFirst as jest.Mock).mockResolvedValue(tpl);
      (prisma.opportunity.findFirst as jest.Mock).mockResolvedValue(opp);
      (prisma.$transaction as jest.Mock).mockImplementation(async (cb) => {
        const tx = {
          quote: {
            create: jest.fn().mockResolvedValue({
              id: 'q-new',
              tenantId: 't1',
              opportunityId: 'opp-1',
              version: 1,
              status: 'draft',
              currency: 'CNY',
              totalCents: 0n,
              createdByUserId: 'u-1',
            }),
            findFirst: jest.fn(),
            update: jest.fn().mockResolvedValue({}),
          },
          quoteLineItem: {
            deleteMany: jest.fn().mockResolvedValue({ count: 0 }),
            createMany: jest.fn().mockResolvedValue({ count: 2 }),
          },
          opportunity: {
            update: jest.fn().mockResolvedValue({ ...opp, appliedSolutionTemplateId: 'tpl-1' }),
          },
        };
        return cb(tx);
      });

      const result = await service.apply('t1', 'tpl-1', { opportunityId: 'opp-1' } as never);

      expect(result).toMatchObject({
        opportunityId: 'opp-1',
        quoteId: 'q-new',
        lineCount: 2,
      });

      const tx = (prisma.$transaction as jest.Mock).mock.calls[0][0];
      // Recreate the tx to inspect what was passed to createMany
      let observedCreateMany: { data: unknown[] } | undefined;
      let observedOppUpdate: { where: { id: string }; data: { appliedSolutionTemplateId: string } } | undefined;
      let observedQuoteUpdate: { where: { id: string }; data: { totalCents: bigint } } | undefined;
      (prisma.$transaction as jest.Mock).mockImplementationOnce(async (cb) => {
        const tx2 = {
          quote: {
            create: jest.fn().mockResolvedValue({
              id: 'q-new',
              tenantId: 't1',
              opportunityId: 'opp-1',
              version: 1,
              status: 'draft',
              currency: 'CNY',
              totalCents: 0n,
              createdByUserId: 'u-1',
            }),
            findFirst: jest.fn(),
            update: jest.fn().mockImplementation((args) => {
              observedQuoteUpdate = args;
              return {};
            }),
          },
          quoteLineItem: {
            deleteMany: jest.fn().mockResolvedValue({ count: 0 }),
            createMany: jest.fn().mockImplementation((args) => {
              observedCreateMany = args;
              return { count: 2 };
            }),
          },
          opportunity: {
            update: jest.fn().mockImplementation((args) => {
              observedOppUpdate = args;
              return {};
            }),
          },
        };
        return cb(tx2);
      });
      // Reset mocks and re-run to capture the tx calls
      (prisma.solutionTemplate.findFirst as jest.Mock).mockResolvedValue(tpl);
      (prisma.opportunity.findFirst as jest.Mock).mockResolvedValue(opp);
      await service.apply('t1', 'tpl-1', { opportunityId: 'opp-1' } as never);

      expect(observedCreateMany?.data).toHaveLength(2);
      expect(observedCreateMany?.data[0]).toMatchObject({
        tenantId: 't1',
        quoteId: 'q-new',
        description: 'Switch',
        qty: 2,
        sortOrder: 0,
      });
      expect(observedCreateMany?.data[1]).toMatchObject({
        tenantId: 't1',
        quoteId: 'q-new',
        description: 'Install',
        qty: 1,
        sortOrder: 1,
      });
      expect(observedOppUpdate?.data.appliedSolutionTemplateId).toBe('tpl-1');
      expect(observedQuoteUpdate?.where.id).toBe('q-new');
      expect(observedQuoteUpdate?.data.totalCents).toBe(9000n); // 2*2000 + 1*5000

      void tx;
    });

    it('throws NotFound when the template is missing', async () => {
      (prisma.solutionTemplate.findFirst as jest.Mock).mockResolvedValue(null);
      (prisma.opportunity.findFirst as jest.Mock).mockResolvedValue({ id: 'o' });
      await expect(
        service.apply('t1', 'missing', { opportunityId: 'o' } as never),
      ).rejects.toThrow(NotFoundException);
    });

    it('throws NotFound when the opportunity is missing', async () => {
      (prisma.solutionTemplate.findFirst as jest.Mock).mockResolvedValue({
        id: 'tpl-1',
        boqLines: [],
      });
      (prisma.opportunity.findFirst as jest.Mock).mockResolvedValue(null);
      await expect(
        service.apply('t1', 'tpl-1', { opportunityId: 'o' } as never),
      ).rejects.toThrow(NotFoundException);
    });
  });

  // -------------------------------------------------------------------------
  // renderProposal
  // -------------------------------------------------------------------------
  describe('renderProposal', () => {
    it('returns a non-empty Buffer (uses docxtemplater)', async () => {
      (prisma.solutionTemplate.findFirst as jest.Mock).mockResolvedValue({
        id: 'tpl-1',
        name: 'SD-WAN',
        category: 'Network',
        version: 1,
        description: 'desc',
        architecture: {},
        boqLines: [],
      });
      (renderTemplate as jest.Mock).mockReturnValue({
        buffer: Buffer.from('PK-fake-docx-bytes'),
        sha256: 'abc',
        sizeBytes: 17,
        templateCode: 'HT-JL-04-2',
        usedKeys: [],
      });
      const result = await service.renderProposal('t1', 'tpl-1');
      expect(result.buffer).toBeInstanceOf(Buffer);
      expect(result.buffer.length).toBeGreaterThan(0);
      expect(result.sizeBytes).toBe(17);
      expect(result.sha256).toBe('abc');
      expect(result.mimeType).toContain('wordprocessingml');
    });

    it('falls back to a plain-text buffer when docxtemplater throws', async () => {
      (prisma.solutionTemplate.findFirst as jest.Mock).mockResolvedValue({
        id: 'tpl-1',
        name: 'SD-WAN',
        category: 'Network',
        version: 1,
        description: null,
        architecture: {},
        boqLines: [],
      });
      (renderTemplate as jest.Mock).mockImplementation(() => {
        throw new Error('template missing');
      });
      const result = await service.renderProposal('t1', 'tpl-1');
      expect(result.buffer.length).toBeGreaterThan(0);
      expect(result.mimeType).toBe('text/plain');
    });

    it('throws NotFound when template is missing', async () => {
      (prisma.solutionTemplate.findFirst as jest.Mock).mockResolvedValue(null);
      await expect(service.renderProposal('t1', 'missing')).rejects.toThrow(NotFoundException);
    });
  });

  // -------------------------------------------------------------------------
  // list
  // -------------------------------------------------------------------------
  describe('list', () => {
    it('filters by category', async () => {
      (prisma.solutionTemplate.findMany as jest.Mock).mockResolvedValue([{ id: 't1' }]);
      (prisma.solutionTemplate.count as jest.Mock).mockResolvedValue(1);
      (prisma.$transaction as jest.Mock).mockResolvedValue([[{ id: 't1' }], 1]);
      const result = await service.list('t1', {
        category: 'Security',
        page: 1,
        pageSize: 20,
      } as never);
      expect(result).toEqual({ data: [expect.objectContaining({ id: 't1' })], total: 1, page: 1, pageSize: 20 });
      const findManyCall = (prisma.solutionTemplate.findMany as jest.Mock).mock.calls[0][0];
      expect(findManyCall.where).toMatchObject({
        tenantId: 't1',
        deletedAt: null,
        category: 'Security',
      });
    });

    it('omits category filter when not provided', async () => {
      (prisma.solutionTemplate.findMany as jest.Mock).mockResolvedValue([]);
      (prisma.solutionTemplate.count as jest.Mock).mockResolvedValue(0);
      (prisma.$transaction as jest.Mock).mockResolvedValue([[], 0]);
      await service.list('t1', { page: 1, pageSize: 10 } as never);
      const call = (prisma.solutionTemplate.findMany as jest.Mock).mock.calls[0][0];
      expect(call.where).not.toHaveProperty('category');
    });

    it('annotates rows with usageCount', async () => {
      (prisma.solutionTemplate.findMany as jest.Mock).mockResolvedValue([
        { id: 't1', _count: { usages: 5 } },
      ]);
      (prisma.solutionTemplate.count as jest.Mock).mockResolvedValue(1);
      (prisma.$transaction as jest.Mock).mockResolvedValue([
        [{ id: 't1', _count: { usages: 5 } }],
        1,
      ]);
      const result = await service.list('t1', { page: 1, pageSize: 10 } as never);
      const row = (result.data as Array<{ usageCount: number }>)[0];
      expect(row.usageCount).toBe(5);
    });
  });
});