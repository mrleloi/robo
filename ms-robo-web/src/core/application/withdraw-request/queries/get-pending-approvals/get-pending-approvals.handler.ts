import { Inject, Injectable } from '@nestjs/common';
import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import { WITHDRAW_REQUEST_REPOSITORY } from '@shared/constants/injection-tokens';
import { WithdrawRequestMapper } from '../../mappers';
import { GetPendingApprovalsQuery } from './get-pending-approvals.query';
import { GetWithdrawRequestsResult } from '../get-withdraw-requests/get-withdraw-requests.result';
import type { WithdrawRequestRepositoryPort } from '../../ports/withdraw-request-repository.port';

@Injectable()
@QueryHandler(GetPendingApprovalsQuery)
export class GetPendingApprovalsHandler
  implements IQueryHandler<GetPendingApprovalsQuery, GetWithdrawRequestsResult>
{
  constructor(
    @Inject(WITHDRAW_REQUEST_REPOSITORY)
    private readonly repository: WithdrawRequestRepositoryPort,
  ) {}

  async execute(
    query: GetPendingApprovalsQuery,
  ): Promise<GetWithdrawRequestsResult> {
    const result = await this.repository.findPendingApprovals({
      page: query.page,
      limit: query.limit,
      sortBy: query.sortBy,
      sortOrder: query.sortOrder,
    });

    const data = result.data.map(WithdrawRequestMapper.toListItem);

    return new GetWithdrawRequestsResult(
      data,
      result.total,
      result.page,
      result.limit,
      result.totalPages,
    );
  }
}
