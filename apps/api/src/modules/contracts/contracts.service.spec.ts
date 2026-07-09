/**
 * ContractsService unit tests.
 */

import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException } from '@nestjs/common';
import { prisma } from '@logicalis/db';
import { ContractsService } from './contracts.service.js';

jest.mock('@logicalis/db', () => ({
  prisma: {
    contract: {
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

describe('ContractsService', () => {
  let service: ContractsService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [ContractsService],
    }).compile();
    service = module.get<ContractsService>(ContractsService);
    jest.clearAllMocks();
  });

  describe('get', () => {
    it('throws when missing', async () => {
      (prisma.contract.findFirst as jest.Mock).mockResolvedValue(null);
      await expect(service.get('t1', 'c1')).rejects.toThrow(NotFoundException);
    });

    it('returns the contract', async () => {
      (prisma.contract.findFirst as jest.Mock).mockResolvedValue({ id: 'c1' });
      await expect(service.get('t1', 'c1')).resolves.toEqual({ id: 'c1' });
    });
  });

  describe('create', () => {
    it('passes tenantId + dto to prisma.create', async () => {
      (prisma.contract.create as jest.Mock).mockResolvedValue({ id: 'c1' });
      await service.create('t1', {
        customerId: 'cu1',
        code: 'HT-001',
        totalCents: 0n,
        currency: 'CNY',
      } as never);
      expect(prisma.contract.create).toHaveBeenCalledWith({
        data: expect.objectContaining({ tenantId: 't1', customerId: 'cu1', code: 'HT-001' }),
      });
    });
  });

  describe('softDelete', () => {
    it('throws when missing', async () => {
      (prisma.contract.findFirst as jest.Mock).mockResolvedValue(null);
      await expect(service.softDelete('t1', 'c1')).rejects.toThrow(NotFoundException);
      expect(prisma.contract.delete).not.toHaveBeenCalled();
    });

    it('deletes when present', async () => {
      (prisma.contract.findFirst as jest.Mock).mockResolvedValue({ id: 'c1' });
      (prisma.contract.delete as jest.Mock).mockResolvedValue({ id: 'c1' });
      const result = await service.softDelete('t1', 'c1');
      expect(result).toEqual({ deleted: true, id: 'c1' });
    });
  });

  describe('sign', () => {
    it('sets signedAt + metadata and updates fileStorageKey', async () => {
      (prisma.contract.findFirst as jest.Mock)
        .mockResolvedValueOnce({ id: 'c1' })
        .mockResolvedValueOnce({ metadata: {} });
      (prisma.contract.update as jest.Mock).mockResolvedValue({ id: 'c1', signedAt: new Date() });
      await service.sign('t1', 'c1', {
        signerName: 'Alice',
        signerRole: 'CFO',
        fileStorageKey: 'docs/signed.pdf',
      } as never);
      const call = (prisma.contract.update as jest.Mock).mock.calls[0][0];
      expect(call.data.signedAt).toBeInstanceOf(Date);
      expect(call.data.fileStorageKey).toBe('docs/signed.pdf');
      expect(call.data.metadata.signerName).toBe('Alice');
      expect(call.data.metadata.signerRole).toBe('CFO');
    });
  });

  describe('list', () => {
    it('passes customerId filter through', async () => {
      (prisma.contract.findMany as jest.Mock).mockResolvedValue([]);
      (prisma.contract.count as jest.Mock).mockResolvedValue(0);
      (prisma.$transaction as jest.Mock).mockResolvedValue([[], 0]);
      await service.list('t1', { customerId: 'cu1', page: 1, pageSize: 20 } as never);
      const call = (prisma.contract.findMany as jest.Mock).mock.calls[0][0];
      expect(call.where.customerId).toBe('cu1');
    });
  });
});