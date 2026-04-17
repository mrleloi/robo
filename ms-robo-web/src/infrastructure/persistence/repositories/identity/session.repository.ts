import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Not, Repository } from 'typeorm';
import { SessionEntity } from '@persistence/entities';
import { NullableType, LegacySession, LegacyUser } from '@shared/types';

import { SessionRepository } from '../abstracts/session.repository';
import { SessionMapper } from '@persistence/mappers';

@Injectable()
export class SessionRepositoryImpl implements SessionRepository {
  constructor(
    @InjectRepository(SessionEntity)
    private readonly sessionRepository: Repository<SessionEntity>,
  ) {}

  async findById(
    id: LegacySession['id'],
  ): Promise<NullableType<LegacySession>> {
    const entity = await this.sessionRepository.findOne({
      where: {
        id,
      },
    });

    return entity ? SessionMapper.toDomain(entity) : null;
  }

  async create(data: LegacySession): Promise<LegacySession> {
    const persistenceModel = SessionMapper.toPersistence(data);
    const savedEntity = await this.sessionRepository.save(
      this.sessionRepository.create(persistenceModel),
    );
    return SessionMapper.toDomain(savedEntity);
  }

  async update(
    id: LegacySession['id'],
    payload: Partial<
      Omit<LegacySession, 'id' | 'createdAt' | 'updatedAt' | 'deletedAt'>
    >,
  ): Promise<LegacySession | null> {
    const entity = await this.sessionRepository.findOne({
      where: { id },
    });

    if (!entity) {
      throw new Error('Session not found');
    }

    const updatedEntity = await this.sessionRepository.save(
      this.sessionRepository.create(
        SessionMapper.toPersistence({
          ...SessionMapper.toDomain(entity),
          ...payload,
        }),
      ),
    );

    return SessionMapper.toDomain(updatedEntity);
  }

  async deleteById(id: LegacySession['id']): Promise<void> {
    await this.sessionRepository.softDelete({
      id,
    });
  }

  async deleteByUserId(conditions: {
    userId: LegacyUser['id'];
  }): Promise<void> {
    await this.sessionRepository.softDelete({
      user: {
        id: conditions.userId,
      },
    });
  }

  async deleteByUserIdWithExclude(conditions: {
    userId: LegacyUser['id'];
    excludeSessionId: LegacySession['id'];
  }): Promise<void> {
    await this.sessionRepository.softDelete({
      user: {
        id: conditions.userId,
      },
      id: Not(conditions.excludeSessionId),
    });
  }
}
