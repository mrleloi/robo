import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { AccountHoldingRelationalRepository } from '@persistence/repositories/holdings/account-holding.repository';
import {
  AccountHoldingEntity,
  PriceEntity,
  TradeSource,
} from '@persistence/entities';
import { createMockQueryBuilder, createMockRepository } from '@test/helpers';

describe('AccountHoldingRelationalRepository', () => {
  let repository: AccountHoldingRelationalRepository;
  let mockRepo: any;
  let mockPriceRepo: any;
  let mockQueryBuilder: any;

  const mockEntity: Partial<AccountHoldingEntity> = {
    id: 'HLD001',
    accountId: 'ACC001',
    instrumentId: 'INST001',
    quantity: '100',
    bValue: '5000.00',
    bCurrency: 'SGD',
    fLastDonePrice: '50.00',
    lastBizDate: new Date('2024-01-01'),
  };

  beforeEach(async () => {
    mockQueryBuilder = createMockQueryBuilder<AccountHoldingEntity>();
    mockRepo = createMockRepository<AccountHoldingEntity>(mockQueryBuilder);

    mockPriceRepo = createMockRepository<PriceEntity>();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AccountHoldingRelationalRepository,
        {
          provide: getRepositoryToken(AccountHoldingEntity),
          useValue: mockRepo,
        },
        {
          provide: getRepositoryToken(PriceEntity),
          useValue: mockPriceRepo,
        },
      ],
    }).compile();

    repository = module.get(AccountHoldingRelationalRepository);
  });

  describe('findById', () => {
    it('should return entity with relations', async () => {
      mockRepo.findOne.mockResolvedValue(mockEntity);
      const result = await repository.findById('HLD001');
      expect(result).toEqual(mockEntity);
      expect(mockRepo.findOne).toHaveBeenCalledWith({
        where: { id: 'HLD001' },
        relations: ['account', 'instrument'],
      });
    });
  });

  describe('findByAccount', () => {
    it('should return holdings for an account', async () => {
      mockRepo.find.mockResolvedValue([mockEntity]);
      const result = await repository.findByAccount('ACC001');
      expect(result).toEqual([mockEntity]);
    });
  });

  describe('findByAccountAndInstrument', () => {
    it('should return holding for account and instrument', async () => {
      mockQueryBuilder.getOne.mockResolvedValue(mockEntity);
      const result = await repository.findByAccountAndInstrument(
        'ACC001',
        'INST001',
      );
      expect(result).toEqual(mockEntity);
    });

    it('should apply tradeSource filter when provided', async () => {
      mockQueryBuilder.getOne.mockResolvedValue(mockEntity);
      await repository.findByAccountAndInstrument(
        'ACC001',
        'INST001',
        TradeSource.INTERNAL,
      );
      expect(mockQueryBuilder.andWhere).toHaveBeenCalledWith(
        'holding.tradeSource = :tradeSource',
        { tradeSource: TradeSource.INTERNAL },
      );
    });
  });

  describe('findByInstrument', () => {
    it('should return holdings for an instrument', async () => {
      mockRepo.find.mockResolvedValue([mockEntity]);
      const result = await repository.findByInstrument('INST001');
      expect(result).toEqual([mockEntity]);
    });
  });

  describe('findAll', () => {
    it('should return all holdings with no options', async () => {
      mockQueryBuilder.getMany.mockResolvedValue([mockEntity]);
      const result = await repository.findAll();
      expect(result).toEqual([mockEntity]);
    });

    it('should apply all filters', async () => {
      mockQueryBuilder.getMany.mockResolvedValue([]);
      await repository.findAll({
        accountId: 'ACC001',
        instrumentId: 'INST001',
        tradeSource: TradeSource.INTERNAL,
        skip: 5,
        take: 10,
      });
      expect(mockQueryBuilder.andWhere).toHaveBeenCalledTimes(3);
      expect(mockQueryBuilder.skip).toHaveBeenCalledWith(5);
      expect(mockQueryBuilder.take).toHaveBeenCalledWith(10);
    });
  });

  describe('findAllPaginated', () => {
    it('should return paginated results', async () => {
      mockQueryBuilder.getManyAndCount.mockResolvedValue([[mockEntity], 1]);
      const result = await repository.findAllPaginated({ page: 1, limit: 10 });
      expect(result).toEqual({
        data: [mockEntity],
        total: 1,
        page: 1,
        limit: 10,
        totalPages: 1,
      });
    });

    it('should apply filters and sorting', async () => {
      mockQueryBuilder.getManyAndCount.mockResolvedValue([[], 0]);
      await repository.findAllPaginated({
        page: 2,
        limit: 5,
        sortBy: 'quantity',
        sortOrder: 'ASC',
        accountId: 'ACC001',
      });
      expect(mockQueryBuilder.orderBy).toHaveBeenCalledWith(
        'holding.quantity',
        'ASC',
      );
      expect(mockQueryBuilder.skip).toHaveBeenCalledWith(5);
      expect(mockQueryBuilder.take).toHaveBeenCalledWith(5);
    });
  });

  describe('create', () => {
    it('should create and save entity', async () => {
      mockRepo.create.mockReturnValue(mockEntity);
      mockRepo.save.mockResolvedValue(mockEntity);
      const result = await repository.create({ accountId: 'ACC001' });
      expect(result).toEqual(mockEntity);
    });
  });

  describe('createMany', () => {
    it('should create and save multiple entities', async () => {
      mockRepo.create.mockReturnValue([mockEntity]);
      mockRepo.save.mockResolvedValue([mockEntity]);
      const result = await repository.createMany([{ accountId: 'ACC001' }]);
      expect(result).toEqual([mockEntity]);
    });
  });

  describe('update', () => {
    it('should update and return entity', async () => {
      const updated = { ...mockEntity, quantity: '200' };
      mockRepo.update.mockResolvedValue(undefined);
      mockRepo.findOne.mockResolvedValue(updated);
      const result = await repository.update('HLD001', { quantity: '200' });
      expect(result).toEqual(updated);
    });

    it('should throw when not found after update', async () => {
      mockRepo.update.mockResolvedValue(undefined);
      mockRepo.findOne.mockResolvedValue(null);
      await expect(repository.update('X', {})).rejects.toThrow(
        'AccountHolding X not found after update',
      );
    });
  });

  describe('delete', () => {
    it('should delete entity', async () => {
      await repository.delete('HLD001');
      expect(mockRepo.delete).toHaveBeenCalledWith('HLD001');
    });
  });

  describe('findByAccountWithValuation', () => {
    it('should return empty array when no holdings', async () => {
      mockRepo.find.mockResolvedValue([]);
      const result = await repository.findByAccountWithValuation('ACC001');
      expect(result).toEqual([]);
    });

    it('should calculate valuations with latest prices', async () => {
      const holding = {
        ...mockEntity,
        instrumentId: 'INST001',
        quantity: '100',
        fLastDonePrice: '50.00',
      };
      mockRepo.find.mockResolvedValue([holding]);
      mockPriceRepo.findOne.mockResolvedValue({ closingPrice: '60.00' });

      const result = await repository.findByAccountWithValuation('ACC001');

      expect(result).toHaveLength(1);
      expect(result[0].holding).toEqual(holding);
      expect(result[0].latestPrice).toBe('60.00');
      expect(result[0].marketValue).not.toBeNull();
      expect(result[0].unrealizedPL).not.toBeNull();
    });
  });

  describe('getTotalHoldingsValue', () => {
    it('should return zero when no holdings', async () => {
      mockRepo.find.mockResolvedValue([]);
      const result = await repository.getTotalHoldingsValue('ACC001');
      expect(result).toEqual({ total: '0', currency: 'SGD' });
    });

    it('should sum up base currency values', async () => {
      mockRepo.find.mockResolvedValue([
        { ...mockEntity, bValue: '1000.00', bCurrency: 'SGD' },
        { ...mockEntity, id: 'HLD002', bValue: '2000.00', bCurrency: 'SGD' },
      ]);
      const result = await repository.getTotalHoldingsValue('ACC001');
      expect(result).toEqual({ total: '3000', currency: 'SGD' });
    });
  });

  describe('upsertSnapshot', () => {
    it('should upsert with conflict paths', async () => {
      const data = { accountId: 'ACC001', instrumentId: 'INST001' };
      await repository.upsertSnapshot(data);
      expect(mockRepo.upsert).toHaveBeenCalledWith(data, {
        conflictPaths: [
          'tradeSource',
          'accountId',
          'lastBizDate',
          'instrumentId',
        ],
      });
    });
  });
});
