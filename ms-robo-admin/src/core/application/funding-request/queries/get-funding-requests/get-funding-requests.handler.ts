import { Inject, Injectable } from '@nestjs/common';
import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import { FUNDING_REQUEST_REPOSITORY } from '@shared/constants/injection-tokens';
import { GetFundingRequestsQuery } from './get-funding-requests.query';
import { GetFundingRequestsResult } from './get-funding-requests.result';
import { mapToFundingRequestListItem } from '../funding-request.mapper';
import type { FundingRequestRepositoryPort } from '../../ports/funding-request-repository.port';

@Injectable()
@QueryHandler(GetFundingRequestsQuery)
export class GetFundingRequestsHandler
  implements IQueryHandler<GetFundingRequestsQuery, GetFundingRequestsResult>
{
  constructor(
    @Inject(FUNDING_REQUEST_REPOSITORY)
    private readonly repository: FundingRequestRepositoryPort,
  ) {}

  async execute(
    query: GetFundingRequestsQuery,
  ): Promise<GetFundingRequestsResult> {
    const result = await this.repository.findWithFilters(
      {
        requesterId: query.userId,
        accountId: query.accountId,
        status: query.status,
        fromDate: query.fromDate,
        toDate: query.toDate,
      },
      {
        page: query.page,
        limit: query.limit,
        sortBy: query.sortBy,
        sortOrder: query.sortOrder,
      },
    );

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
