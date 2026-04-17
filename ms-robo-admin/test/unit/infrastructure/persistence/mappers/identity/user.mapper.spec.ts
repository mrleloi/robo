import { UserMapper } from '@persistence/mappers/identity/user.mapper';
import { UserEntity } from '@persistence/entities/identity/user.entity';
import { LegacyUser } from '@shared/types';
import { TEST_PASSWORDS } from '@test/fixtures/test-credentials';

describe('UserMapper', () => {
  describe('toDomain', () => {
    it('should map UserEntity to LegacyUser with all fields', () => {
      // Arrange
      const userEntity = new UserEntity();
      userEntity.id = 'USR001';
      userEntity.username = 'testuser';
      userEntity.password = TEST_PASSWORDS.HASHED_LOWER;
      userEntity.firstName = 'John';
      userEntity.lastName = 'Doe';
      userEntity.roleId = 'ROLE001';
      userEntity.companyId = 'COMP001';
      userEntity.contactId = 'CONT001';
      userEntity.createdAt = new Date('2024-01-01');
      userEntity.updatedAt = new Date('2024-01-02');
      userEntity.deletedAt = null;

      // Act
      const result = UserMapper.toDomain(userEntity);

      // Assert
      expect(result).toBeInstanceOf(LegacyUser);
      expect(result.id).toBe('USR001');
      expect(result.username).toBe('testuser');
      expect(result.password).toBe(TEST_PASSWORDS.HASHED_LOWER);
      expect(result.firstName).toBe('John');
      expect(result.lastName).toBe('Doe');
      expect(result.roleId).toBe('ROLE001');
      expect(result.companyId).toBe('COMP001');
      expect(result.contactId).toBe('CONT001');
      expect(result.createdAt).toEqual(new Date('2024-01-01'));
      expect(result.updatedAt).toEqual(new Date('2024-01-02'));
      expect(result.deletedAt).toBeUndefined();
    });

    it('should handle null firstName and lastName', () => {
      // Arrange
      const userEntity = new UserEntity();
      userEntity.id = 'USR001';
      userEntity.username = 'testuser';
      userEntity.firstName = null;
      userEntity.lastName = null;
      userEntity.roleId = 'ROLE001';
      userEntity.companyId = 'COMP001';
      userEntity.contactId = null;
      userEntity.createdAt = new Date('2024-01-01');
      userEntity.updatedAt = new Date('2024-01-02');
      userEntity.deletedAt = null;

      // Act
      const result = UserMapper.toDomain(userEntity);

      // Assert
      expect(result.firstName).toBeNull();
      expect(result.lastName).toBeNull();
      expect(result.contactId).toBeNull();
    });

    it('should map deletedAt when set', () => {
      // Arrange
      const userEntity = new UserEntity();
      userEntity.id = 'USR001';
      userEntity.username = 'testuser';
      userEntity.firstName = 'John';
      userEntity.lastName = 'Doe';
      userEntity.roleId = 'ROLE001';
      userEntity.companyId = 'COMP001';
      userEntity.contactId = null;
      userEntity.createdAt = new Date('2024-01-01');
      userEntity.updatedAt = new Date('2024-01-02');
      userEntity.deletedAt = new Date('2024-01-03');

      // Act
      const result = UserMapper.toDomain(userEntity);

      // Assert
      expect(result.deletedAt).toEqual(new Date('2024-01-03'));
    });
  });

  describe('toPersistence', () => {
    it('should map LegacyUser to UserEntity with all fields including id', () => {
      // Arrange
      const legacyUser = new LegacyUser();
      legacyUser.id = 'USR001';
      legacyUser.username = 'testuser';
      legacyUser.password = TEST_PASSWORDS.HASHED_LOWER;
      legacyUser.firstName = 'John';
      legacyUser.lastName = 'Doe';
      legacyUser.roleId = 'ROLE001';
      legacyUser.companyId = 'COMP001';
      legacyUser.contactId = 'CONT001';
      legacyUser.createdAt = new Date('2024-01-01');
      legacyUser.updatedAt = new Date('2024-01-02');
      legacyUser.deletedAt = new Date('2024-01-03');

      // Act
      const result = UserMapper.toPersistence(legacyUser);

      // Assert
      expect(result).toBeInstanceOf(UserEntity);
      expect(result.id).toBe('USR001');
      expect(result.username).toBe('testuser');
      expect(result.password).toBe(TEST_PASSWORDS.HASHED_LOWER);
      expect(result.firstName).toBe('John');
      expect(result.lastName).toBe('Doe');
      expect(result.roleId).toBe('ROLE001');
      expect(result.companyId).toBe('COMP001');
      expect(result.contactId).toBe('CONT001');
      expect(result.createdAt).toEqual(new Date('2024-01-01'));
      expect(result.updatedAt).toEqual(new Date('2024-01-02'));
      expect(result.deletedAt).toEqual(new Date('2024-01-03'));
    });

    it('should not set id when domainEntity.id is undefined', () => {
      // Arrange
      const legacyUser = new LegacyUser();
      legacyUser.id = undefined as any;
      legacyUser.username = 'testuser';
      legacyUser.password = TEST_PASSWORDS.HASHED_LOWER;
      legacyUser.firstName = 'John';
      legacyUser.lastName = 'Doe';
      legacyUser.roleId = 'ROLE001';
      legacyUser.companyId = 'COMP001';
      legacyUser.contactId = 'CONT001';
      legacyUser.createdAt = new Date('2024-01-01');
      legacyUser.updatedAt = new Date('2024-01-02');

      // Act
      const result = UserMapper.toPersistence(legacyUser);

      // Assert
      expect(result.id).toBeUndefined();
    });

    it('should default null for undefined optional fields', () => {
      // Arrange
      const legacyUser = new LegacyUser();
      legacyUser.id = 'USR001';
      legacyUser.username = 'testuser';
      legacyUser.roleId = 'ROLE001';
      legacyUser.companyId = 'COMP001';
      legacyUser.firstName = undefined;
      legacyUser.lastName = undefined;
      legacyUser.contactId = undefined;
      legacyUser.deletedAt = undefined;
      legacyUser.createdAt = new Date('2024-01-01');
      legacyUser.updatedAt = new Date('2024-01-02');

      // Act
      const result = UserMapper.toPersistence(legacyUser);

      // Assert
      expect(result.firstName).toBeNull();
      expect(result.lastName).toBeNull();
      expect(result.contactId).toBeNull();
      expect(result.deletedAt).toBeNull();
    });

    it('should preserve null values for optional fields', () => {
      // Arrange
      const legacyUser = new LegacyUser();
      legacyUser.id = 'USR001';
      legacyUser.username = 'testuser';
      legacyUser.roleId = 'ROLE001';
      legacyUser.companyId = 'COMP001';
      legacyUser.firstName = null;
      legacyUser.lastName = null;
      legacyUser.contactId = null;
      legacyUser.createdAt = new Date('2024-01-01');
      legacyUser.updatedAt = new Date('2024-01-02');

      // Act
      const result = UserMapper.toPersistence(legacyUser);

      // Assert
      expect(result.firstName).toBeNull();
      expect(result.lastName).toBeNull();
      expect(result.contactId).toBeNull();
    });
  });
});
