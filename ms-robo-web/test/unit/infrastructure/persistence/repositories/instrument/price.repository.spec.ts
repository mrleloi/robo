import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { PriceRelationalRepository } from '@persistence/repositories/instrument/price.repository';
import { PriceEntity } from '@persistence/entities';

describe('PriceRelationalRepository', () => {
  let repository: PriceRelationalRepository;
  let mockRepo: any;

  const mockEntity = {
    id: 'PRC001',
    instrumentId: 'INST001',
    tradeDate: new Date('2024-01-01'),
    closingPrice: '150.00',
  } as any;

  beforeEach(async () => {
    mockRepo = {
      findOne: jest.fn(),
      find: jest.fn(),
      create: jest.fn(),
      save: jest.fn(),
      update: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PriceRelationalRepository,
        {
          provide: getRepositoryToken(PriceEntity),
          useValue: mockRepo,
        },
      ],
    }).compile();

    repository = module.get(PriceRelationalRepository);
  });

  describe('findByInstrumentAndDate', () => {
    it('should return price by instrument and date', async () => {
      mockRepo.findOne.mockResolvedValue(mockEntity);
      const result = await repository.findByInstrumentAndDate(
        'INST001',
        new Date('2024-01-01'),
      );
      expect(result).toEqual(mockEntity);
    });
  });

  describe('findLatestByInstrument', () => {
    it('should return latest price for instrument', async () => {
      mockRepo.findOne.mockResolvedValue(mockEntity);
      const result = await repository.findLatestByInstrument('INST001');
      expect(result).toEqual(mockEntity);
      expect(mockRepo.findOne).toHaveBeenCalledWith({
        where: { instrumentId: 'INST001' },
        order: { tradeDate: 'DESC' },
      });
    });
  });

  describe('findByInstrumentDateRange', () => {
    it('should return prices within date range', async () => {
      mockRepo.find.mockResolvedValue([mockEntity]);
      const from = new Date('2024-01-01');
      const to = new Date('2024-12-31');
      const result = await repository.findByInstrumentDateRange(
        'INST001',
        from,
        to,
      );
      expect(result).toEqual([mockEntity]);
    });
  });

  describe('create', () => {
    it('should create and save entity', async () => {
      mockRepo.create.mockReturnValue(mockEntity);
      mockRepo.save.mockResolvedValue(mockEntity);
      const result = await repository.create({ instrumentId: 'INST001' });
      expect(result).toEqual(mockEntity);
    });
  });

  describe('createMany', () => {
    it('should create and save multiple entities', async () => {
      const data = [{ instrumentId: 'INST001' }, { instrumentId: 'INST002' }];
      mockRepo.create.mockReturnValue(data);
      mockRepo.save.mockResolvedValue(data);
      const result = await repository.createMany(data);
      expect(result).toEqual(data);
    });
  });

  describe('update', () => {
    it('should update and return entity', async () => {
      const updated = { ...mockEntity, closingPrice: '160.00' };
      mockRepo.update.mockResolvedValue(undefined);
      mockRepo.findOne.mockResolvedValue(updated);
      const result = await repository.update('PRC001', {
        closingPrice: '160.00',
      } as any);
      expect(result).toEqual(updated);
    });

    it('should throw when not found after update', async () => {
      mockRepo.update.mockResolvedValue(undefined);
      mockRepo.findOne.mockResolvedValue(null);
      await expect(repository.update('X', {})).rejects.toThrow(
        'Price X not found after update',
      );
    });
  });
});
