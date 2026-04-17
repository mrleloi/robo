import { Inject, Injectable } from '@nestjs/common';
import {
  SessionRepositoryPort,
  CreateSessionData,
} from '@core/application/identity/ports/session-repository.port';
import { Session } from '@core/domain/identity/entities/session.entity';
import { User } from '@core/domain/identity/entities/user.entity';
import { NullableType, LegacySession, LegacyUser } from '@shared/types';
import { SessionRepository } from '@persistence/repositories';
import { IdGeneratorPort } from '@core/application/shared/ports/id-generator.port';
import { EntityTypes } from '@core/domain/shared/entity-types';
import { ID_GENERATOR } from '@shared/constants/injection-tokens';

/**
 * Adapter that bridges the legacy SessionRepository to the new SessionRepositoryPort.
 */
@Injectable()
export class SessionRepositoryAdapter implements SessionRepositoryPort {
  constructor(
    private readonly legacyRepository: SessionRepository,
    @Inject(ID_GENERATOR)
    private readonly idGenerator: IdGeneratorPort,
  ) {}

  async findById(id: string): Promise<NullableType<Session>> {
    const legacySession = await this.legacyRepository.findById(id);
    return legacySession ? this.toDomainSession(legacySession) : null;
  }

  async findByHash(_hash: string): Promise<NullableType<Session>> {
    // Note: The legacy repository may not have this method directly
    // For now, return null - this should be implemented if needed
    return null;
  }

  async create(data: CreateSessionData): Promise<Session> {
    const id = await this.idGenerator.generate(EntityTypes.SESSION);
    const legacyUser = this.toLegacyUser(data.user);
    const legacySession = await this.legacyRepository.create({
      id,
      user: legacyUser,
      hash: data.hash,
    } as LegacySession);
    return this.toDomainSession(legacySession);
  }

  async update(id: string, payload: Partial<Session>): Promise<Session | null> {
    const updated = await this.legacyRepository.update(id, {
      hash: payload.hash,
    });
    return updated ? this.toDomainSession(updated) : null;
  }

  async deleteById(id: string): Promise<void> {
    await this.legacyRepository.deleteById(id);
  }

  async deleteByUserId(userId: string): Promise<void> {
    await this.legacyRepository.deleteByUserId({ userId });
  }

  async deleteByUserIdWithExclude(
    userId: string,
    excludeSessionId: string,
  ): Promise<void> {
    await this.legacyRepository.deleteByUserIdWithExclude({
      userId,
      excludeSessionId,
    });
  }

  /**
   * Convert legacy Session to new domain Session entity.
   */
  private toDomainSession(legacy: LegacySession): Session {
    return Session.reconstitute({
      id: legacy.id,
      user: this.toDomainUser(legacy.user),
      hash: legacy.hash,
      createdAt: legacy.createdAt,
      updatedAt: legacy.updatedAt,
      deletedAt: legacy.deletedAt,
    });
  }

  /**
   * Convert legacy User to new domain User entity.
   */
  private toDomainUser(legacy: LegacyUser): User {
    return User.reconstitute({
      id: legacy.id,
      username: legacy.username,
      password: legacy.password,
      keycloakSubjectId: legacy.keycloakSubjectId ?? null,
      roleId: legacy.roleId,
      firstName: legacy.firstName,
      lastName: legacy.lastName,
      companyId: legacy.companyId,
      contactId: legacy.contactId,
      createdAt: legacy.createdAt,
      updatedAt: legacy.updatedAt,
      deletedAt: legacy.deletedAt,
    });
  }

  /**
   * Convert new domain User to legacy User for persistence.
   */
  private toLegacyUser(user: User): LegacyUser {
    const legacy = new LegacyUser();
    legacy.id = user.id;
    legacy.username = user.username;
    legacy.password = user.password;
    legacy.roleId = user.roleId;
    legacy.firstName = user.firstName;
    legacy.lastName = user.lastName;
    legacy.companyId = user.companyId;
    legacy.contactId = user.contactId;
    legacy.createdAt = user.createdAt;
    legacy.updatedAt = user.updatedAt;
    legacy.deletedAt = user.deletedAt;
    return legacy;
  }
}
