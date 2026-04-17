import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { AccountBalanceRelationalRepository } from '@persistence/repositories/holdings/account-balance.repository';
import { AccountBalanceEntity, TradeSource } from '@persistence/entities';

describe('AccountBalanceRelationalRepository', () => {
  let repository: AccountBalanceRelationalRepository;
  let mockRepo: any;
  let mockQueryBuilder: any;

  const mockEntity = {
    id: 'BAL001',
    accountId: 'ACC001',
    fCurrency: 'USD',
    bCurrency: 'SGD',
    bAmount: '1000.00',
    lastBizDate: new Date('2024-01-01'),
  } as any;

  beforeEach(async () => {
    mockQueryBuilder = {
      where: jest.fn().mockReturnThis(),
      andWhere: jest.fn().mockReturnThis(),
      orderBy: jest.fn().mockReturnThis(),
      select: jest.fn().mockReturnThis(),
      setParameters: jest.fn().mockReturnThis(),
      getOne: jest.fn(),
      getMany: jest.fn(),
      getQuery: jest.fn().mockReturnValue('subquery'),
    };

    mockRepo = {
      findOne: jest.fn(),
      find: jest.fn(),
      create: jest.fn(),
      save: jest.fn(),
      update: jest.fn(),
      createQueryBuilder: jest.fn(() => mockQueryBuilder),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AccountBalanceRelationalRepository,
        {
          provide: getRepositoryToken(AccountBalanceEntity),
          useValue: mockRepo,
        },
      ],
    }).compile();

    repository = module.get(AccountBalanceRelationalRepository);
  });

  describe('findById', () => {
    it('should return entity with account relation', async () => {
      mockRepo.findOne.mockResolvedValue(mockEntity);
      const result = await repository.findById('BAL001');
      expect(result).toEqual(mockEntity);
      expect(mockRepo.findOne).toHaveBeenCalledWith({
        where: { id: 'BAL001' },
        relations: ['account'],
      });
    });
  });

  describe('findByAccount', () => {
    it('should return balances for an account', async () => {
      mockRepo.find.mockResolvedValue([mockEntity]);
      const result = await repository.findByAccount('ACC001');
      expect(result).toEqual([mockEntity]);
    });
  });

  describe('findByAccountAndCurrency', () => {
    it('should return balance for account and currency', async () => {
      mockQueryBuilder.getOne.mockResolvedValue(mockEntity);
      const result = await repository.findByAccountAndCurrency('ACC001', 'USD');
      expect(result).toEqual(mockEntity);
    });

    it('should apply tradeSource filter when provided', async () => {
      mockQueryBuilder.getOne.mockResolvedValue(mockEntity);
      await repository.findByAccountAndCurrency(
        'ACC001',
        'USD',
        TradeSource.INTERNAL,
      );
      expect(mockQueryBuilder.andWhere).toHaveBeenCalledWith(
        'balance.tradeSource = :tradeSource',
        { tradeSource: TradeSource.INTERNAL },
      );
    });
  });

  describe('getTotalBalanceInBaseCurrency', () => {
    it('should return total balance summed', async () => {
      mockQueryBuilder.getMany.mockResolvedValue([
        { ...mockEntity, bAmount: '1000.00', bCurrency: 'SGD' },
        { ...mockEntity, id: 'BAL002', bAmount: '500.00', bCurrency: 'SGD' },
      ]);

      const result = await repository.getTotalBalanceInBaseCurrency('ACC001');
      expect(result).toEqual({ total: '1500', currency: 'SGD' });
    });

    it('should return zero when no balances', async () => {
      mockQueryBuilder.getMany.mockResolvedValue([]);

      const result = await repository.getTotalBalanceInBaseCurrency('ACC001');
      expect(result).toEqual({ total: '0', currency: 'SGD' });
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

  describe('update', () => {
    it('should update and return entity', async () => {
      const updated = { ...mockEntity, bAmount: '2000.00' };
      mockRepo.update.mockResolvedValue(undefined);
      mockRepo.findOne.mockResolvedValue(updated);
      const result = await repository.update('BAL001', {
        bAmount: '2000.00',
      } as any);
      expect(result).toEqual(updated);
    });

    it('should throw when not found after update', async () => {
      mockRepo.update.mockResolvedValue(undefined);
      mockRepo.findOne.mockResolvedValue(null);
      await expect(repository.update('X', {})).rejects.toThrow(
        'AccountBalance with id X not found after update',
      );
    });
  });
});
