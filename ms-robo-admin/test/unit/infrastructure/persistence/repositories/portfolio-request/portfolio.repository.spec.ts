import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { PortfolioRelationalRepository } from '@persistence/repositories/portfolio-request/portfolio.repository';
import { PortfolioEntity } from '@persistence/entities/portfolio/portfolio.entity';
import { RiskLevel } from '@persistence/entities/enums/holdings.enum';
import { ID_GENERATOR } from '@shared/constants/injection-tokens';
import {
  createMockQueryBuilder,
  createMockRepository,
  createMockIdGenerator,
} from '@test/helpers';
import { TEST_IPS } from '@test/fixtures/test-credentials';

describe('PortfolioRelationalRepository', () => {
  let repository: PortfolioRelationalRepository;
  let mockRepo: any;
  let mockQueryBuilder: any;
  let mockIdGenerator: any;

  const mockPortfolio: Partial<PortfolioEntity> = {
    id: 'PF001',
    name: 'Test Portfolio',
    description: 'A test portfolio',
    companyId: 'CMP001',
    riskLevel: RiskLevel.MEDIUM,
    agentId: null,
  };

  beforeEach(async () => {
    mockQueryBuilder = createMockQueryBuilder<PortfolioEntity>();
    mockQueryBuilder.getCount.mockResolvedValue(0);
    mockQueryBuilder.getRawMany.mockResolvedValue([]);
    mockQueryBuilder.getManyAndCount.mockResolvedValue([[], 0]);

    mockRepo = createMockRepository<PortfolioEntity>(mockQueryBuilder);
    mockRepo.create.mockImplementation((data: any) => data);
    mockRepo.save.mockImplementation((entity: any) => Promise.resolve(entity));

    mockIdGenerator = createMockIdGenerator();
    mockIdGenerator.generate.mockResolvedValue('PF-NEW');

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PortfolioRelationalRepository,
        {
          provide: getRepositoryToken(PortfolioEntity),
          useValue: mockRepo,
        },
        { provide: ID_GENERATOR, useValue: mockIdGenerator },
      ],
    }).compile();

    repository = module.get(PortfolioRelationalRepository);
  });

  describe('findById', () => {
    it('should return portfolio with relations', async () => {
      mockRepo.findOne.mockResolvedValue(mockPortfolio);
      const result = await repository.findById('PF001');
      expect(result).toEqual(mockPortfolio);
      expect(mockRepo.findOne).toHaveBeenCalledWith({
        where: { id: 'PF001' },
        relations: [
          'company',
          'details',
          'submission',
          'submission.answers',
          'submission.answers.question',
        ],
      });
    });
  });

  describe('findByIdWithSubmission', () => {
    it('should return portfolio with submission', async () => {
      const portfolioWithSub = {
        ...mockPortfolio,
        submission: { id: 'SUB001' },
      };
      mockRepo.findOne.mockResolvedValue(portfolioWithSub);
      const result = await repository.findByIdWithSubmission('PF001');
      expect(result).toEqual({
        portfolio: portfolioWithSub,
        submission: { id: 'SUB001' },
      });
    });

    it('should return null submission when portfolio has none', async () => {
      const portfolioNoSub = { ...mockPortfolio, submission: undefined };
      mockRepo.findOne.mockResolvedValue(portfolioNoSub);
      const result = await repository.findByIdWithSubmission('PF001');
      expect(result!.submission).toBeNull();
    });

    it('should return null when portfolio not found', async () => {
      mockRepo.findOne.mockResolvedValue(null);
      const result = await repository.findByIdWithSubmission('NONEXIST');
      expect(result).toBeNull();
    });
  });

  describe('findByRiskLevel', () => {
    it('should return portfolios by risk level', async () => {
      mockRepo.find.mockResolvedValue([mockPortfolio]);
      const result = await repository.findByRiskLevel(RiskLevel.BALANCED);
      expect(result).toEqual([mockPortfolio]);
      expect(mockRepo.find).toHaveBeenCalledWith({
        where: { riskLevel: RiskLevel.BALANCED },
        relations: ['company'],
      });
    });
  });

  describe('findByCompany', () => {
    it('should return portfolios by company', async () => {
      mockRepo.find.mockResolvedValue([mockPortfolio]);
      const result = await repository.findByCompany('CMP001');
      expect(result).toEqual([mockPortfolio]);
    });
  });

  describe('findByCompanyAndRiskLevel', () => {
    it('should return portfolio matching company and risk level', async () => {
      mockRepo.findOne.mockResolvedValue(mockPortfolio);
      const result = await repository.findByCompanyAndRiskLevel(
        'CMP001',
        RiskLevel.BALANCED,
      );
      expect(result).toEqual(mockPortfolio);
    });
  });

  describe('findModelPortfolioByCompanyAndRiskLevel', () => {
    it('should return null when no model portfolio found', async () => {
      mockQueryBuilder.getOne.mockResolvedValue(null);
      const result = await repository.findModelPortfolioByCompanyAndRiskLevel(
        'CMP001',
        RiskLevel.BALANCED,
      );
      expect(result).toBeNull();
    });

    it('should fetch full portfolio with details when found', async () => {
      mockQueryBuilder.getOne.mockResolvedValue({ id: 'PF001' });
      mockRepo.findOne.mockResolvedValue({ ...mockPortfolio, details: [] });
      const result = await repository.findModelPortfolioByCompanyAndRiskLevel(
        'CMP001',
        RiskLevel.BALANCED,
      );
      expect(result).toBeDefined();
      expect(mockRepo.findOne).toHaveBeenCalledWith({
        where: { id: 'PF001' },
        relations: ['details', 'details.instrument'],
      });
    });
  });

  describe('create', () => {
    it('should generate id and save portfolio', async () => {
      await repository.create({
        companyId: 'CMP001',
        riskLevel: RiskLevel.MEDIUM,
        name: 'New Portfolio',
        createdBy: 'admin',
      });
      expect(mockIdGenerator.generate).toHaveBeenCalled();
      expect(mockRepo.create).toHaveBeenCalledWith(
        expect.objectContaining({ id: 'PF-NEW', companyId: 'CMP001' }),
      );
      expect(mockRepo.save).toHaveBeenCalled();
    });
  });

  describe('findByUserId', () => {
    it('should return empty paginated result when no portfolios found', async () => {
      mockQueryBuilder.getCount.mockResolvedValue(0);
      mockQueryBuilder.getMany.mockResolvedValue([]);
      const result = await repository.findByUserId('USR001', {
        page: 1,
        limit: 10,
      });
      expect(result.data).toEqual([]);
      expect(result.total).toBe(0);
    });

    it('should return paginated portfolios', async () => {
      mockQueryBuilder.getCount.mockResolvedValue(1);
      mockQueryBuilder.getMany.mockResolvedValue([mockPortfolio]);

      const result = await repository.findByUserId('USR001', {
        page: 1,
        limit: 10,
      });
      expect(result.data).toHaveLength(1);
      expect(result.data[0].portfolio).toEqual(mockPortfolio);
    });

    it('should sort by name column', async () => {
      mockQueryBuilder.getCount.mockResolvedValue(0);
      mockQueryBuilder.getMany.mockResolvedValue([]);
      await repository.findByUserId('USR001', {
        page: 1,
        limit: 10,
        sortBy: 'name',
        sortOrder: 'ASC',
      });
      expect(mockQueryBuilder.orderBy).toHaveBeenCalledWith(
        'portfolio.name',
        'ASC',
      );
    });

    it('should sort by riskLevel column', async () => {
      mockQueryBuilder.getCount.mockResolvedValue(0);
      mockQueryBuilder.getMany.mockResolvedValue([]);
      await repository.findByUserId('USR001', {
        page: 1,
        limit: 10,
        sortBy: 'riskLevel',
      });
      expect(mockQueryBuilder.orderBy).toHaveBeenCalledWith(
        'portfolio.riskLevel',
        'DESC',
      );
    });
  });

  describe('findByIdWithRequestStatus', () => {
    it('should return null when portfolio not found', async () => {
      mockQueryBuilder.getRawOne.mockResolvedValue(null);
      const result = await repository.findByIdWithRequestStatus('NONEXIST');
      expect(result).toBeNull();
    });

    it('should return null when full portfolio not found', async () => {
      mockQueryBuilder.getRawOne.mockResolvedValue({
        portfolio_id: 'PF001',
        requestId: null,
        requestStatus: null,
      });
      mockRepo.findOne.mockResolvedValue(null);
      const result = await repository.findByIdWithRequestStatus('PF001');
      expect(result).toBeNull();
    });

    it('should return portfolio with userName', async () => {
      mockQueryBuilder.getRawOne.mockResolvedValue({
        portfolio_id: 'PF001',
        userName: 'John Doe',
      });
      mockRepo.findOne.mockResolvedValue(mockPortfolio);

      const result = await repository.findByIdWithRequestStatus('PF001');
      expect(result).toBeDefined();
      expect(result!.portfolio).toEqual(mockPortfolio);
      expect(result!.userName).toBe('John Doe');
    });
  });

  describe('isOwner', () => {
    it('should return true when user owns portfolio', async () => {
      mockQueryBuilder.getCount.mockResolvedValue(1);
      const result = await repository.isOwner('PF001', 'USR001');
      expect(result).toBe(true);
    });

    it('should return false when user does not own portfolio', async () => {
      mockQueryBuilder.getCount.mockResolvedValue(0);
      const result = await repository.isOwner('PF001', 'USR999');
      expect(result).toBe(false);
    });
  });

  describe('update', () => {
    it('should update portfolio fields', async () => {
      mockRepo.findOne.mockResolvedValue({ ...mockPortfolio });
      await repository.update('PF001', {
        name: 'Updated',
        description: 'Updated desc',
        riskLevel: RiskLevel.HIGH,
        updatedBy: 'admin',
        updatedIp: TEST_IPS.DEFAULT,
      });
      expect(mockRepo.update).toHaveBeenCalledWith(
        'PF001',
        expect.objectContaining({ name: 'Updated' }),
      );
    });

    it('should throw when portfolio not found after update', async () => {
      mockRepo.findOne.mockResolvedValue(null);
      await expect(
        repository.update('NONEXIST', { updatedBy: 'admin' }),
      ).rejects.toThrow('Portfolio NONEXIST not found after update');
    });
  });

  describe('softDelete', () => {
    it('should soft delete portfolio', async () => {
      await repository.softDelete('PF001');
      expect(mockRepo.softDelete).toHaveBeenCalledWith('PF001');
    });
  });

  describe('countByUserId', () => {
    it('should return count of user portfolios', async () => {
      mockQueryBuilder.getCount.mockResolvedValue(3);
      const result = await repository.countByUserId('USR001');
      expect(result).toBe(3);
    });
  });

  describe('findAllPaginated', () => {
    it('should return empty paginated result when no portfolios found', async () => {
      mockQueryBuilder.getCount.mockResolvedValue(0);
      mockQueryBuilder.getRawMany.mockResolvedValue([]);

      const result = await repository.findAllPaginated({
        page: 1,
        limit: 20,
      });

      expect(result.data).toEqual([]);
      expect(result.total).toBe(0);
      expect(result.page).toBe(1);
      expect(result.limit).toBe(20);
      expect(result.totalPages).toBe(0);
    });

    it('should return paginated result with portfolio data', async () => {
      const rawResults = [
        {
          portfolio_id: 'PF001',
          portfolio_name: 'Growth Portfolio',
          portfolio_description: 'High growth',
          portfolio_risk_level: RiskLevel.HIGH,
          portfolio_company_id: 'CMP001',
          portfolio_created_at: new Date(),
          portfolio_updated_at: new Date(),
          userName: 'John Doe',
        },
      ];

      mockQueryBuilder.getCount.mockResolvedValue(1);
      mockQueryBuilder.getRawMany.mockResolvedValue(rawResults);

      const result = await repository.findAllPaginated({
        page: 1,
        limit: 20,
      });

      expect(result.data).toHaveLength(1);
      expect(result.data[0].portfolio.id).toBe('PF001');
      expect(result.data[0].userName).toBe('John Doe');
      expect(result.total).toBe(1);
    });

    it('should apply search filter', async () => {
      mockQueryBuilder.getCount.mockResolvedValue(0);
      mockQueryBuilder.getRawMany.mockResolvedValue([]);

      await repository.findAllPaginated({
        page: 1,
        limit: 20,
        search: 'Growth',
      });

      expect(mockQueryBuilder.andWhere).toHaveBeenCalledWith(
        expect.stringContaining('ILIKE :search'),
        { search: '%Growth%' },
      );
    });

    it('should apply riskLevel filter', async () => {
      mockQueryBuilder.getCount.mockResolvedValue(0);
      mockQueryBuilder.getRawMany.mockResolvedValue([]);

      await repository.findAllPaginated({
        page: 1,
        limit: 20,
        riskLevel: 'high',
      });

      expect(mockQueryBuilder.andWhere).toHaveBeenCalledWith(
        'portfolio.riskLevel = :riskLevel',
        { riskLevel: 'high' },
      );
    });

    it('should apply companyId filter', async () => {
      mockQueryBuilder.getCount.mockResolvedValue(0);
      mockQueryBuilder.getRawMany.mockResolvedValue([]);

      await repository.findAllPaginated({
        page: 1,
        limit: 20,
        companyId: 'CMP001',
      });

      expect(mockQueryBuilder.andWhere).toHaveBeenCalledWith(
        'portfolio.companyId = :companyId',
        { companyId: 'CMP001' },
      );
    });

    it('should sort by name column', async () => {
      mockQueryBuilder.getCount.mockResolvedValue(0);
      mockQueryBuilder.getRawMany.mockResolvedValue([]);

      await repository.findAllPaginated({
        page: 1,
        limit: 20,
        sortBy: 'name',
        sortOrder: 'ASC',
      });

      expect(mockQueryBuilder.orderBy).toHaveBeenCalledWith(
        'portfolio.name',
        'ASC',
      );
    });

    it('should default to createdAt sort for unknown sortBy', async () => {
      mockQueryBuilder.getCount.mockResolvedValue(0);
      mockQueryBuilder.getRawMany.mockResolvedValue([]);

      await repository.findAllPaginated({
        page: 1,
        limit: 20,
        sortBy: 'unknown',
      });

      expect(mockQueryBuilder.orderBy).toHaveBeenCalledWith(
        'portfolio.createdAt',
        'DESC',
      );
    });

    it('should calculate totalPages correctly', async () => {
      mockQueryBuilder.getCount.mockResolvedValue(45);
      mockQueryBuilder.getRawMany.mockResolvedValue([]);

      const result = await repository.findAllPaginated({
        page: 1,
        limit: 20,
      });

      expect(result.totalPages).toBe(3);
    });

    it('should apply pagination skip and take', async () => {
      mockQueryBuilder.getCount.mockResolvedValue(0);
      mockQueryBuilder.getRawMany.mockResolvedValue([]);

      await repository.findAllPaginated({
        page: 3,
        limit: 10,
      });

      expect(mockQueryBuilder.skip).toHaveBeenCalledWith(20);
      expect(mockQueryBuilder.take).toHaveBeenCalledWith(10);
    });
  });
});
