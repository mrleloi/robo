import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { AccountRelationalRepository } from '@persistence/repositories/account/account.repository';
import { AccountEntity, EntityStatus } from '@persistence/entities';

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
    mockQueryBuilder = {
      innerJoin: jest.fn().mockReturnThis(),
      leftJoin: jest.fn().mockReturnThis(),
      where: jest.fn().mockReturnThis(),
      andWhere: jest.fn().mockReturnThis(),
      orderBy: jest.fn().mockReturnThis(),
      select: jest.fn().mockReturnThis(),
      addSelect: jest.fn().mockReturnThis(),
      from: jest.fn().mockReturnThis(),
      getOne: jest.fn(),
      getCount: jest.fn(),
      getRawMany: jest.fn(),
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
        createQueryBuilder: jest.fn(() => mockQueryBuilder),
      },
    };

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
    it('should return accounts paired with portfolios via submissions', async () => {
      const now = new Date();
      mockQueryBuilder.getRawMany
        // Step 1: accounts
        .mockResolvedValueOnce([
          {
            id: 'ACC001',
            name: 'Account 1',
            status: EntityStatus.ACTIVE,
            createdAt: now,
          },
        ])
        // Step 2: portfolios
        .mockResolvedValueOnce([
          { id: 'PORT001', name: 'Growth', riskLevel: 'high', createdAt: now },
        ])
        // Step 3: submission links
        .mockResolvedValueOnce([
          { accountId: 'ACC001', portfolioId: 'PORT001' },
        ]);

      const result = await repository.findByUserIdWithPortfolios('USR001');

      expect(result).toHaveLength(1);
      expect(result[0].id).toBe('ACC001');
      expect(result[0].portfolio).toEqual({
        id: 'PORT001',
        name: 'Growth',
        riskLevel: 'high',
      });
    });

    it('should return empty portfolios when no portfolios exist', async () => {
      mockQueryBuilder.getRawMany
        .mockResolvedValueOnce([
          {
            id: 'ACC001',
            name: 'Account 1',
            status: EntityStatus.ACTIVE,
            createdAt: new Date(),
          },
        ])
        .mockResolvedValueOnce([]); // no portfolios

      const result = await repository.findByUserIdWithPortfolios('USR001');

      expect(result).toHaveLength(1);
      expect(result[0].portfolio).toBeNull();
    });

    it('should match unlinked portfolios to accounts by creation time', async () => {
      const t1 = new Date('2024-01-01T10:00:00Z');
      const t2 = new Date('2024-01-01T10:00:01Z');
      mockQueryBuilder.getRawMany
        .mockResolvedValueOnce([
          {
            id: 'ACC002',
            name: 'Account 2',
            status: EntityStatus.ACTIVE,
            createdAt: t1,
          },
        ])
        .mockResolvedValueOnce([
          {
            id: 'PORT002',
            name: 'Moderate',
            riskLevel: 'medium',
            createdAt: t2,
          },
        ])
        .mockResolvedValueOnce([]); // no submission links

      const result = await repository.findByUserIdWithPortfolios('USR001');

      expect(result).toHaveLength(1);
      expect(result[0].id).toBe('ACC002');
      expect(result[0].portfolio?.id).toBe('PORT002');
    });
  });
});
