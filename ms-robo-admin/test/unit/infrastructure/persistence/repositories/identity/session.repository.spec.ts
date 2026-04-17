import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { SessionRepositoryImpl } from '@persistence/repositories/identity/session.repository';
import { SessionEntity } from '@persistence/entities';
import { TEST_PASSWORDS } from '@test/fixtures/test-credentials';
import { createMockRepository } from '@test/helpers';

describe('SessionRepositoryImpl', () => {
  let repository: SessionRepositoryImpl;
  let mockRepo: any;

  const mockSessionEntity: Partial<SessionEntity> = {
    id: 'SES001',
    hash: 'sessionhash123',
    user: {
      id: 'USR001',
      username: 'testuser',
      password: TEST_PASSWORDS.HASHED_LOWER,
      roleId: 'ROLE001',
      firstName: 'John',
      lastName: 'Doe',
      companyId: 'COMP001',
      contactId: 'CONT001',
    } as any,
    createdAt: new Date('2024-01-01'),
    updatedAt: new Date('2024-01-02'),
    deletedAt: new Date('2024-01-03'),
  };

  beforeEach(async () => {
    mockRepo = createMockRepository<SessionEntity>();
    mockRepo.create.mockImplementation((data: any) => data);

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        SessionRepositoryImpl,
        { provide: getRepositoryToken(SessionEntity), useValue: mockRepo },
      ],
    }).compile();

    repository = module.get(SessionRepositoryImpl);
  });

  describe('findById', () => {
    it('should return mapped session when found', async () => {
      mockRepo.findOne.mockResolvedValue(mockSessionEntity);
      const result = await repository.findById('SES001');
      expect(result).not.toBeNull();
      expect(result?.id).toBe('SES001');
    });

    it('should return null when not found', async () => {
      mockRepo.findOne.mockResolvedValue(null);
      expect(await repository.findById('NOTEXIST')).toBeNull();
    });
  });

  describe('create', () => {
    it('should create and save session', async () => {
      mockRepo.save.mockResolvedValue(mockSessionEntity);
      const result = await repository.create({
        id: 'SES001',
        hash: 'sessionhash123',
        user: {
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
        },
        createdAt: new Date(),
        updatedAt: new Date(),
        deletedAt: new Date(),
      });
      expect(result).toBeDefined();
    });
  });

  describe('update', () => {
    it('should update session', async () => {
      const updated = { ...mockSessionEntity, hash: 'newhash' };
      mockRepo.findOne.mockResolvedValue(mockSessionEntity);
      mockRepo.save.mockResolvedValue(updated);
      const result = await repository.update('SES001', { hash: 'newhash' });
      expect(result).toBeDefined();
    });

    it('should throw when session not found', async () => {
      mockRepo.findOne.mockResolvedValue(null);
      await expect(repository.update('NOTEXIST', {})).rejects.toThrow(
        'Session not found',
      );
    });
  });

  describe('deleteById', () => {
    it('should soft delete by id', async () => {
      await repository.deleteById('SES001');
      expect(mockRepo.softDelete).toHaveBeenCalledWith({ id: 'SES001' });
    });
  });

  describe('deleteByUserId', () => {
    it('should soft delete by user id', async () => {
      await repository.deleteByUserId({ userId: 'USR001' });
      expect(mockRepo.softDelete).toHaveBeenCalledWith({
        user: { id: 'USR001' },
      });
    });
  });

  describe('deleteByUserIdWithExclude', () => {
    it('should soft delete by user id excluding session', async () => {
      await repository.deleteByUserIdWithExclude({
        userId: 'USR001',
        excludeSessionId: 'SES001',
      });
      expect(mockRepo.softDelete).toHaveBeenCalled();
    });
  });
});
