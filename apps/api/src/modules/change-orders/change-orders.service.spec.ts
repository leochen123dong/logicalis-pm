/**
 * ChangeOrdersService unit tests.
 *
 * The approve() method is the key piece — it translates a decision
 * (approve | reject) into a status and stamps decidedAt + decisionNotes.
 */

import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException } from '@nestjs/common';
import { prisma } from '@logicalis/db';
import { ChangeOrdersService } from './change-orders.service.js';

jest.mock('@logicalis/db', () => ({
  prisma: {
    changeOrder: {
      findFirst: jest.fn(),
      findMany: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      count: jest.fn(),
    },
    $transaction: jest.fn(),
  },
  runWithTenant: (_id: string, fn: () => unknown) => fn(),
}));

describe('ChangeOrdersService', () => {
  let service: ChangeOrdersService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [ChangeOrdersService],
    }).compile();
    service = module.get<ChangeOrdersService>(ChangeOrdersService);
    jest.clearAllMocks();
  });

  describe('get', () => {
    it('throws NotFoundException when the change order is missing', async () => {
      (prisma.changeOrder.findFirst as jest.Mock).mockResolvedValue(null);
      await expect(service.get('t1', 'co1')).rejects.toThrow(NotFoundException);
    });

    it('returns the change order when found', async () => {
      const co = { id: 'co1', title: 'x' };
      (prisma.changeOrder.findFirst as jest.Mock).mockResolvedValue(co);
      const result = await service.get('t1', 'co1');
      expect(result).toEqual(co);
    });
  });

  describe('create', () => {
    it('connects to the project and passes tenantId', async () => {
      (prisma.changeOrder.create as jest.Mock).mockResolvedValue({ id: 'co1' });
      const dto = { projectId: 'proj1', title: 'CO', impact: 'low' as const, scheduleImpactDays: 5, costImpactCents: 100 };
      await service.create('t1', dto as never);
      expect(prisma.changeOrder.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          tenantId: 't1',
          title: 'CO',
          project: { connect: { id: 'proj1' } },
        }),
      });
    });
  });

  describe('update', () => {
    it('throws NotFoundException when the change order is missing', async () => {
      (prisma.changeOrder.findFirst as jest.Mock).mockResolvedValue(null);
      await expect(service.update('t1', 'co1', { title: 'x' } as never)).rejects.toThrow(NotFoundException);
      expect(prisma.changeOrder.update).not.toHaveBeenCalled();
    });
  });

  describe('approve', () => {
    it('sets status to approved when decision is approve', async () => {
      (prisma.changeOrder.findFirst as jest.Mock).mockResolvedValue({ id: 'co1' });
      (prisma.changeOrder.update as jest.Mock).mockResolvedValue({ id: 'co1', status: 'approved' });
      const result = await service.approve('t1', 'co1', { decision: 'approve', note: 'lgtm' } as never);
      expect(result).toEqual({ id: 'co1', status: 'approved' });
      expect(prisma.changeOrder.update).toHaveBeenCalledWith({
        where: { id: 'co1' },
        data: expect.objectContaining({
          status: 'approved',
          decisionNotes: 'lgtm',
          decidedAt: expect.any(Date),
        }),
      });
    });

    it('sets status to rejected when decision is reject', async () => {
      (prisma.changeOrder.findFirst as jest.Mock).mockResolvedValue({ id: 'co1' });
      (prisma.changeOrder.update as jest.Mock).mockResolvedValue({ id: 'co1', status: 'rejected' });
      const result = await service.approve('t1', 'co1', { decision: 'reject', note: 'too expensive' } as never);
      expect(result).toEqual({ id: 'co1', status: 'rejected' });
      expect(prisma.changeOrder.update).toHaveBeenCalledWith({
        where: { id: 'co1' },
        data: expect.objectContaining({
          status: 'rejected',
          decisionNotes: 'too expensive',
          decidedAt: expect.any(Date),
        }),
      });
    });

    it('throws NotFoundException when the change order is missing', async () => {
      (prisma.changeOrder.findFirst as jest.Mock).mockResolvedValue(null);
      await expect(
        service.approve('t1', 'co1', { decision: 'approve' } as never),
      ).rejects.toThrow(NotFoundException);
      expect(prisma.changeOrder.update).not.toHaveBeenCalled();
    });

    it('stamps decidedAt to a Date close to now', async () => {
      const before = Date.now();
      (prisma.changeOrder.findFirst as jest.Mock).mockResolvedValue({ id: 'co1' });
      (prisma.changeOrder.update as jest.Mock).mockResolvedValue({ id: 'co1' });
      await service.approve('t1', 'co1', { decision: 'approve' } as never);
      const call = (prisma.changeOrder.update as jest.Mock).mock.calls[0][0];
      const decidedAt: Date = call.data.decidedAt;
      expect(decidedAt).toBeInstanceOf(Date);
      expect(decidedAt.getTime()).toBeGreaterThanOrEqual(before);
      expect(decidedAt.getTime()).toBeLessThanOrEqual(Date.now() + 10);
    });

    it('allows notes to be undefined', async () => {
      (prisma.changeOrder.findFirst as jest.Mock).mockResolvedValue({ id: 'co1' });
      (prisma.changeOrder.update as jest.Mock).mockResolvedValue({ id: 'co1' });
      await service.approve('t1', 'co1', { decision: 'approve' } as never);
      const call = (prisma.changeOrder.update as jest.Mock).mock.calls[0][0];
      expect(call.data.decisionNotes).toBeUndefined();
    });
  });

  describe('list', () => {
    it('returns paginated results filtered by tenant and project', async () => {
      (prisma.changeOrder.findMany as jest.Mock).mockResolvedValue([{ id: 'co1' }]);
      (prisma.changeOrder.count as jest.Mock).mockResolvedValue(1);
      (prisma.$transaction as jest.Mock).mockResolvedValue([[{ id: 'co1' }], 1]);
      const result = await service.list('t1', 'proj1', 1, 20);
      expect(result).toEqual({ data: [{ id: 'co1' }], total: 1, page: 1, pageSize: 20 });
      expect(prisma.changeOrder.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { tenantId: 't1', projectId: 'proj1' },
          orderBy: { createdAt: 'desc' },
          skip: 0,
          take: 20,
        }),
      );
    });
  });
});