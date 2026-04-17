import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { PortfolioDetailRelationalRepository } from '@persistence/repositories/portfolio-request/portfolio-detail.repository';
import { PortfolioDetailEntity } from '@persistence/entities/portfolio/portfolio-detail.entity';
import { ID_GENERATOR } from '@shared/constants/injection-tokens';
import { Decimal } from 'decimal.js';
import { createMockRepository, createMockIdGenerator } from '@test/helpers';
import { TEST_IPS } from '@test/fixtures/test-credentials';

describe('PortfolioDetailRelationalRepository', () => {
  let repository: PortfolioDetailRelationalRepository;
  let mockRepo: any;
  let mockIdGenerator: any;

  const mockDetail: Partial<PortfolioDetailEntity> = {
    id: 'PD001',
    portfolioId: 'PF001',
    lineId: 1,
    name: 'US Equity',
    instrumentId: 'INS001',
    assetClass: 'equity',
    market: 'US',
    weightage: new Decimal(0.4),
  };

  beforeEach(async () => {
    mockRepo = createMockRepository<PortfolioDetailEntity>();
    mockRepo.create.mockImplementation((data: any) => data);
    mockRepo.save.mockImplementation((entity: any) => Promise.resolve(entity));

    mockIdGenerator = createMockIdGenerator();
    mockIdGenerator.generate.mockResolvedValue('PD-NEW');

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PortfolioDetailRelationalRepository,
        {
          provide: getRepositoryToken(PortfolioDetailEntity),
          useValue: mockRepo,
        },
        { provide: ID_GENERATOR, useValue: mockIdGenerator },
      ],
    }).compile();

    repository = module.get(PortfolioDetailRelationalRepository);
  });

  describe('findByPortfolioId', () => {
    it('should return details with instrument relation ordered by lineId', async () => {
      mockRepo.find.mockResolvedValue([mockDetail]);
      const result = await repository.findByPortfolioId('PF001');
      expect(result).toEqual([mockDetail]);
      expect(mockRepo.find).toHaveBeenCalledWith({
        where: { portfolioId: 'PF001' },
        relations: ['instrument'],
        order: { lineId: 'ASC' },
      });
    });
  });

  describe('create', () => {
    it('should generate id and save detail', async () => {
      const data = {
        portfolioId: 'PF001',
        lineId: 1,
        name: 'Bond Fund',
        instrumentId: 'INS002',
        assetClass: 'bond',
        market: 'SG',
        weightage: new Decimal(0.3),
        createdBy: 'admin',
        createdIp: TEST_IPS.DEFAULT,
      };

      await repository.create(data);
      expect(mockIdGenerator.generate).toHaveBeenCalled();
      expect(mockRepo.create).toHaveBeenCalledWith(
        expect.objectContaining({ id: 'PD-NEW', portfolioId: 'PF001' }),
      );
      expect(mockRepo.save).toHaveBeenCalled();
    });

    it('should use defaults for optional fields', async () => {
      const data = {
        portfolioId: 'PF001',
        lineId: 1,
        createdBy: 'admin',
      };

      await repository.create(data as any);
      expect(mockRepo.create).toHaveBeenCalledWith(
        expect.objectContaining({
          name: null,
          instrumentId: null,
          assetClass: null,
          market: null,
          weightage: null,
          createdIp: '127.0.0.1',
        }),
      );
    });
  });

  describe('bulkCreate', () => {
    it('should create multiple details with generated ids', async () => {
      let callCount = 0;
      mockIdGenerator.generate.mockImplementation(() => {
        callCount++;
        return Promise.resolve(`PD-NEW-${callCount}`);
      });

      const data = {
        portfolioId: 'PF001',
        createdBy: 'admin',
        details: [
          { lineId: 1, name: 'Equity', weightage: new Decimal(0.6) },
          { lineId: 2, name: 'Bond', weightage: new Decimal(0.4) },
        ],
      };

      await repository.bulkCreate(data as any);
      expect(mockIdGenerator.generate).toHaveBeenCalledTimes(2);
      expect(mockRepo.save).toHaveBeenCalledWith(
        expect.arrayContaining([
          expect.objectContaining({ lineId: 1, name: 'Equity' }),
          expect.objectContaining({ lineId: 2, name: 'Bond' }),
        ]),
      );
    });
  });

  describe('deleteByPortfolioId', () => {
    it('should delete all details for portfolio', async () => {
      await repository.deleteByPortfolioId('PF001');
      expect(mockRepo.delete).toHaveBeenCalledWith({ portfolioId: 'PF001' });
    });
  });
});
