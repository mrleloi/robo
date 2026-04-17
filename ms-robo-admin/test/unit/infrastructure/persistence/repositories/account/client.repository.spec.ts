import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { ClientRelationalRepository } from '@persistence/repositories/account/client.repository';
import { ClientEntity } from '@persistence/entities';
import { createMockRepository } from '@test/helpers';

describe('ClientRelationalRepository', () => {
  let repository: ClientRelationalRepository;
  let mockRepo: any;

  const mockEntity: Partial<ClientEntity> = {
    id: 'CLT001',
    name: 'Test Client',
    nric: 'S1234567A',
    userId: 'USR001',
  };

  beforeEach(async () => {
    mockRepo = createMockRepository<ClientEntity>();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ClientRelationalRepository,
        { provide: getRepositoryToken(ClientEntity), useValue: mockRepo },
      ],
    }).compile();

    repository = module.get(ClientRelationalRepository);
  });

  describe('findById', () => {
    it('should return entity when found', async () => {
      mockRepo.findOne.mockResolvedValue(mockEntity);
      expect(await repository.findById('CLT001')).toEqual(mockEntity);
    });
  });

  describe('findByName', () => {
    it('should return entity by name', async () => {
      mockRepo.findOne.mockResolvedValue(mockEntity);
      expect(await repository.findByName('Test Client')).toEqual(mockEntity);
    });
  });

  describe('findByNric', () => {
    it('should return entity by NRIC', async () => {
      mockRepo.findOne.mockResolvedValue(mockEntity);
      expect(await repository.findByNric('S1234567A')).toEqual(mockEntity);
    });
  });

  describe('findByUser', () => {
    it('should return client by userId', async () => {
      mockRepo.findOne.mockResolvedValue(mockEntity);
      expect(await repository.findByUser('USR001')).toEqual(mockEntity);
    });
  });

  describe('findAll', () => {
    it('should return all clients', async () => {
      mockRepo.find.mockResolvedValue([mockEntity]);
      expect(await repository.findAll()).toEqual([mockEntity]);
    });

    it('should apply skip and take', async () => {
      mockRepo.find.mockResolvedValue([]);
      await repository.findAll({ skip: 5, take: 10 });
      expect(mockRepo.find).toHaveBeenCalledWith(
        expect.objectContaining({ skip: 5, take: 10 }),
      );
    });
  });

  describe('create', () => {
    it('should create and save', async () => {
      mockRepo.create.mockReturnValue(mockEntity);
      mockRepo.save.mockResolvedValue(mockEntity);
      expect(await repository.create({ name: 'Test' })).toEqual(mockEntity);
    });
  });

  describe('update', () => {
    it('should update and return entity', async () => {
      const updated = { ...mockEntity, name: 'Updated' };
      mockRepo.update.mockResolvedValue(undefined);
      mockRepo.findOne.mockResolvedValue(updated);
      expect(await repository.update('CLT001', { name: 'Updated' })).toEqual(
        updated,
      );
    });

    it('should throw when not found after update', async () => {
      mockRepo.update.mockResolvedValue(undefined);
      mockRepo.findOne.mockResolvedValue(null);
      await expect(repository.update('X', {})).rejects.toThrow(
        'Client X not found after update',
      );
    });
  });

  describe('softDelete', () => {
    it('should soft delete', async () => {
      await repository.softDelete('CLT001');
      expect(mockRepo.softDelete).toHaveBeenCalledWith('CLT001');
    });
  });

  describe('findWithFilters', () => {
    let mockQueryBuilder: any;

    beforeEach(() => {
      mockQueryBuilder = {
        andWhere: jest.fn().mockReturnThis(),
        orderBy: jest.fn().mockReturnThis(),
        skip: jest.fn().mockReturnThis(),
        take: jest.fn().mockReturnThis(),
        getManyAndCount: jest.fn().mockResolvedValue([[], 0]),
      };
      mockRepo.createQueryBuilder = jest.fn().mockReturnValue(mockQueryBuilder);
    });

    it('should return paginated results with defaults', async () => {
      const clients = [mockEntity];
      mockQueryBuilder.getManyAndCount.mockResolvedValue([clients, 1]);

      const result = await repository.findWithFilters({});

      expect(result.data).toEqual(clients);
      expect(result.total).toBe(1);
      expect(result.page).toBe(1);
      expect(result.limit).toBe(20);
      expect(result.totalPages).toBe(1);
      expect(result.hasNextPage).toBe(false);
      expect(result.hasPreviousPage).toBe(false);
    });

    it('should apply search filter with ILIKE', async () => {
      mockQueryBuilder.getManyAndCount.mockResolvedValue([[], 0]);

      await repository.findWithFilters({ search: 'John' });

      expect(mockQueryBuilder.andWhere).toHaveBeenCalledWith(
        '(client.name ILIKE :search OR client.shortName ILIKE :search OR client.nric ILIKE :search)',
        { search: '%John%' },
      );
    });

    it('should apply status filter', async () => {
      mockQueryBuilder.getManyAndCount.mockResolvedValue([[], 0]);

      await repository.findWithFilters({ status: 'active' as any });

      expect(mockQueryBuilder.andWhere).toHaveBeenCalledWith(
        'client.status = :status',
        { status: 'active' },
      );
    });

    it('should apply pagination', async () => {
      mockQueryBuilder.getManyAndCount.mockResolvedValue([[], 0]);

      await repository.findWithFilters({}, { page: 3, limit: 10 });

      expect(mockQueryBuilder.skip).toHaveBeenCalledWith(20);
      expect(mockQueryBuilder.take).toHaveBeenCalledWith(10);
    });

    it('should apply sorting with allowed columns', async () => {
      mockQueryBuilder.getManyAndCount.mockResolvedValue([[], 0]);

      await repository.findWithFilters(
        {},
        { sortBy: 'name', sortOrder: 'ASC' },
      );

      expect(mockQueryBuilder.orderBy).toHaveBeenCalledWith(
        'client.name',
        'ASC',
      );
    });

    it('should fallback to createdAt for invalid sortBy', async () => {
      mockQueryBuilder.getManyAndCount.mockResolvedValue([[], 0]);

      await repository.findWithFilters({}, { sortBy: 'invalidColumn' });

      expect(mockQueryBuilder.orderBy).toHaveBeenCalledWith(
        'client.createdAt',
        'DESC',
      );
    });

    it('should calculate hasNextPage correctly', async () => {
      mockQueryBuilder.getManyAndCount.mockResolvedValue([[mockEntity], 25]);

      const result = await repository.findWithFilters(
        {},
        { page: 1, limit: 10 },
      );

      expect(result.hasNextPage).toBe(true);
      expect(result.totalPages).toBe(3);
    });

    it('should calculate hasPreviousPage correctly', async () => {
      mockQueryBuilder.getManyAndCount.mockResolvedValue([[], 25]);

      const result = await repository.findWithFilters(
        {},
        { page: 2, limit: 10 },
      );

      expect(result.hasPreviousPage).toBe(true);
    });
  });
});
