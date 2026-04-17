import { SessionRepositoryAdapter } from '@infrastructure/persistence/adapters/session-repository.adapter';
import { SessionRepository } from '@persistence/repositories/abstracts/session.repository';
import { IdGeneratorPort } from '@core/application/shared/ports/id-generator.port';
import { Session } from '@core/domain/identity/entities/session.entity';
import { User } from '@core/domain/identity/entities/user.entity';

// Test fixture values - not real credentials
const TEST_HASHED_PASSWORD = 'hashedpassword'; // NOSONAR

describe('SessionRepositoryAdapter', () => {
  let adapter: SessionRepositoryAdapter;
  let legacyRepository: jest.Mocked<SessionRepository>;
  let idGenerator: jest.Mocked<IdGeneratorPort>;

  const mockLegacyUser = {
    id: 'USR001',
    username: 'testuser',
    password: TEST_HASHED_PASSWORD,
    roleId: 'ROLE001',
    firstName: 'John',
    lastName: 'Doe',
    companyId: 'COMP001',
    contactId: 'CONT001',
    createdAt: new Date('2024-01-01'),
    updatedAt: new Date('2024-01-02'),
    deletedAt: undefined,
  };

  const mockLegacySession = {
    id: 'SES001',
    user: mockLegacyUser,
    hash: 'sessionhash123',
    createdAt: new Date('2024-01-01'),
    updatedAt: new Date('2024-01-02'),
    deletedAt: new Date('2024-01-03'),
  };

  const mockDomainUser = User.reconstitute({
    id: 'USR001',
    username: 'testuser',
    password: TEST_HASHED_PASSWORD,
    keycloakSubjectId: null,
    roleId: 'ROLE001',
    firstName: 'John',
    lastName: 'Doe',
    companyId: 'COMP001',
    contactId: 'CONT001',
    createdAt: new Date('2024-01-01'),
    updatedAt: new Date('2024-01-02'),
    deletedAt: undefined,
  });

  beforeEach(() => {
    legacyRepository = {
      findById: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      deleteById: jest.fn(),
      deleteByUserId: jest.fn(),
      deleteByUserIdWithExclude: jest.fn(),
    } as unknown as jest.Mocked<SessionRepository>;

    idGenerator = {
      generate: jest.fn(),
    } as unknown as jest.Mocked<IdGeneratorPort>;

    adapter = new SessionRepositoryAdapter(legacyRepository, idGenerator);
  });

  describe('findById', () => {
    it('should return a domain Session when found', async () => {
      // Arrange
      legacyRepository.findById.mockResolvedValue(mockLegacySession);

      // Act
      const result = await adapter.findById('SES001');

      // Assert
      expect(result).toBeInstanceOf(Session);
      expect(result?.id).toBe('SES001');
      expect(result?.hash).toBe('sessionhash123');
      expect(result?.user).toBeInstanceOf(User);
      expect(result?.user.id).toBe('USR001');
      expect(legacyRepository.findById).toHaveBeenCalledWith('SES001');
    });

    it('should return null when session not found', async () => {
      // Arrange
      legacyRepository.findById.mockResolvedValue(null);

      // Act
      const result = await adapter.findById('NOTEXIST');

      // Assert
      expect(result).toBeNull();
      expect(legacyRepository.findById).toHaveBeenCalledWith('NOTEXIST');
    });
  });

  describe('findByHash', () => {
    it('should return null (not implemented)', async () => {
      // Act
      const result = await adapter.findByHash('somehash');

      // Assert
      expect(result).toBeNull();
    });
  });

  describe('create', () => {
    it('should create a new session with generated ID', async () => {
      // Arrange
      const newSessionHash = 'newhash123';
      idGenerator.generate.mockResolvedValue('NEWSES001');
      legacyRepository.create.mockResolvedValue({
        ...mockLegacySession,
        id: 'NEWSES001',
        hash: newSessionHash,
      });

      // Act
      const result = await adapter.create({
        user: mockDomainUser,
        hash: newSessionHash,
      });

      // Assert
      expect(result).toBeInstanceOf(Session);
      expect(result.id).toBe('NEWSES001');
      expect(result.hash).toBe(newSessionHash);
      expect(idGenerator.generate).toHaveBeenCalled();
      expect(legacyRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          id: 'NEWSES001',
          hash: newSessionHash,
        }),
      );
    });

    it('should properly convert domain user to legacy user for create', async () => {
      // Arrange
      idGenerator.generate.mockResolvedValue('NEWSES001');
      legacyRepository.create.mockResolvedValue(mockLegacySession);

      // Act
      await adapter.create({
        user: mockDomainUser,
        hash: 'testhash',
      });

      // Assert
      const createCall = legacyRepository.create.mock.calls[0][0];
      expect(createCall.user).toBeDefined();
      expect(createCall.user.id).toBe(mockDomainUser.id);
      expect(createCall.user.username).toBe(mockDomainUser.username);
    });
  });

  describe('update', () => {
    it('should update session hash and return domain Session', async () => {
      // Arrange
      const updatedLegacySession = {
        ...mockLegacySession,
        hash: 'updatedhash',
      };
      legacyRepository.update.mockResolvedValue(updatedLegacySession);

      // Act
      const result = await adapter.update('SES001', { hash: 'updatedhash' });

      // Assert
      expect(result).toBeInstanceOf(Session);
      expect(result?.hash).toBe('updatedhash');
      expect(legacyRepository.update).toHaveBeenCalledWith('SES001', {
        hash: 'updatedhash',
      });
    });

    it('should return null when session not found for update', async () => {
      // Arrange
      legacyRepository.update.mockResolvedValue(null);

      // Act
      const result = await adapter.update('NOTEXIST', { hash: 'updatedhash' });

      // Assert
      expect(result).toBeNull();
    });

    it('should handle partial update without hash', async () => {
      // Arrange
      legacyRepository.update.mockResolvedValue(mockLegacySession);

      // Act
      const result = await adapter.update('SES001', {});

      // Assert
      expect(result).toBeInstanceOf(Session);
      expect(legacyRepository.update).toHaveBeenCalledWith('SES001', {
        hash: undefined,
      });
    });
  });

  describe('deleteById', () => {
    it('should delete session by ID', async () => {
      // Arrange
      legacyRepository.deleteById.mockResolvedValue(undefined);

      // Act
      await adapter.deleteById('SES001');

      // Assert
      expect(legacyRepository.deleteById).toHaveBeenCalledWith('SES001');
    });
  });

  describe('deleteByUserId', () => {
    it('should delete all sessions for a user', async () => {
      // Arrange
      legacyRepository.deleteByUserId.mockResolvedValue(undefined);

      // Act
      await adapter.deleteByUserId('USR001');

      // Assert
      expect(legacyRepository.deleteByUserId).toHaveBeenCalledWith({
        userId: 'USR001',
      });
    });
  });

  describe('deleteByUserIdWithExclude', () => {
    it('should delete all sessions for a user except specified one', async () => {
      // Arrange
      legacyRepository.deleteByUserIdWithExclude.mockResolvedValue(undefined);

      // Act
      await adapter.deleteByUserIdWithExclude('USR001', 'SES001');

      // Assert
      expect(legacyRepository.deleteByUserIdWithExclude).toHaveBeenCalledWith({
        userId: 'USR001',
        excludeSessionId: 'SES001',
      });
    });
  });
});
