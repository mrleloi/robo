import { Injectable } from '@nestjs/common';
import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { TrCodeClientEntity, EntityStatus } from '@persistence/entities';
import { GetManagedClientsQuery } from './get-managed-clients.query';
import type { ManagedClientResult } from './get-managed-clients.result';

@Injectable()
@QueryHandler(GetManagedClientsQuery)
export class GetManagedClientsHandler
  implements IQueryHandler<GetManagedClientsQuery, ManagedClientResult[]>
{
  constructor(
    @InjectRepository(TrCodeClientEntity)
    private readonly trCodeClientRepo: Repository<TrCodeClientEntity>,
  ) {}

  async execute(query: GetManagedClientsQuery): Promise<ManagedClientResult[]> {
    const rows = await this.trCodeClientRepo
      .createQueryBuilder('tcc')
      .innerJoin('tcc.trCode', 'tc')
      .innerJoin('tc.agent', 'ag')
      .innerJoin('tcc.client', 'c')
      .leftJoin('c.user', 'u')
      .select([
        'DISTINCT c.id AS "clientId"',
        'c.name AS "clientName"',
        'c.user_id AS "userId"',
        'u.username AS "username"',
        'u."firstName" AS "firstName"',
        'u."lastName" AS "lastName"',
        'c.status AS "status"',
      ])
      .where('ag.userId = :userId', { userId: query.userId })
      .andWhere('tc.status = :status', { status: EntityStatus.ACTIVE })
      .andWhere('ag.deletedAt IS NULL')
      .andWhere('c.deletedAt IS NULL')
      .orderBy('c.name', 'ASC')
      .getRawMany();

    return rows;
  }
}
