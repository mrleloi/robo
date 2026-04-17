import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { AccountGroupRelationalRepository } from '@persistence/repositories/account/account-group.repository';
import { AccountGroupEntity } from '@persistence/entities';

describe('AccountGroupRelationalRepository', () => {
  let repository: AccountGroupRelationalRepository;
  let mockRepo: any;
  let mockQueryBuilder: any;

  const mockEntity: Partial<AccountGroupEntity> = {
    id: 'GRP001',
    name: 'Default Group',
    createdAt: new Date('2024-01-01'),
  };

  beforeEach(async () => {
    mockQueryBuilder = {
      andWhere: jest.fn().mockReturnThis(),
      orderBy: jest.fn().mockReturnThis(),
      addOrderBy: jest.fn().mockReturnThis(),
      skip: jest.fn().mockReturnThis(),
      take: jest.fn().mockReturnThis(),
      getMany: jest.fn(),
    };

    mockRepo = {
      findOne: jest.fn(),
      find: jest.fn(),
      create: jest.fn(),
      save: jest.fn(),
      update: jest.fn(),
      softDelete: jest.fn(),
      createQueryBuilder: jest.fn(() => mockQueryBuilder),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AccountGroupRelationalRepository,
        { provide: getRepositoryToken(AccountGroupEntity), useValue: mockRepo },
      ],
    }).compile();

    repository = module.get(AccountGroupRelationalRepository);
  });

  describe('findById', () => {
    it('should return entity', async () => {
      mockRepo.findOne.mockResolvedValue(mockEntity);
      expect(await repository.findById('GRP001')).toEqual(mockEntity);
    });
  });

  describe('findByName', () => {
    it('should return entity by name', async () => {
      mockRepo.findOne.mockResolvedValue(mockEntity);
      expect(await repository.findByName('Default Group')).toEqual(mockEntity);
    });
  });

  describe('findDefault', () => {
    it('should return the first created group', async () => {
      mockRepo.find.mockResolvedValue([mockEntity]);
      expect(await repository.findDefault()).toEqual(mockEntity);
    });

    it('should return null when no groups exist', async () => {
      mockRepo.find.mockResolvedValue([]);
      expect(await repository.findDefault()).toBeNull();
    });
  });

  describe('findAll', () => {
    it('should return all groups', async () => {
      mockRepo.find.mockResolvedValue([mockEntity]);
      expect(await repository.findAll()).toEqual([mockEntity]);
    });
  });

  describe('findAllWithPagination', () => {
    it('should apply pagination with default sorting', async () => {
      mockQueryBuilder.getMany.mockResolvedValue([mockEntity]);
      await repository.findAllWithPagination({
        paginationOptions: { page: 1, limit: 10 },
      });
      expect(mockQueryBuilder.orderBy).toHaveBeenCalledWith(
        'accountGroup.createdAt',
        'DESC',
      );
      expect(mockQueryBuilder.skip).toHaveBeenCalledWith(0);
      expect(mockQueryBuilder.take).toHaveBeenCalledWith(10);
    });

    it('should apply filters', async () => {
      mockQueryBuilder.getMany.mockResolvedValue([]);
      await repository.findAllWithPagination({
        paginationOptions: { page: 1, limit: 10 },
        filterOptions: { category: 'RETAIL', tradeSource: 'INTERNAL' },
      });
      expect(mockQueryBuilder.andWhere).toHaveBeenCalledTimes(2);
    });

    it('should apply custom sorting', async () => {
      mockQueryBuilder.getMany.mockResolvedValue([]);
      await repository.findAllWithPagination({
        paginationOptions: { page: 1, limit: 10 },
        sortOptions: [
          { orderBy: 'name', order: 'ASC' },
          { orderBy: 'createdAt', order: 'DESC' },
        ],
      });
      expect(mockQueryBuilder.orderBy).toHaveBeenCalledWith(
        'accountGroup.name',
        'ASC',
      );
      expect(mockQueryBuilder.addOrderBy).toHaveBeenCalledWith(
        'accountGroup.createdAt',
        'DESC',
      );
    });
  });

  describe('create', () => {
    it('should create and save', async () => {
      mockRepo.create.mockReturnValue(mockEntity);
      mockRepo.save.mockResolvedValue(mockEntity);
      expect(await repository.create({ name: 'New' })).toEqual(mockEntity);
    });
  });

  describe('update', () => {
    it('should update and return entity', async () => {
      const updated = { ...mockEntity, name: 'Updated' };
      mockRepo.update.mockResolvedValue(undefined);
      mockRepo.findOne.mockResolvedValue(updated);
      expect(await repository.update('GRP001', { name: 'Updated' })).toEqual(
        updated,
      );
    });

    it('should throw when not found', async () => {
      mockRepo.update.mockResolvedValue(undefined);
      mockRepo.findOne.mockResolvedValue(null);
      await expect(repository.update('X', {})).rejects.toThrow(
        'AccountGroup X not found after update',
      );
    });
  });

  describe('softDelete', () => {
    it('should soft delete', async () => {
      await repository.softDelete('GRP001');
      expect(mockRepo.softDelete).toHaveBeenCalledWith('GRP001');
    });
  });
});
