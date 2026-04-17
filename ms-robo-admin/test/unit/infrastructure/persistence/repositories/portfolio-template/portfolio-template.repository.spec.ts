import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { PortfolioTemplateRelationalRepository } from '@persistence/repositories/portfolio-template/portfolio-template.repository';
import { PortfolioEntity } from '@persistence/entities/portfolio/portfolio.entity';
import { PortfolioDetailEntity } from '@persistence/entities/portfolio/portfolio-detail.entity';
import { RiskLevel } from '@persistence/entities/enums/holdings.enum';
import { ID_GENERATOR } from '@shared/constants/injection-tokens';
import { Decimal } from 'decimal.js';
import {
  createMockQueryBuilder,
  createMockRepository,
  createMockIdGenerator,
} from '@test/helpers';

describe('PortfolioTemplateRelationalRepository', () => {
  let repository: PortfolioTemplateRelationalRepository;
  let mockPortfolioRepo: any;
  let mockDetailRepo: any;
  let mockQueryBuilder: any;
  let mockIdGenerator: any;
  let mockDataSource: any;

  const mockTemplate: Partial<PortfolioEntity> = {
    id: 'TPL001',
    name: 'Balanced Template',
    description: 'A balanced portfolio template',
    companyId: 'CMP001',
    riskLevel: RiskLevel.MEDIUM,
    agentId: null,
    createdAt: new Date('2024-01-01'),
    updatedAt: new Date('2024-01-01'),
  };

  const mockDetail: Partial<PortfolioDetailEntity> = {
    id: 'PD001',
    portfolioId: 'TPL001',
    lineId: 1,
    name: 'US Equity',
    instrumentId: 'INS001',
    assetClass: 'equity',
    market: 'US',
    weightage: new Decimal(0.4),
    instrument: {
      id: 'INS001',
      shortName: 'SPY',
      name: 'S&P 500 ETF',
      ticker: 'SPY',
      isin: 'US78462F1030',
    } as any,
  };

  beforeEach(async () => {
    mockQueryBuilder = createMockQueryBuilder<PortfolioEntity>();
    mockQueryBuilder.getManyAndCount.mockResolvedValue([[], 0]);
    mockQueryBuilder.getCount.mockResolvedValue(0);

    mockPortfolioRepo = createMockRepository<PortfolioEntity>(mockQueryBuilder);
    mockPortfolioRepo.create.mockImplementation((data: any) => ({
      ...data,
      createdAt: new Date(),
      updatedAt: new Date(),
    }));
    mockPortfolioRepo.save.mockImplementation((entity: any) =>
      Promise.resolve(entity),
    );

    mockDetailRepo = createMockRepository<PortfolioDetailEntity>();
    mockDetailRepo.create.mockImplementation((data: any) => data);
    mockDetailRepo.save.mockImplementation((entities: any) =>
      Promise.resolve(entities),
    );

    mockIdGenerator = createMockIdGenerator();
    mockIdGenerator.generate.mockResolvedValue('NEW-ID');

    // Create a mock transaction function
    const mockTransactionManager = {
      getRepository: jest.fn((entity: any) => {
        if (entity === PortfolioEntity) return mockPortfolioRepo;
        if (entity === PortfolioDetailEntity) return mockDetailRepo;
        return {};
      }),
    };

    mockDataSource = {
      transaction: jest.fn((cb: any) => cb(mockTransactionManager)),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PortfolioTemplateRelationalRepository,
        {
          provide: getRepositoryToken(PortfolioEntity),
          useValue: mockPortfolioRepo,
        },
        {
          provide: getRepositoryToken(PortfolioDetailEntity),
          useValue: mockDetailRepo,
        },
        { provide: ID_GENERATOR, useValue: mockIdGenerator },
        { provide: DataSource, useValue: mockDataSource },
      ],
    }).compile();

    repository = module.get(PortfolioTemplateRelationalRepository);
  });

  describe('findTemplates', () => {
    it('should return empty paginated result', async () => {
      const result = await repository.findTemplates({
        page: 1,
        limit: 10,
      });
      expect(result.data).toEqual([]);
      expect(result.total).toBe(0);
      expect(result.totalPages).toBe(0);
    });

    it('should return mapped templates', async () => {
      mockQueryBuilder.getManyAndCount.mockResolvedValue([[mockTemplate], 1]);
      const result = await repository.findTemplates({
        page: 1,
        limit: 10,
      });
      expect(result.data).toHaveLength(1);
      expect(result.data[0].id).toBe('TPL001');
      expect(result.data[0].name).toBe('Balanced Template');
    });

    it('should apply companyId filter', async () => {
      await repository.findTemplates({
        page: 1,
        limit: 10,
        companyId: 'CMP001',
      });
      expect(mockQueryBuilder.andWhere).toHaveBeenCalledWith(
        'portfolio.companyId = :companyId',
        { companyId: 'CMP001' },
      );
    });

    it('should apply riskLevel filter', async () => {
      await repository.findTemplates({
        page: 1,
        limit: 10,
        riskLevel: RiskLevel.HIGH,
      });
      expect(mockQueryBuilder.andWhere).toHaveBeenCalledWith(
        'portfolio.riskLevel = :riskLevel',
        { riskLevel: 'high' },
      );
    });

    it('should apply search filter', async () => {
      await repository.findTemplates({
        page: 1,
        limit: 10,
        search: 'balanced',
      });
      expect(mockQueryBuilder.andWhere).toHaveBeenCalledWith(
        '(portfolio.name ILIKE :search OR portfolio.description ILIKE :search)',
        { search: '%balanced%' },
      );
    });

    it('should sort by name', async () => {
      await repository.findTemplates({
        page: 1,
        limit: 10,
        orderBy: 'name',
        order: 'ASC',
      });
      expect(mockQueryBuilder.orderBy).toHaveBeenCalledWith(
        'portfolio.name',
        'ASC',
      );
    });

    it('should sort by riskLevel', async () => {
      await repository.findTemplates({
        page: 1,
        limit: 10,
        orderBy: 'riskLevel',
      });
      expect(mockQueryBuilder.orderBy).toHaveBeenCalledWith(
        'portfolio.riskLevel',
        'DESC',
      );
    });
  });

  describe('findTemplateById', () => {
    it('should return null when not a template', async () => {
      mockQueryBuilder.getCount.mockResolvedValue(0);
      const result = await repository.findTemplateById('PF001');
      expect(result).toBeNull();
    });

    it('should return null when portfolio not found', async () => {
      mockQueryBuilder.getCount.mockResolvedValue(1);
      mockPortfolioRepo.findOne.mockResolvedValue(null);
      const result = await repository.findTemplateById('TPL001');
      expect(result).toBeNull();
    });

    it('should return template with sorted details', async () => {
      mockQueryBuilder.getCount.mockResolvedValue(1);
      mockPortfolioRepo.findOne.mockResolvedValue({
        ...mockTemplate,
        details: [
          { ...mockDetail, lineId: 2, name: 'Bond' },
          { ...mockDetail, lineId: 1, name: 'Equity' },
        ],
      });
      const result = await repository.findTemplateById('TPL001');
      expect(result).toBeDefined();
      expect(result!.details[0].name).toBe('Equity');
      expect(result!.details[1].name).toBe('Bond');
    });
  });

  describe('createTemplate', () => {
    it('should create portfolio and details in transaction', async () => {
      let callCount = 0;
      mockIdGenerator.generate.mockImplementation(() => {
        callCount++;
        return Promise.resolve(`ID-${callCount}`);
      });

      const result = await repository.createTemplate({
        name: 'New Template',
        companyId: 'CMP001',
        riskLevel: RiskLevel.LOW,
        details: [
          { lineId: 1, name: 'Bond Fund', weightage: 60 },
          { lineId: 2, name: 'Equity Fund', weightage: 40 },
        ],
      });

      expect(mockDataSource.transaction).toHaveBeenCalled();
      expect(mockPortfolioRepo.create).toHaveBeenCalled();
      expect(mockPortfolioRepo.save).toHaveBeenCalled();
      expect(mockDetailRepo.save).toHaveBeenCalled();
      expect(result).toBeDefined();
    });
  });

  describe('updateTemplate', () => {
    it('should update portfolio fields without details', async () => {
      mockPortfolioRepo.findOne.mockResolvedValue({
        ...mockTemplate,
        details: [mockDetail],
      });

      const result = await repository.updateTemplate('TPL001', {
        name: 'Updated Name',
      });

      expect(mockPortfolioRepo.update).toHaveBeenCalledWith(
        'TPL001',
        expect.objectContaining({ name: 'Updated Name' }),
      );
      expect(result).toBeDefined();
    });

    it('should replace details when provided', async () => {
      let callCount = 0;
      mockIdGenerator.generate.mockImplementation(() => {
        callCount++;
        return Promise.resolve(`NEW-${callCount}`);
      });
      mockPortfolioRepo.findOne.mockResolvedValue(mockTemplate);
      mockDetailRepo.save.mockResolvedValue([
        { ...mockDetail, lineId: 1, name: 'New Detail' },
      ]);

      const result = await repository.updateTemplate('TPL001', {
        details: [{ lineId: 1, name: 'New Detail', weightage: 100 }],
      });

      expect(mockDetailRepo.delete).toHaveBeenCalledWith({
        portfolioId: 'TPL001',
      });
      expect(result).toBeDefined();
    });

    it('should throw when template not found after update', async () => {
      mockPortfolioRepo.findOne.mockResolvedValue(null);

      await expect(
        repository.updateTemplate('NONEXIST', { name: 'Updated' }),
      ).rejects.toThrow('Template NONEXIST not found after update');
    });

    it('should update description field', async () => {
      mockPortfolioRepo.findOne.mockResolvedValue({
        ...mockTemplate,
        details: [mockDetail],
      });

      await repository.updateTemplate('TPL001', {
        description: 'Updated description',
      });

      expect(mockPortfolioRepo.update).toHaveBeenCalledWith(
        'TPL001',
        expect.objectContaining({ description: 'Updated description' }),
      );
    });

    it('should update riskLevel field', async () => {
      mockPortfolioRepo.findOne.mockResolvedValue({
        ...mockTemplate,
        details: [mockDetail],
      });

      await repository.updateTemplate('TPL001', {
        riskLevel: RiskLevel.HIGH,
      });

      expect(mockPortfolioRepo.update).toHaveBeenCalledWith(
        'TPL001',
        expect.objectContaining({ riskLevel: RiskLevel.HIGH }),
      );
    });

    it('should sort saved details by lineId when details are replaced', async () => {
      let callCount = 0;
      mockIdGenerator.generate.mockImplementation(() => {
        callCount++;
        return Promise.resolve(`NEW-${callCount}`);
      });
      mockPortfolioRepo.findOne.mockResolvedValue(mockTemplate);
      mockDetailRepo.save.mockResolvedValue([
        { ...mockDetail, lineId: 2, name: 'Second' },
        { ...mockDetail, lineId: 1, name: 'First' },
      ]);

      const result = await repository.updateTemplate('TPL001', {
        details: [
          { lineId: 2, name: 'Second', weightage: 50 },
          { lineId: 1, name: 'First', weightage: 50 },
        ],
      });

      expect(result.details[0].lineId).toBe(1);
      expect(result.details[1].lineId).toBe(2);
    });

    it('should use fetched portfolio details when details not replaced', async () => {
      mockPortfolioRepo.findOne.mockResolvedValue({
        ...mockTemplate,
        details: [
          { ...mockDetail, lineId: 3, name: 'Third' },
          { ...mockDetail, lineId: 1, name: 'First' },
        ],
      });

      const result = await repository.updateTemplate('TPL001', {
        name: 'Updated',
      });

      expect(result.details[0].lineId).toBe(1);
      expect(result.details[1].lineId).toBe(3);
    });

    it('should skip portfolio update when no fields to update', async () => {
      mockPortfolioRepo.findOne.mockResolvedValue({
        ...mockTemplate,
        details: [],
      });

      await repository.updateTemplate('TPL001', {
        details: undefined,
      });

      expect(mockPortfolioRepo.update).not.toHaveBeenCalled();
    });
  });

  describe('softDeleteTemplate', () => {
    it('should soft delete details and portfolio in transaction', async () => {
      await repository.softDeleteTemplate('TPL001');
      expect(mockDataSource.transaction).toHaveBeenCalled();
      expect(mockDetailRepo.softDelete).toHaveBeenCalledWith({
        portfolioId: 'TPL001',
      });
      expect(mockPortfolioRepo.softDelete).toHaveBeenCalledWith('TPL001');
    });
  });

  describe('templateExists', () => {
    it('should return true when template exists', async () => {
      mockQueryBuilder.getCount.mockResolvedValue(1);
      const result = await repository.templateExists('TPL001');
      expect(result).toBe(true);
    });

    it('should return false when template does not exist', async () => {
      mockQueryBuilder.getCount.mockResolvedValue(0);
      const result = await repository.templateExists('NONEXIST');
      expect(result).toBe(false);
    });
  });

  describe('copyTemplate', () => {
    it('should throw when source template not found', async () => {
      // findTemplateById returns null
      mockQueryBuilder.getCount.mockResolvedValue(0);
      await expect(repository.copyTemplate('NONEXIST', 'Copy')).rejects.toThrow(
        'Source template NONEXIST not found',
      );
    });

    it('should copy template with new name and description', async () => {
      // Mock findTemplateById to return a valid template
      mockQueryBuilder.getCount.mockResolvedValue(1);
      mockPortfolioRepo.findOne.mockResolvedValue({
        ...mockTemplate,
        details: [
          {
            ...mockDetail,
            weightage: new Decimal(0.4),
          },
        ],
      });

      // Mock createTemplate (called internally via transaction)
      let callCount = 0;
      mockIdGenerator.generate.mockImplementation(() => {
        callCount++;
        return Promise.resolve(`COPY-${callCount}`);
      });

      const result = await repository.copyTemplate(
        'TPL001',
        'Copied Template',
        'New description',
      );
      expect(result).toBeDefined();
      expect(mockDataSource.transaction).toHaveBeenCalled();
    });
  });
});
