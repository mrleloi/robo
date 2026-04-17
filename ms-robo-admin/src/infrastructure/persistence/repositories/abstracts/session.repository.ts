import { LegacyUser, LegacySession, NullableType } from '@shared/types';

export abstract class SessionRepository {
  abstract findById(
    id: LegacySession['id'],
  ): Promise<NullableType<LegacySession>>;

  abstract create(
    data: Omit<LegacySession, 'id' | 'createdAt' | 'updatedAt' | 'deletedAt'>,
  ): Promise<LegacySession>;

  abstract update(
    id: LegacySession['id'],
    payload: Partial<
      Omit<LegacySession, 'id' | 'createdAt' | 'updatedAt' | 'deletedAt'>
    >,
  ): Promise<LegacySession | null>;

  abstract deleteById(id: LegacySession['id']): Promise<void>;

  abstract deleteByUserId(conditions: {
    userId: LegacyUser['id'];
  }): Promise<void>;

  abstract deleteByUserIdWithExclude(conditions: {
    userId: LegacyUser['id'];
    excludeSessionId: LegacySession['id'];
  }): Promise<void>;
}
