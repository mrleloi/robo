import { Inject, Injectable } from '@nestjs/common';
import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import { FUNDING_REQUEST_REPOSITORY } from '@shared/constants/injection-tokens';
import { GetPendingFundingApprovalsQuery } from './get-pending-funding-approvals.query';
import { GetFundingRequestsResult } from '../get-funding-requests/get-funding-requests.result';
import { mapToFundingRequestListItem } from '../funding-request.mapper';
import type { FundingRequestRepositoryPort } from '../../ports/funding-request-repository.port';

@Injectable()
@QueryHandler(GetPendingFundingApprovalsQuery)
export class GetPendingFundingApprovalsHandler
  implements
    IQueryHandler<GetPendingFundingApprovalsQuery, GetFundingRequestsResult>
{
  constructor(
    @Inject(FUNDING_REQUEST_REPOSITORY)
    private readonly repository: FundingRequestRepositoryPort,
  ) {}

  async execute(
    query: GetPendingFundingApprovalsQuery,
  ): Promise<GetFundingRequestsResult> {
    const result = await this.repository.findPendingApprovals({
      page: query.page,
      limit: query.limit,
      sortBy: query.sortBy,
      sortOrder: query.sortOrder,
    });

    const items = result.data.map(mapToFundingRequestListItem);

    return new GetFundingRequestsResult(
      items,
      result.total,
      result.page,
      result.limit,
      result.totalPages,
    );
  }
}
