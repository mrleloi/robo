import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { GoalRelationalRepository } from '@persistence/repositories/portfolio-request/goal.repository';
import { GoalEntity } from '@persistence/entities/portfolio/goal.entity';
import { ID_GENERATOR } from '@shared/constants/injection-tokens';
import { Decimal } from 'decimal.js';
import { createMockRepository, createMockIdGenerator } from '@test/helpers';
import { TEST_IPS } from '@test/fixtures/test-credentials';

describe('GoalRelationalRepository', () => {
  let repository: GoalRelationalRepository;
  let mockRepo: any;
  let mockIdGenerator: any;

  const mockGoal: Partial<GoalEntity> = {
    id: 'GOAL001',
    portfolioId: 'PF001',
    name: 'Retirement Fund',
    targetAmount: new Decimal(1000000),
    targetYear: 2040,
    currentValue: new Decimal(0),
  };

  beforeEach(async () => {
    mockRepo = createMockRepository<GoalEntity>();
    mockRepo.create.mockImplementation((data: any) => data);
    mockRepo.save.mockImplementation((entity: any) => Promise.resolve(entity));

    mockIdGenerator = createMockIdGenerator();
    mockIdGenerator.generate.mockResolvedValue('GOAL-NEW');

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        GoalRelationalRepository,
        {
          provide: getRepositoryToken(GoalEntity),
          useValue: mockRepo,
        },
        { provide: ID_GENERATOR, useValue: mockIdGenerator },
      ],
    }).compile();

    repository = module.get(GoalRelationalRepository);
  });

  describe('findById', () => {
    it('should return goal with relations', async () => {
      mockRepo.findOne.mockResolvedValue(mockGoal);
      const result = await repository.findById('GOAL001');
      expect(result).toEqual(mockGoal);
      expect(mockRepo.findOne).toHaveBeenCalledWith({
        where: { id: 'GOAL001', deletedAt: expect.anything() },
        relations: ['portfolio'],
      });
    });

    it('should return null when not found', async () => {
      mockRepo.findOne.mockResolvedValue(null);
      const result = await repository.findById('NONEXIST');
      expect(result).toBeNull();
    });
  });

  describe('findByPortfolioId', () => {
    it('should return goal by portfolio id', async () => {
      mockRepo.findOne.mockResolvedValue(mockGoal);
      const result = await repository.findByPortfolioId('PF001');
      expect(result).toEqual(mockGoal);
      expect(mockRepo.findOne).toHaveBeenCalledWith({
        where: { portfolioId: 'PF001', deletedAt: expect.anything() },
      });
    });
  });

  describe('create', () => {
    it('should generate id and save goal', async () => {
      const data = {
        portfolioId: 'PF001',
        name: 'New Goal',
        investmentPurpose: 'retirement' as any,
        targetAmount: new Decimal(500000),
        targetYear: 2035,
        withdrawalMethod: 'lump_sum' as any,
        createdBy: 'admin',
      };

      await repository.create(data);
      expect(mockIdGenerator.generate).toHaveBeenCalled();
      expect(mockRepo.create).toHaveBeenCalledWith(
        expect.objectContaining({
          id: 'GOAL-NEW',
          portfolioId: 'PF001',
          currentValue: expect.any(Decimal),
        }),
      );
      expect(mockRepo.save).toHaveBeenCalled();
    });

    it('should use default values for optional fields', async () => {
      const data = {
        portfolioId: 'PF001',
        name: 'Simple Goal',
        investmentPurpose: 'education' as any,
        targetAmount: new Decimal(100000),
        targetYear: 2030,
        withdrawalMethod: 'periodic' as any,
        createdBy: 'user',
      };

      await repository.create(data);
      expect(mockRepo.create).toHaveBeenCalledWith(
        expect.objectContaining({
          topUpAmount: expect.any(Decimal),
          annualContribution: expect.any(Decimal),
          contributionUntilYear: null,
          withdrawalPeriodYears: null,
          createdIp: '127.0.0.1',
        }),
      );
    });
  });

  describe('update', () => {
    it('should update goal fields', async () => {
      mockRepo.findOne.mockResolvedValue({ ...mockGoal });
      await repository.update('GOAL001', {
        name: 'Updated Goal',
        targetAmount: new Decimal(2000000),
        targetYear: 2045,
        updatedBy: 'admin',
        updatedIp: TEST_IPS.DEFAULT,
      });
      expect(mockRepo.update).toHaveBeenCalledWith(
        'GOAL001',
        expect.objectContaining({
          name: 'Updated Goal',
          targetAmount: new Decimal(2000000),
          targetYear: 2045,
        }),
      );
    });

    it('should update all optional fields', async () => {
      mockRepo.findOne.mockResolvedValue({ ...mockGoal });
      await repository.update('GOAL001', {
        investmentPurpose: 'education' as any,
        currentValue: new Decimal(50000),
        topUpAmount: new Decimal(1000),
        annualContribution: new Decimal(12000),
        contributionUntilYear: 2035,
        withdrawalMethod: 'periodic' as any,
        withdrawalPeriodYears: 10,
        updatedBy: 'admin',
      });
      expect(mockRepo.update).toHaveBeenCalledWith(
        'GOAL001',
        expect.objectContaining({
          investmentPurpose: 'education',
          currentValue: new Decimal(50000),
          topUpAmount: new Decimal(1000),
          annualContribution: new Decimal(12000),
          contributionUntilYear: 2035,
          withdrawalPeriodYears: 10,
        }),
      );
    });

    it('should throw when goal not found after update', async () => {
      mockRepo.findOne.mockResolvedValue(null);
      await expect(
        repository.update('NONEXIST', { updatedBy: 'admin' }),
      ).rejects.toThrow('Goal NONEXIST not found after update');
    });
  });

  describe('softDelete', () => {
    it('should soft delete goal', async () => {
      await repository.softDelete('GOAL001');
      expect(mockRepo.softDelete).toHaveBeenCalledWith('GOAL001');
    });
  });
});
