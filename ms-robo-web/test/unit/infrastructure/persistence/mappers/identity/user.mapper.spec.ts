import { UserMapper } from '@persistence/mappers/identity/user.mapper';
import { UserEntity } from '@persistence/entities/identity/user.entity';
import { LegacyUser } from '@shared/types';
import { TEST_PASSWORDS } from '@test/fixtures/test-credentials';

describe('UserMapper', () => {
  const now = new Date();

  describe('toDomain', () => {
    it('should map all fields from UserEntity to LegacyUser', () => {
      const entity = Object.assign(new UserEntity(), {
        id: 'user-1',
        username: 'john',
        password: TEST_PASSWORDS.HASHED_GENERIC,
        firstName: 'John',
        lastName: 'Doe',
        roleId: 'role-1',
        companyId: 'comp-1',
        contactId: 'contact-1',
        createdAt: now,
        updatedAt: now,
        deletedAt: null,
      });

      const result = UserMapper.toDomain(entity);

      expect(result).toBeInstanceOf(LegacyUser);
      expect(result.id).toBe('user-1');
      expect(result.username).toBe('john');
      expect(result.password).toBe(TEST_PASSWORDS.HASHED_GENERIC);
      expect(result.firstName).toBe('John');
      expect(result.lastName).toBe('Doe');
      expect(result.roleId).toBe('role-1');
      expect(result.companyId).toBe('comp-1');
      expect(result.contactId).toBe('contact-1');
      expect(result.createdAt).toBe(now);
      expect(result.updatedAt).toBe(now);
      expect(result.deletedAt).toBeUndefined();
    });

    it('should map deletedAt when present', () => {
      const deletedDate = new Date('2024-01-01');
      const entity = Object.assign(new UserEntity(), {
        id: 'user-1',
        username: 'john',
        password: undefined,
        firstName: null,
        lastName: null,
        roleId: 'role-1',
        companyId: 'comp-1',
        contactId: null,
        createdAt: now,
        updatedAt: now,
        deletedAt: deletedDate,
      });

      const result = UserMapper.toDomain(entity);

      expect(result.deletedAt).toBe(deletedDate);
    });
  });

  describe('toPersistence', () => {
    it('should map all fields from LegacyUser to UserEntity', () => {
      const domainUser = new LegacyUser();
      domainUser.id = 'user-1';
      domainUser.username = 'john';
      domainUser.password = TEST_PASSWORDS.HASHED_GENERIC;
      domainUser.firstName = 'John';
      domainUser.lastName = 'Doe';
      domainUser.roleId = 'role-1';
      domainUser.companyId = 'comp-1';
      domainUser.contactId = 'contact-1';
      domainUser.createdAt = now;
      domainUser.updatedAt = now;
      domainUser.deletedAt = undefined;

      const result = UserMapper.toPersistence(domainUser);

      expect(result).toBeInstanceOf(UserEntity);
      expect(result.id).toBe('user-1');
      expect(result.username).toBe('john');
      expect(result.password).toBe(TEST_PASSWORDS.HASHED_GENERIC);
      expect(result.firstName).toBe('John');
      expect(result.lastName).toBe('Doe');
      expect(result.roleId).toBe('role-1');
      expect(result.companyId).toBe('comp-1');
      expect(result.contactId).toBe('contact-1');
      expect(result.createdAt).toBe(now);
      expect(result.updatedAt).toBe(now);
      expect(result.deletedAt).toBeNull();
    });

    it('should not set id when domainEntity has no id', () => {
      const domainUser = new LegacyUser();
      domainUser.username = 'john';
      domainUser.password = TEST_PASSWORDS.HASHED_GENERIC;
      domainUser.roleId = 'role-1';
      domainUser.companyId = 'comp-1';
      domainUser.createdAt = now;
      domainUser.updatedAt = now;

      const result = UserMapper.toPersistence(domainUser);

      expect(result.id).toBeUndefined();
    });

    it('should set nullable fields to null when undefined', () => {
      const domainUser = new LegacyUser();
      domainUser.id = 'user-1';
      domainUser.username = 'john';
      domainUser.roleId = 'role-1';
      domainUser.companyId = 'comp-1';
      domainUser.createdAt = now;
      domainUser.updatedAt = now;

      const result = UserMapper.toPersistence(domainUser);

      expect(result.firstName).toBeNull();
      expect(result.lastName).toBeNull();
      expect(result.contactId).toBeNull();
      expect(result.deletedAt).toBeNull();
    });
  });
});
