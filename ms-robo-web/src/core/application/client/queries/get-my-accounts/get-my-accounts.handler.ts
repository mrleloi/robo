import { Injectable } from '@nestjs/common';
import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import { GetMyAccountsQuery } from './get-my-accounts.query';
import { GetMyAccountsResult } from './get-my-accounts.result';
import { AccountRepository } from '@persistence/repositories/abstracts';

@Injectable()
@QueryHandler(GetMyAccountsQuery)
export class GetMyAccountsHandler
  implements IQueryHandler<GetMyAccountsQuery, GetMyAccountsResult>
{
  constructor(private readonly accountRepository: AccountRepository) {}

  async execute(query: GetMyAccountsQuery): Promise<GetMyAccountsResult> {
    return this.accountRepository.findByUserIdWithPortfolios(query.userId);
  }
}
