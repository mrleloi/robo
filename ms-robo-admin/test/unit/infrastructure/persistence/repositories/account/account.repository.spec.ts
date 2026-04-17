import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { AccountRelationalRepository } from '@persistence/repositories/account/account.repository';
import { AccountEntity, EntityStatus } from '@persistence/entities';
import { createMockRepository, createMockQueryBuilder } from '@test/helpers';

describe('AccountRelationalRepository', () => {
  let repository: AccountRelationalRepository;
  let mockRepo: any;
  let mockQueryBuilder: any;

  const mockEntity: Partial<AccountEntity> = {
    id: 'ACC001',
    name: 'Test Account',
    agentId: 'AGT001',
    status: EntityStatus.ACTIVE,
  };

  beforeEach(async () => {
    mockQueryBuilder = createMockQueryBuilder<AccountEntity>();
    mockRepo = createMockRepository<AccountEntity>(mockQueryBuilder);

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AccountRelationalRepository,
        {
          provide: getRepositoryToken(AccountEntity),
          useValue: mockRepo,
        },
      ],
    }).compile();

    repository = module.get(AccountRelationalRepository);
  });

  describe('findById', () => {
    it('should return entity with relations', async () => {
      mockRepo.findOne.mockResolvedValue(mockEntity);
      const result = await repository.findById('ACC001');
      expect(result).toEqual(mockEntity);
      expect(mockRepo.findOne).toHaveBeenCalledWith({
        where: { id: 'ACC001' },
        relations: ['agent', 'accountGroup'],
      });
    });
  });

  describe('findByName', () => {
    it('should return entity by name', async () => {
      mockRepo.findOne.mockResolvedValue(mockEntity);
      const result = await repository.findByName('Test Account');
      expect(result).toEqual(mockEntity);
    });
  });

  describe('findByAgent', () => {
    it('should return accounts for an agent', async () => {
      mockRepo.find.mockResolvedValue([mockEntity]);
      const result = await repository.findByAgent('AGT001');
      expect(result).toEqual([mockEntity]);
    });
  });

  describe('findByStatus', () => {
    it('should return accounts by status', async () => {
      mockRepo.find.mockResolvedValue([mockEntity]);
      const result = await repository.findByStatus(EntityStatus.ACTIVE);
      expect(result).toEqual([mockEntity]);
    });
  });

  describe('findDefaultByUserId', () => {
    it('should return default account for user', async () => {
      mockQueryBuilder.getOne.mockResolvedValue(mockEntity);
      const result = await repository.findDefaultByUserId('USR001');
      expect(result).toEqual(mockEntity);
    });
  });

  describe('isOwnedByUser', () => {
    it('should return true when account is owned by user', async () => {
      mockQueryBuilder.getCount.mockResolvedValue(1);
      const result = await repository.isOwnedByUser('ACC001', 'USR001');
      expect(result).toBe(true);
    });

    it('should return false when account is not owned by user', async () => {
      mockQueryBuilder.getCount.mockResolvedValue(0);
      const result = await repository.isOwnedByUser('ACC001', 'USR999');
      expect(result).toBe(false);
    });
  });

  describe('findAll', () => {
    it('should return all accounts', async () => {
      mockRepo.find.mockResolvedValue([mockEntity]);
      const result = await repository.findAll();
      expect(result).toEqual([mockEntity]);
    });

    it('should apply skip and take', async () => {
      mockRepo.find.mockResolvedValue([]);
      await repository.findAll({ skip: 10, take: 20 });
      expect(mockRepo.find).toHaveBeenCalledWith(
        expect.objectContaining({ skip: 10, take: 20 }),
      );
    });
  });

  describe('create', () => {
    it('should create and save entity', async () => {
      mockRepo.create.mockReturnValue(mockEntity);
      mockRepo.save.mockResolvedValue(mockEntity);
      const result = await repository.create({ name: 'Test' });
      expect(result).toEqual(mockEntity);
    });
  });

  describe('update', () => {
    it('should update and return entity', async () => {
      const updated = { ...mockEntity, name: 'Updated' };
      mockRepo.update.mockResolvedValue(undefined);
      mockRepo.findOne.mockResolvedValue(updated);
      const result = await repository.update('ACC001', { name: 'Updated' });
      expect(result).toEqual(updated);
    });

    it('should throw when not found after update', async () => {
      mockRepo.update.mockResolvedValue(undefined);
      mockRepo.findOne.mockResolvedValue(null);
      await expect(repository.update('X', {})).rejects.toThrow(
        'Account X not found after update',
      );
    });
  });

  describe('softDelete', () => {
    it('should soft delete entity', async () => {
      await repository.softDelete('ACC001');
      expect(mockRepo.softDelete).toHaveBeenCalledWith('ACC001');
    });
  });

  describe('findByUserIdWithPortfolios', () => {
    it('should return accounts with portfolio data', async () => {
      mockQueryBuilder.getRawMany.mockResolvedValue([
        {
          accountId: 'ACC001',
          accountName: 'Test Account',
          accountStatus: EntityStatus.ACTIVE,
          portfolioId: 'PORT001',
          portfolioName: 'Growth',
          portfolioRiskLevel: 5,
        },
      ]);

      const result = await repository.findByUserIdWithPortfolios('USR001');

      expect(result).toHaveLength(1);
      expect(result[0].id).toBe('ACC001');
      expect(result[0].portfolio).toEqual({
        id: 'PORT001',
        name: 'Growth',
        riskLevel: 5,
      });
    });

    it('should handle accounts without portfolios', async () => {
      mockQueryBuilder.getRawMany.mockResolvedValue([
        {
          accountId: 'ACC001',
          accountName: 'Test Account',
          accountStatus: EntityStatus.ACTIVE,
          portfolioId: null,
          portfolioName: null,
          portfolioRiskLevel: null,
        },
      ]);

      const result = await repository.findByUserIdWithPortfolios('USR001');

      expect(result).toHaveLength(1);
      expect(result[0].portfolio).toBeNull();
    });

    it('should deduplicate accounts with multiple submissions', async () => {
      mockQueryBuilder.getRawMany.mockResolvedValue([
        {
          accountId: 'ACC001',
          accountName: 'Test Account',
          accountStatus: EntityStatus.ACTIVE,
          portfolioId: 'PORT001',
          portfolioName: 'Growth',
          portfolioRiskLevel: 5,
        },
        {
          accountId: 'ACC001',
          accountName: 'Test Account',
          accountStatus: EntityStatus.ACTIVE,
          portfolioId: 'PORT002',
          portfolioName: 'Income',
          portfolioRiskLevel: 3,
        },
      ]);

      const result = await repository.findByUserIdWithPortfolios('USR001');

      // Should only have one entry for ACC001 (first one wins)
      expect(result).toHaveLength(1);
      expect(result[0].portfolio?.id).toBe('PORT001');
    });
  });
});
