import { Session } from '@core/domain/identity/entities/session.entity';
import { User } from '@core/domain/identity/entities/user.entity';
import { NullableType } from '@shared/types/nullable.type';

export interface CreateSessionData {
  user: User;
  hash: string;
}

export interface SessionRepositoryPort {
  findById(id: string): Promise<NullableType<Session>>;
  findByHash(hash: string): Promise<NullableType<Session>>;
  create(data: CreateSessionData): Promise<Session>;
  update(id: string, payload: Partial<Session>): Promise<Session | null>;
  deleteById(id: string): Promise<void>;
  deleteByUserId(userId: string): Promise<void>;
  deleteByUserIdWithExclude(
    userId: string,
    excludeSessionId: string,
  ): Promise<void>;
}
