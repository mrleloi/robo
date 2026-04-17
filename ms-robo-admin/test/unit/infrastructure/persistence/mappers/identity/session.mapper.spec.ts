import { SessionMapper } from '@persistence/mappers/identity/session.mapper';
import { SessionEntity } from '@persistence/entities/identity/session.entity';
import { UserEntity } from '@persistence/entities/identity/user.entity';
import { LegacySession, LegacyUser } from '@shared/types';
import { TEST_PASSWORDS } from '@test/fixtures/test-credentials';

describe('SessionMapper', () => {
  const createMockUserEntity = (): UserEntity => {
    const user = new UserEntity();
    user.id = 'USR001';
    user.username = 'testuser';
    user.password = TEST_PASSWORDS.HASHED_LOWER;
    user.firstName = 'John';
    user.lastName = 'Doe';
    user.roleId = 'ROLE001';
    user.companyId = 'COMP001';
    user.contactId = 'CONT001';
    user.createdAt = new Date('2024-01-01');
    user.updatedAt = new Date('2024-01-02');
    user.deletedAt = null;
    return user;
  };

  const createMockLegacyUser = (): LegacyUser => {
    const user = new LegacyUser();
    user.id = 'USR001';
    user.username = 'testuser';
    user.password = TEST_PASSWORDS.HASHED_LOWER;
    user.firstName = 'John';
    user.lastName = 'Doe';
    user.roleId = 'ROLE001';
    user.companyId = 'COMP001';
    user.contactId = 'CONT001';
    user.createdAt = new Date('2024-01-01');
    user.updatedAt = new Date('2024-01-02');
    return user;
  };

  describe('toDomain', () => {
    it('should map SessionEntity to LegacySession with user', () => {
      // Arrange
      const sessionEntity = new SessionEntity();
      sessionEntity.id = 'SES001';
      sessionEntity.user = createMockUserEntity() as any;
      sessionEntity.hash = 'session-hash-123';
      sessionEntity.createdAt = new Date('2024-01-01');
      sessionEntity.updatedAt = new Date('2024-01-02');
      sessionEntity.deletedAt = new Date('2024-01-03');

      // Act
      const result = SessionMapper.toDomain(sessionEntity);

      // Assert
      expect(result).toBeInstanceOf(LegacySession);
      expect(result.id).toBe('SES001');
      expect(result.hash).toBe('session-hash-123');
      expect(result.user).toBeInstanceOf(LegacyUser);
      expect(result.user.id).toBe('USR001');
      expect(result.createdAt).toEqual(new Date('2024-01-01'));
      expect(result.updatedAt).toEqual(new Date('2024-01-02'));
      expect(result.deletedAt).toEqual(new Date('2024-01-03'));
    });

    it('should handle session without user', () => {
      // Arrange
      const sessionEntity = new SessionEntity();
      sessionEntity.id = 'SES001';
      sessionEntity.user = undefined as any;
      sessionEntity.hash = 'session-hash-123';
      sessionEntity.createdAt = new Date('2024-01-01');
      sessionEntity.updatedAt = new Date('2024-01-02');
      sessionEntity.deletedAt = null as any;

      // Act
      const result = SessionMapper.toDomain(sessionEntity);

      // Assert
      expect(result.id).toBe('SES001');
      expect(result.user).toBeUndefined();
      expect(result.hash).toBe('session-hash-123');
    });

    it('should handle null user', () => {
      // Arrange
      const sessionEntity = new SessionEntity();
      sessionEntity.id = 'SES001';
      sessionEntity.user = null as any;
      sessionEntity.hash = 'session-hash-123';
      sessionEntity.createdAt = new Date('2024-01-01');
      sessionEntity.updatedAt = new Date('2024-01-02');
      sessionEntity.deletedAt = null as any;

      // Act
      const result = SessionMapper.toDomain(sessionEntity);

      // Assert
      expect(result.user).toBeUndefined();
    });
  });

  describe('toPersistence', () => {
    it('should map LegacySession to SessionEntity with id', () => {
      // Arrange
      const legacySession = new LegacySession();
      legacySession.id = 'SES001';
      legacySession.user = createMockLegacyUser();
      legacySession.hash = 'session-hash-123';
      legacySession.createdAt = new Date('2024-01-01');
      legacySession.updatedAt = new Date('2024-01-02');
      legacySession.deletedAt = new Date('2024-01-03');

      // Act
      const result = SessionMapper.toPersistence(legacySession);

      // Assert
      expect(result).toBeInstanceOf(SessionEntity);
      expect(result.id).toBe('SES001');
      expect(result.hash).toBe('session-hash-123');
      expect(result.user).toBeInstanceOf(UserEntity);
      expect(result.user.id).toBe('USR001');
      expect(result.createdAt).toEqual(new Date('2024-01-01'));
      expect(result.updatedAt).toEqual(new Date('2024-01-02'));
      expect(result.deletedAt).toEqual(new Date('2024-01-03'));
    });

    it('should not set id when domainEntity.id is undefined', () => {
      // Arrange
      const legacySession = new LegacySession();
      legacySession.id = undefined as any;
      legacySession.user = createMockLegacyUser();
      legacySession.hash = 'session-hash-123';
      legacySession.createdAt = new Date('2024-01-01');
      legacySession.updatedAt = new Date('2024-01-02');
      legacySession.deletedAt = new Date('2024-01-03');

      // Act
      const result = SessionMapper.toPersistence(legacySession);

      // Assert
      expect(result.id).toBeUndefined();
    });

    it('should not set id when domainEntity.id is null', () => {
      // Arrange
      const legacySession = new LegacySession();
      legacySession.id = null as any;
      legacySession.user = createMockLegacyUser();
      legacySession.hash = 'session-hash-123';
      legacySession.createdAt = new Date('2024-01-01');
      legacySession.updatedAt = new Date('2024-01-02');
      legacySession.deletedAt = new Date('2024-01-03');

      // Act
      const result = SessionMapper.toPersistence(legacySession);

      // Assert
      expect(result.id).toBeUndefined();
    });

    it('should create user reference with only id', () => {
      // Arrange
      const legacySession = new LegacySession();
      legacySession.id = 'SES001';
      legacySession.user = createMockLegacyUser();
      legacySession.hash = 'session-hash-123';
      legacySession.createdAt = new Date('2024-01-01');
      legacySession.updatedAt = new Date('2024-01-02');
      legacySession.deletedAt = new Date('2024-01-03');

      // Act
      const result = SessionMapper.toPersistence(legacySession);

      // Assert
      expect(result.user.id).toBe('USR001');
      // The user object should only have id set for foreign key reference
      expect(result.user.username).toBeUndefined();
    });
  });
});
