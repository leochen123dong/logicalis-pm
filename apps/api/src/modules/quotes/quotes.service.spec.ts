/**
 * QuotesService unit tests.
 */

import { Test, TestingModule } from '@nestjs/testing';
import { BadRequestException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { prisma } from '@logicalis/db';
import { QuotesService } from './quotes.service.js';

jest.mock('@logicalis/db', () => ({
  prisma: {
    quote: {
      findFirst: jest.fn(),
      findMany: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
      count: jest.fn(),
    },
    $transaction: jest.fn(),
  },
  runWithTenant: (_id: string, fn: () => unknown) => fn(),
}));

describe('QuotesService', () => {
  let service: QuotesService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [QuotesService],
    }).compile();
    service = module.get<QuotesService>(QuotesService);
    jest.clearAllMocks();
  });

  describe('get', () => {
    it('throws NotFoundException when missing', async () => {
      (prisma.quote.findFirst as jest.Mock).mockResolvedValue(null);
      await expect(service.get('t1', 'q1')).rejects.toThrow(NotFoundException);
    });

    it('returns the quote with line items and opportunity', async () => {
      const q = { id: 'q1', lineItems: [], opportunity: { id: 'o1' } };
      (prisma.quote.findFirst as jest.Mock).mockResolvedValue(q);
      const result = await service.get('t1', 'q1');
      expect(result).toEqual(q);
    });
  });

  describe('create', () => {
    it('persists tenantId, createdByUserId and inline line items', async () => {
      (prisma.quote.create as jest.Mock).mockResolvedValue({ id: 'q1' });
      await service.create('t1', 'u1', {
        opportunityId: 'o1',
        status: 'draft',
        totalCents: 0n,
        currency: 'CNY',
        lineItems: [
          { description: 'Item A', qty: 2, unitCostCents: 0n, unitPriceCents: 0n, vendorCostCents: 0n, sortOrder: 0 },
        ],
      } as never);
      const call = (prisma.quote.create as jest.Mock).mock.calls[0][0];
      expect(call.data.tenantId).toBe('t1');
      expect(call.data.createdByUserId).toBe('u1');
      expect(call.data.lineItems.create).toHaveLength(1);
      expect(call.data.lineItems.create[0].tenantId).toBe('t1');
    });
  });

  describe('softDelete', () => {
    it('throws when missing', async () => {
      (prisma.quote.findFirst as jest.Mock).mockResolvedValue(null);
      await expect(service.softDelete('t1', 'q1')).rejects.toThrow(NotFoundException);
      expect(prisma.quote.delete).not.toHaveBeenCalled();
    });

    it('deletes the quote when present', async () => {
      (prisma.quote.findFirst as jest.Mock).mockResolvedValue({ id: 'q1' });
      (prisma.quote.delete as jest.Mock).mockResolvedValue({ id: 'q1' });
      const result = await service.softDelete('t1', 'q1');
      expect(result).toEqual({ deleted: true, id: 'q1' });
      expect(prisma.quote.delete).toHaveBeenCalledWith({ where: { id: 'q1' } });
    });
  });

  describe('submitForApproval', () => {
    it('rejects if quote is not in draft', async () => {
      (prisma.quote.findFirst as jest.Mock).mockResolvedValue({ id: 'q1', status: 'sent' });
      await expect(service.submitForApproval('t1', 'q1')).rejects.toThrow(BadRequestException);
    });

    it('flips draft → pending_approval', async () => {
      (prisma.quote.findFirst as jest.Mock).mockResolvedValue({ id: 'q1', status: 'draft' });
      (prisma.quote.update as jest.Mock).mockResolvedValue({ id: 'q1', status: 'pending_approval' });
      const result = await service.submitForApproval('t1', 'q1');
      expect(prisma.quote.update).toHaveBeenCalledWith({
        where: { id: 'q1' },
        data: { status: 'pending_approval' },
      });
      expect(result).toEqual({ id: 'q1', status: 'pending_approval' });
    });
  });

  describe('approve', () => {
    it('throws ForbiddenException for non-admin callers', async () => {
      await expect(
        service.approve('t1', 'u1', false, 'q1', { decision: 'approve' } as never),
      ).rejects.toThrow(ForbiddenException);
      expect(prisma.quote.update).not.toHaveBeenCalled();
    });

    it('records approvedByUserId + approvedAt on approve', async () => {
      (prisma.quote.findFirst as jest.Mock).mockResolvedValue({ id: 'q1' });
      (prisma.quote.update as jest.Mock).mockResolvedValue({ id: 'q1', status: 'accepted' });
      await service.approve('t1', 'u-admin', true, 'q1', { decision: 'approve' } as never);
      const call = (prisma.quote.update as jest.Mock).mock.calls[0][0];
      expect(call.data.status).toBe('accepted');
      expect(call.data.approvedByUserId).toBe('u-admin');
      expect(call.data.approvedAt).toBeInstanceOf(Date);
    });

    it('flips status to rejected when decision is reject', async () => {
      (prisma.quote.findFirst as jest.Mock).mockResolvedValue({ id: 'q1' });
      (prisma.quote.update as jest.Mock).mockResolvedValue({ id: 'q1', status: 'rejected' });
      await service.approve('t1', 'u-admin', true, 'q1', { decision: 'reject' } as never);
      const call = (prisma.quote.update as jest.Mock).mock.calls[0][0];
      expect(call.data.status).toBe('rejected');
    });
  });

  describe('list', () => {
    it('passes filters + pagination to prisma', async () => {
      (prisma.quote.findMany as jest.Mock).mockResolvedValue([{ id: 'q1' }]);
      (prisma.quote.count as jest.Mock).mockResolvedValue(1);
      (prisma.$transaction as jest.Mock).mockResolvedValue([[{ id: 'q1' }], 1]);
      const result = await service.list('t1', {
        opportunityId: 'o1',
        status: 'draft',
        page: 1,
        pageSize: 20,
      } as never);
      expect(result).toEqual({ data: [{ id: 'q1' }], total: 1, page: 1, pageSize: 20 });
      expect(prisma.quote.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ tenantId: 't1', opportunityId: 'o1', status: 'draft' }),
          skip: 0,
          take: 20,
        }),
      );
    });
  });
});