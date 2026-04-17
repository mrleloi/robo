import { SessionMapper } from '@persistence/mappers/identity/session.mapper';
import { SessionEntity } from '@persistence/entities/identity/session.entity';
import { UserEntity } from '@persistence/entities/identity/user.entity';
import { LegacySession, LegacyUser } from '@shared/types';
import { TEST_PASSWORDS } from '@test/fixtures/test-credentials';

describe('SessionMapper', () => {
  const now = new Date();

  describe('toDomain', () => {
    it('should map all fields from SessionEntity to LegacySession', () => {
      const userEntity = Object.assign(new UserEntity(), {
        id: 'user-1',
        username: 'john',
        password: TEST_PASSWORDS.HASHED_GENERIC,
        firstName: 'John',
        lastName: 'Doe',
        roleId: 'role-1',
        companyId: 'comp-1',
        contactId: null,
        createdAt: now,
        updatedAt: now,
        deletedAt: null,
      });

      const entity = Object.assign(new SessionEntity(), {
        id: 'session-1',
        user: userEntity,
        hash: 'session-hash',
        createdAt: now,
        updatedAt: now,
        deletedAt: null,
      });

      const result = SessionMapper.toDomain(entity);

      expect(result).toBeInstanceOf(LegacySession);
      expect(result.id).toBe('session-1');
      expect(result.hash).toBe('session-hash');
      expect(result.user).toBeInstanceOf(LegacyUser);
      expect(result.user.id).toBe('user-1');
      expect(result.createdAt).toBe(now);
      expect(result.updatedAt).toBe(now);
    });

    it('should handle session without user relation', () => {
      const entity = Object.assign(new SessionEntity(), {
        id: 'session-1',
        user: undefined,
        hash: 'session-hash',
        createdAt: now,
        updatedAt: now,
        deletedAt: null,
      });

      const result = SessionMapper.toDomain(entity);

      expect(result.id).toBe('session-1');
      expect(result.user).toBeUndefined();
    });
  });

  describe('toPersistence', () => {
    it('should map all fields from LegacySession to SessionEntity', () => {
      const domainUser = new LegacyUser();
      domainUser.id = 'user-1';
      domainUser.username = 'john';

      const domainSession = new LegacySession();
      domainSession.id = 'session-1';
      domainSession.user = domainUser;
      domainSession.hash = 'session-hash';
      domainSession.createdAt = now;
      domainSession.updatedAt = now;
      domainSession.deletedAt = null as any;

      const result = SessionMapper.toPersistence(domainSession);

      expect(result).toBeInstanceOf(SessionEntity);
      expect(result.id).toBe('session-1');
      expect(result.hash).toBe('session-hash');
      expect(result.user).toBeInstanceOf(UserEntity);
      expect(result.user.id).toBe('user-1');
      expect(result.createdAt).toBe(now);
      expect(result.updatedAt).toBe(now);
    });

    it('should not set id when domainEntity has no id', () => {
      const domainUser = new LegacyUser();
      domainUser.id = 'user-1';

      const domainSession = new LegacySession();
      domainSession.user = domainUser;
      domainSession.hash = 'session-hash';
      domainSession.createdAt = now;
      domainSession.updatedAt = now;
      domainSession.deletedAt = null as any;

      const result = SessionMapper.toPersistence(domainSession);

      expect(result.id).toBeUndefined();
    });
  });
});
