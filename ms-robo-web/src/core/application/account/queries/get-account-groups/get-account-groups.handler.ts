import { Injectable } from '@nestjs/common';
import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import { GetAccountGroupsQuery } from './get-account-groups.query';
import { AccountGroupRepository } from '@persistence/repositories/abstracts';
import type { AccountGroupEntity } from '@persistence/entities';

@Injectable()
@QueryHandler(GetAccountGroupsQuery)
export class GetAccountGroupsHandler
  implements IQueryHandler<GetAccountGroupsQuery, AccountGroupEntity[]>
{
  constructor(
    private readonly accountGroupRepository: AccountGroupRepository,
  ) {}

  async execute(query: GetAccountGroupsQuery): Promise<AccountGroupEntity[]> {
    return this.accountGroupRepository.findAllWithPagination({
      paginationOptions: query.paginationOptions,
      filterOptions: query.filterOptions,
      sortOptions: query.sortOptions,
    });
  }
}
