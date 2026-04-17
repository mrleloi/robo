import { Inject, Injectable } from '@nestjs/common';
import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import { WITHDRAW_REQUEST_REPOSITORY } from '@shared/constants/injection-tokens';
import { WithdrawRequestMapper } from '../../mappers';
import { GetWithdrawRequestsQuery } from './get-withdraw-requests.query';
import { GetWithdrawRequestsResult } from './get-withdraw-requests.result';
import type { WithdrawRequestRepositoryPort } from '../../ports/withdraw-request-repository.port';

@Injectable()
@QueryHandler(GetWithdrawRequestsQuery)
export class GetWithdrawRequestsHandler
  implements IQueryHandler<GetWithdrawRequestsQuery, GetWithdrawRequestsResult>
{
  constructor(
    @Inject(WITHDRAW_REQUEST_REPOSITORY)
    private readonly repository: WithdrawRequestRepositoryPort,
  ) {}

  async execute(
    query: GetWithdrawRequestsQuery,
  ): Promise<GetWithdrawRequestsResult> {
    const result = await this.repository.findWithFilters(query.filters, {
      page: query.page,
      limit: query.limit,
      sortBy: query.sortBy,
      sortOrder: query.sortOrder,
    });

    const data = result.data.map(WithdrawRequestMapper.toDetailedListItem);

    return new GetWithdrawRequestsResult(
      data,
      result.total,
      result.page,
      result.limit,
      result.totalPages,
    );
  }
}
