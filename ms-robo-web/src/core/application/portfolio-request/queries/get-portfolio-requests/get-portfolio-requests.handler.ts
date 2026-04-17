import { Inject, Injectable } from '@nestjs/common';
import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import { GetPortfolioRequestsQuery } from './get-portfolio-requests.query';
import { PortfolioRequestRepositoryPort, PaginatedResult } from '../../ports';
import { PORTFOLIO_REQUEST_REPOSITORY } from '@shared/constants/injection-tokens';
import { AccountRequestEntity } from '@persistence/entities/account/account-request.entity';

@Injectable()
@QueryHandler(GetPortfolioRequestsQuery)
export class GetPortfolioRequestsHandler
  implements
    IQueryHandler<
      GetPortfolioRequestsQuery,
      PaginatedResult<AccountRequestEntity>
    >
{
  constructor(
    @Inject(PORTFOLIO_REQUEST_REPOSITORY)
    private readonly portfolioRequestRepository: PortfolioRequestRepositoryPort,
  ) {}

  async execute(
    query: GetPortfolioRequestsQuery,
  ): Promise<PaginatedResult<AccountRequestEntity>> {
    return this.portfolioRequestRepository.findWithFilters(
      {
        accountId: query.accountId,
        requesterId: query.requesterId,
        targetUserId: query.targetUserId,
        ownerUserId: query.ownerUserId,
        requestType: query.requestType,
        status: query.status,
        initiatedBy: query.initiatedBy,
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
  }
}
