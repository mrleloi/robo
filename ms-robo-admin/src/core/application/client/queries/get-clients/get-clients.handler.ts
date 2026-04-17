import { Injectable } from '@nestjs/common';
import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import { EntityStatus } from '@persistence/entities';
import { ClientRepository } from '@persistence/repositories/abstracts';
import type { PaginatedResult } from '@shared/types/pagination.type';
import type { ClientEntity } from '@persistence/entities';
import { GetClientsQuery } from './get-clients.query';

@Injectable()
@QueryHandler(GetClientsQuery)
export class GetClientsHandler
  implements IQueryHandler<GetClientsQuery, PaginatedResult<ClientEntity>>
{
  constructor(private readonly clientRepository: ClientRepository) {}

  async execute(
    query: GetClientsQuery,
  ): Promise<PaginatedResult<ClientEntity>> {
    return this.clientRepository.findWithFilters(
      {
        search: query.filters.search,
        status: query.filters.status as EntityStatus | undefined,
      },
      query.options,
    );
  }
}
