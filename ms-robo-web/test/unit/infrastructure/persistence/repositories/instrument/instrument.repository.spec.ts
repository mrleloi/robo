import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { InstrumentRelationalRepository } from '@persistence/repositories/instrument/instrument.repository';
import { InstrumentEntity, AssetClass, Market } from '@persistence/entities';

describe('InstrumentRelationalRepository', () => {
  let repository: InstrumentRelationalRepository;
  let mockRepo: any;
  let mockQueryBuilder: any;

  const mockEntity: Partial<InstrumentEntity> = {
    id: 'INST001',
    ticker: 'AAPL',
    name: 'Apple Inc',
    shortName: 'Apple',
    isin: 'US0378331005',
    assetClass: AssetClass.EQUITY,
    market: Market.NYSE,
  };

  beforeEach(async () => {
    mockQueryBuilder = {
      where: jest.fn().mockReturnThis(),
      andWhere: jest.fn().mockReturnThis(),
      orderBy: jest.fn().mockReturnThis(),
      skip: jest.fn().mockReturnThis(),
      take: jest.fn().mockReturnThis(),
      getMany: jest.fn(),
      getOne: jest.fn(),
      getCount: jest.fn(),
    };

    mockRepo = {
      findOne: jest.fn(),
      find: jest.fn(),
      create: jest.fn(),
      save: jest.fn(),
      update: jest.fn(),
      softDelete: jest.fn(),
      createQueryBuilder: jest.fn(() => mockQueryBuilder),
      manager: {
        query: jest.fn(),
      },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        InstrumentRelationalRepository,
        {
          provide: getRepositoryToken(InstrumentEntity),
          useValue: mockRepo,
        },
      ],
    }).compile();

    repository = module.get(InstrumentRelationalRepository);
  });

  describe('findById', () => {
    it('should return entity when found', async () => {
      mockRepo.findOne.mockResolvedValue(mockEntity);
      const result = await repository.findById('INST001');
      expect(result).toEqual(mockEntity);
    });
  });

  describe('findByTicker', () => {
    it('should return entity by ticker', async () => {
      mockRepo.findOne.mockResolvedValue(mockEntity);
      const result = await repository.findByTicker('AAPL');
      expect(result).toEqual(mockEntity);
      expect(mockRepo.findOne).toHaveBeenCalledWith({
        where: { ticker: 'AAPL' },
      });
    });
  });

  describe('findByIsin', () => {
    it('should return entity by ISIN', async () => {
      mockRepo.findOne.mockResolvedValue(mockEntity);
      const result = await repository.findByIsin('US0378331005');
      expect(result).toEqual(mockEntity);
    });
  });

  describe('findByAssetClass', () => {
    it('should return entities by asset class', async () => {
      mockRepo.find.mockResolvedValue([mockEntity]);
      const result = await repository.findByAssetClass(AssetClass.EQUITY);
      expect(result).toEqual([mockEntity]);
      expect(mockRepo.find).toHaveBeenCalledWith({
        where: { assetClass: AssetClass.EQUITY },
        order: { name: 'ASC' },
      });
    });
  });

  describe('findByMarket', () => {
    it('should return entities by market', async () => {
      mockRepo.find.mockResolvedValue([mockEntity]);
      const result = await repository.findByMarket(Market.NYSE);
      expect(result).toEqual([mockEntity]);
    });
  });

  describe('search', () => {
    it('should search by query with default limit', async () => {
      mockQueryBuilder.getMany.mockResolvedValue([mockEntity]);
      const result = await repository.search('AAPL');
      expect(result).toEqual([mockEntity]);
      expect(mockQueryBuilder.take).toHaveBeenCalledWith(20);
    });

    it('should search with custom limit', async () => {
      mockQueryBuilder.getMany.mockResolvedValue([]);
      await repository.search('test', 5);
      expect(mockQueryBuilder.take).toHaveBeenCalledWith(5);
    });
  });

  describe('findAll', () => {
    it('should return all instruments with no options', async () => {
      mockQueryBuilder.getMany.mockResolvedValue([mockEntity]);
      const result = await repository.findAll();
      expect(result).toEqual([mockEntity]);
    });

    it('should apply asset class filter', async () => {
      mockQueryBuilder.getMany.mockResolvedValue([mockEntity]);
      await repository.findAll({ assetClass: AssetClass.EQUITY });
      expect(mockQueryBuilder.andWhere).toHaveBeenCalledWith(
        'instrument.assetClass = :assetClass',
        { assetClass: AssetClass.EQUITY },
      );
    });

    it('should apply market filter', async () => {
      mockQueryBuilder.getMany.mockResolvedValue([]);
      await repository.findAll({ market: Market.NYSE });
      expect(mockQueryBuilder.andWhere).toHaveBeenCalledWith(
        'instrument.market = :market',
        { market: Market.NYSE },
      );
    });

    it('should apply skip and take', async () => {
      mockQueryBuilder.getMany.mockResolvedValue([]);
      await repository.findAll({ skip: 10, take: 20 });
      expect(mockQueryBuilder.skip).toHaveBeenCalledWith(10);
      expect(mockQueryBuilder.take).toHaveBeenCalledWith(20);
    });
  });

  describe('create', () => {
    it('should create and save entity', async () => {
      mockRepo.create.mockReturnValue(mockEntity);
      mockRepo.save.mockResolvedValue(mockEntity);
      const result = await repository.create({ ticker: 'AAPL' });
      expect(result).toEqual(mockEntity);
    });
  });

  describe('update', () => {
    it('should update and return entity', async () => {
      const updated = { ...mockEntity, name: 'Updated' };
      mockRepo.update.mockResolvedValue(undefined);
      mockRepo.findOne.mockResolvedValue(updated);
      const result = await repository.update('INST001', { name: 'Updated' });
      expect(result).toEqual(updated);
    });

    it('should throw when not found after update', async () => {
      mockRepo.update.mockResolvedValue(undefined);
      mockRepo.findOne.mockResolvedValue(null);
      await expect(repository.update('X', {})).rejects.toThrow(
        'Instrument X not found after update',
      );
    });
  });

  describe('softDelete', () => {
    it('should soft delete entity', async () => {
      await repository.softDelete('INST001');
      expect(mockRepo.softDelete).toHaveBeenCalledWith('INST001');
    });
  });

  describe('count', () => {
    it('should return count with no filters', async () => {
      mockQueryBuilder.getCount.mockResolvedValue(5);
      const result = await repository.count();
      expect(result).toBe(5);
    });

    it('should apply search filter', async () => {
      mockQueryBuilder.getCount.mockResolvedValue(1);
      await repository.count({ search: 'AAPL' });
      expect(mockQueryBuilder.andWhere).toHaveBeenCalledWith(
        '(instrument.ticker ILIKE :search OR instrument.name ILIKE :search OR instrument.shortName ILIKE :search)',
        { search: '%AAPL%' },
      );
    });
  });

  describe('createMany', () => {
    it('should create and save multiple entities', async () => {
      const data = [{ ticker: 'AAPL' }, { ticker: 'GOOGL' }];
      mockRepo.create.mockReturnValue(data);
      mockRepo.save.mockResolvedValue(data);
      const result = await repository.createMany(data);
      expect(result).toEqual(data);
    });
  });

  describe('findByTickerOrIsin', () => {
    it('should return null when neither provided', async () => {
      const result = await repository.findByTickerOrIsin();
      expect(result).toBeNull();
    });

    it('should search by ticker only', async () => {
      mockQueryBuilder.getOne.mockResolvedValue(mockEntity);
      const result = await repository.findByTickerOrIsin('AAPL');
      expect(result).toEqual(mockEntity);
      expect(mockQueryBuilder.where).toHaveBeenCalledWith(
        'instrument.ticker = :ticker',
        { ticker: 'AAPL' },
      );
    });

    it('should search by isin only', async () => {
      mockQueryBuilder.getOne.mockResolvedValue(mockEntity);
      const result = await repository.findByTickerOrIsin(
        undefined,
        'US0378331005',
      );
      expect(result).toEqual(mockEntity);
      expect(mockQueryBuilder.where).toHaveBeenCalledWith(
        'instrument.isin = :isin',
        { isin: 'US0378331005' },
      );
    });

    it('should search by both ticker and isin', async () => {
      mockQueryBuilder.getOne.mockResolvedValue(mockEntity);
      const result = await repository.findByTickerOrIsin(
        'AAPL',
        'US0378331005',
      );
      expect(result).toEqual(mockEntity);
      expect(mockQueryBuilder.where).toHaveBeenCalledWith(
        'instrument.ticker = :ticker OR instrument.isin = :isin',
        { ticker: 'AAPL', isin: 'US0378331005' },
      );
    });
  });

  describe('hasRelatedRecords', () => {
    it('should return counts for related records', async () => {
      mockRepo.manager.query
        .mockResolvedValueOnce([{ count: '3' }])
        .mockResolvedValueOnce([{ count: '1' }])
        .mockResolvedValueOnce([{ count: '0' }])
        .mockResolvedValueOnce([{ count: '2' }]);

      const result = await repository.hasRelatedRecords('INST001');

      expect(result).toEqual({
        prices: 3,
        holdings: 1,
        movements: 0,
        portfolioDetails: 2,
      });
    });

    it('should handle empty results', async () => {
      mockRepo.manager.query
        .mockResolvedValueOnce([{}])
        .mockResolvedValueOnce([{}])
        .mockResolvedValueOnce([{}])
        .mockResolvedValueOnce([{}]);

      const result = await repository.hasRelatedRecords('INST001');

      expect(result).toEqual({
        prices: 0,
        holdings: 0,
        movements: 0,
        portfolioDetails: 0,
      });
    });
  });
});
