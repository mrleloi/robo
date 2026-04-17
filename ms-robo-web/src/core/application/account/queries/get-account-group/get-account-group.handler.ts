import { Injectable } from '@nestjs/common';
import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import { GetAccountGroupQuery } from './get-account-group.query';
import { AccountGroupRepository } from '@persistence/repositories/abstracts';
import type { AccountGroupEntity } from '@persistence/entities';

@Injectable()
@QueryHandler(GetAccountGroupQuery)
export class GetAccountGroupHandler
  implements IQueryHandler<GetAccountGroupQuery, AccountGroupEntity | null>
{
  constructor(
    private readonly accountGroupRepository: AccountGroupRepository,
  ) {}

  async execute(
    query: GetAccountGroupQuery,
  ): Promise<AccountGroupEntity | null> {
    return this.accountGroupRepository.findById(query.id);
  }
}
