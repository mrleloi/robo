import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { UsersRelationalRepository } from '@persistence/repositories/identity/user.repository';
import { UserEntity } from '@persistence/entities';
import { TEST_PASSWORDS } from '@test/fixtures/test-credentials';

describe('UsersRelationalRepository', () => {
  let repository: UsersRelationalRepository;
  let mockRepo: any;
  let mockQueryBuilder: any;

  const mockUserEntity: Partial<UserEntity> = {
    id: 'USR001',
    username: 'testuser',
    password: TEST_PASSWORDS.HASHED_LOWER,
    roleId: 'ROLE001',
    firstName: 'John',
    lastName: 'Doe',
    companyId: 'COMP001',
    contactId: 'CONT001',
    createdAt: new Date('2024-01-01'),
    updatedAt: new Date('2024-01-02'),
    deletedAt: undefined,
  };

  beforeEach(async () => {
    mockQueryBuilder = {
      where: jest.fn().mockReturnThis(),
      getOne: jest.fn(),
    };

    mockRepo = {
      findOne: jest.fn(),
      find: jest.fn(),
      create: jest.fn((data: any) => data),
      save: jest.fn(),
      softDelete: jest.fn(),
      count: jest.fn(),
      createQueryBuilder: jest.fn(() => mockQueryBuilder),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UsersRelationalRepository,
        { provide: getRepositoryToken(UserEntity), useValue: mockRepo },
      ],
    }).compile();

    repository = module.get(UsersRelationalRepository);
  });

  describe('findById', () => {
    it('should return mapped domain user when found', async () => {
      mockRepo.findOne.mockResolvedValue(mockUserEntity);
      const result = await repository.findById('USR001');
      expect(result).not.toBeNull();
      expect(result?.id).toBe('USR001');
    });

    it('should return null when not found', async () => {
      mockRepo.findOne.mockResolvedValue(null);
      expect(await repository.findById('NOTEXIST')).toBeNull();
    });
  });

  describe('findByIds', () => {
    it('should return mapped domain users', async () => {
      mockRepo.find.mockResolvedValue([mockUserEntity]);
      const result = await repository.findByIds(['USR001']);
      expect(result).toHaveLength(1);
    });
  });

  describe('findByUsername', () => {
    it('should return user by username (case insensitive)', async () => {
      mockQueryBuilder.getOne.mockResolvedValue(mockUserEntity);
      const result = await repository.findByUsername('testuser');
      expect(result).not.toBeNull();
      expect(mockQueryBuilder.where).toHaveBeenCalledWith(
        'LOWER(user.username) = LOWER(:username)',
        { username: 'testuser' },
      );
    });

    it('should return null for empty username', async () => {
      expect(await repository.findByUsername('')).toBeNull();
    });
  });

  describe('findManyWithPagination', () => {
    it('should return paginated users', async () => {
      mockRepo.find.mockResolvedValue([mockUserEntity]);
      const result = await repository.findManyWithPagination({
        paginationOptions: { page: 1, limit: 10 },
      });
      expect(result).toHaveLength(1);
      expect(mockRepo.find).toHaveBeenCalledWith(
        expect.objectContaining({ skip: 0, take: 10 }),
      );
    });

    it('should apply role filter', async () => {
      mockRepo.find.mockResolvedValue([]);
      await repository.findManyWithPagination({
        filterOptions: { roles: [{ id: 'ROLE001' }] } as any,
        paginationOptions: { page: 1, limit: 10 },
      });
      expect(mockRepo.find).toHaveBeenCalled();
    });
  });

  describe('create', () => {
    it('should create and save user', async () => {
      mockRepo.save.mockResolvedValue(mockUserEntity);
      const result = await repository.create({
        id: 'USR001',
        username: 'testuser',
        password: TEST_PASSWORDS.HASHED_LOWER,
        roleId: 'ROLE001',
        firstName: 'John',
        lastName: 'Doe',
        companyId: 'COMP001',
        contactId: 'CONT001',
        createdAt: new Date(),
        updatedAt: new Date(),
        deletedAt: undefined,
      });
      expect(result).toBeDefined();
    });
  });

  describe('update', () => {
    it('should update user', async () => {
      const updated = { ...mockUserEntity, firstName: 'Updated' };
      mockRepo.findOne.mockResolvedValue(mockUserEntity);
      mockRepo.save.mockResolvedValue(updated);
      const result = await repository.update('USR001', {
        firstName: 'Updated',
      });
      expect(result).toBeDefined();
    });

    it('should throw when user not found', async () => {
      mockRepo.findOne.mockResolvedValue(null);
      await expect(repository.update('NOTEXIST', {})).rejects.toThrow(
        'User not found',
      );
    });
  });

  describe('remove', () => {
    it('should soft delete user', async () => {
      await repository.remove('USR001');
      expect(mockRepo.softDelete).toHaveBeenCalledWith('USR001');
    });
  });

  describe('countByRoleId', () => {
    it('should return count by role', async () => {
      mockRepo.count.mockResolvedValue(5);
      expect(await repository.countByRoleId('ROLE001')).toBe(5);
    });
  });
});
