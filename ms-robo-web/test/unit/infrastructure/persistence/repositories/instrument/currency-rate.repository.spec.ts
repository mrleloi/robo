import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { CurrencyRateRelationalRepository } from '@persistence/repositories/instrument/currency-rate.repository';
import { CurrencyRateEntity } from '@persistence/entities';

describe('CurrencyRateRelationalRepository', () => {
  let repository: CurrencyRateRelationalRepository;
  let mockRepo: any;
  let mockQueryBuilder: any;

  const mockEntity: Partial<CurrencyRateEntity> = {
    id: 'CR001',
    fromCurrency: 'USD',
    toCurrency: 'SGD',
    effectiveDate: new Date('2024-01-01'),
  };

  beforeEach(async () => {
    mockQueryBuilder = {
      where: jest.fn().mockReturnThis(),
      andWhere: jest.fn().mockReturnThis(),
      orderBy: jest.fn().mockReturnThis(),
      getOne: jest.fn(),
    };

    mockRepo = {
      find: jest.fn(),
      create: jest.fn(),
      save: jest.fn(),
      createQueryBuilder: jest.fn(() => mockQueryBuilder),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CurrencyRateRelationalRepository,
        {
          provide: getRepositoryToken(CurrencyRateEntity),
          useValue: mockRepo,
        },
      ],
    }).compile();

    repository = module.get(CurrencyRateRelationalRepository);
  });

  describe('findByPair', () => {
    it('should return rate by currency pair and date', async () => {
      mockQueryBuilder.getOne.mockResolvedValue(mockEntity);
      const result = await repository.findByPair(
        'USD',
        'SGD',
        new Date('2024-01-01'),
      );
      expect(result).toEqual(mockEntity);
    });

    it('should apply tradeSource filter when provided', async () => {
      mockQueryBuilder.getOne.mockResolvedValue(mockEntity);
      await repository.findByPair(
        'USD',
        'SGD',
        new Date('2024-01-01'),
        'INTERNAL',
      );
      expect(mockQueryBuilder.andWhere).toHaveBeenCalledWith(
        'rate.tradeSource = :tradeSource',
        { tradeSource: 'INTERNAL' },
      );
    });
  });

  describe('findLatestByPair', () => {
    it('should return latest rate by currency pair', async () => {
      mockQueryBuilder.getOne.mockResolvedValue(mockEntity);
      const result = await repository.findLatestByPair('USD', 'SGD');
      expect(result).toEqual(mockEntity);
      expect(mockQueryBuilder.orderBy).toHaveBeenCalledWith(
        'rate.effectiveDate',
        'DESC',
      );
    });

    it('should apply tradeSource filter when provided', async () => {
      mockQueryBuilder.getOne.mockResolvedValue(mockEntity);
      await repository.findLatestByPair('USD', 'SGD', 'EXTERNAL');
      expect(mockQueryBuilder.andWhere).toHaveBeenCalledWith(
        'rate.tradeSource = :tradeSource',
        { tradeSource: 'EXTERNAL' },
      );
    });
  });

  describe('findByDateRange', () => {
    it('should return rates within date range', async () => {
      mockRepo.find.mockResolvedValue([mockEntity]);
      const from = new Date('2024-01-01');
      const to = new Date('2024-12-31');
      const result = await repository.findByDateRange('USD', 'SGD', from, to);
      expect(result).toEqual([mockEntity]);
    });
  });

  describe('create', () => {
    it('should create and save entity', async () => {
      mockRepo.create.mockReturnValue(mockEntity);
      mockRepo.save.mockResolvedValue(mockEntity);
      const result = await repository.create({
        fromCurrency: 'USD',
        toCurrency: 'SGD',
      });
      expect(result).toEqual(mockEntity);
    });
  });

  describe('createMany', () => {
    it('should create and save multiple entities', async () => {
      const data = [{ fromCurrency: 'USD' }, { fromCurrency: 'EUR' }];
      mockRepo.create.mockReturnValue(data);
      mockRepo.save.mockResolvedValue(data);
      const result = await repository.createMany(data);
      expect(result).toEqual(data);
    });
  });
});
