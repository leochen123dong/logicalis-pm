/**
 * AssetsService unit tests — basic CRUD coverage.
 *
 * Note: the underlying model is `assetDevice` in the Prisma schema, not `asset`.
 */

import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException } from '@nestjs/common';
import { prisma } from '@logicalis/db';
import { AssetsService } from './assets.service.js';

jest.mock('@logicalis/db', () => ({
  prisma: {
    assetDevice: {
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

describe('AssetsService', () => {
  let service: AssetsService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [AssetsService],
    }).compile();
    service = module.get<AssetsService>(AssetsService);
    jest.clearAllMocks();
  });

  describe('get', () => {
    it('throws NotFoundException when the asset is missing', async () => {
      (prisma.assetDevice.findFirst as jest.Mock).mockResolvedValue(null);
      await expect(service.get('t1', 'a1')).rejects.toThrow(NotFoundException);
    });

    it('returns the asset when found', async () => {
      const asset = { id: 'a1', serialNumber: 'sn' };
      (prisma.assetDevice.findFirst as jest.Mock).mockResolvedValue(asset);
      const result = await service.get('t1', 'a1');
      expect(result).toEqual(asset);
    });
  });

  describe('list', () => {
    it('returns paginated results filtered by tenant', async () => {
      (prisma.assetDevice.findMany as jest.Mock).mockResolvedValue([{ id: 'a1' }]);
      (prisma.assetDevice.count as jest.Mock).mockResolvedValue(1);
      (prisma.$transaction as jest.Mock).mockResolvedValue([[{ id: 'a1' }], 1]);
      const result = await service.list('t1', 1, 20);
      expect(result).toEqual({ data: [{ id: 'a1' }], total: 1, page: 1, pageSize: 20 });
      expect(prisma.assetDevice.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { tenantId: 't1' },
          orderBy: { createdAt: 'desc' },
          skip: 0,
          take: 20,
        }),
      );
    });

    it('uses default pagination when not provided', async () => {
      (prisma.assetDevice.findMany as jest.Mock).mockResolvedValue([]);
      (prisma.assetDevice.count as jest.Mock).mockResolvedValue(0);
      (prisma.$transaction as jest.Mock).mockResolvedValue([[], 0]);
      await service.list('t1');
      const call = (prisma.assetDevice.findMany as jest.Mock).mock.calls[0][0];
      expect(call.skip).toBe(0);
      expect(call.take).toBe(20);
    });
  });

  describe('create', () => {
    it('passes tenantId and dto to prisma.create', async () => {
      (prisma.assetDevice.create as jest.Mock).mockResolvedValue({ id: 'a1' });
      const dto = { vendor: 'Cisco', model: 'ISR-4451', serialNumber: 'SN-1' };
      await service.create('t1', dto as never);
      expect(prisma.assetDevice.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          tenantId: 't1',
          vendor: 'Cisco',
          model: 'ISR-4451',
          serialNumber: 'SN-1',
        }),
      });
    });
  });

  describe('update', () => {
    it('throws NotFoundException when the asset is missing', async () => {
      (prisma.assetDevice.findFirst as jest.Mock).mockResolvedValue(null);
      await expect(service.update('t1', 'a1', { vendor: 'x' } as never)).rejects.toThrow(NotFoundException);
      expect(prisma.assetDevice.update).not.toHaveBeenCalled();
    });

    it('updates when the asset exists', async () => {
      (prisma.assetDevice.findFirst as jest.Mock).mockResolvedValue({ id: 'a1' });
      (prisma.assetDevice.update as jest.Mock).mockResolvedValue({ id: 'a1', vendor: 'x' });
      const result = await service.update('t1', 'a1', { vendor: 'x' } as never);
      expect(result).toEqual({ id: 'a1', vendor: 'x' });
    });
  });
});