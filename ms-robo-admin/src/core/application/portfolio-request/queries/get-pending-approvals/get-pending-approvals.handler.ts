import { Inject, Injectable } from '@nestjs/common';
import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import { GetPendingApprovalsQuery } from './get-pending-approvals.query';
import { PortfolioRequestRepositoryPort, PaginatedResult } from '../../ports';
import { PORTFOLIO_REQUEST_REPOSITORY } from '@shared/constants/injection-tokens';
import { AccountRequestEntity } from '@persistence/entities/account/account-request.entity';

@Injectable()
@QueryHandler(GetPendingApprovalsQuery)
export class GetPendingApprovalsHandler
  implements
    IQueryHandler<
      GetPendingApprovalsQuery,
      PaginatedResult<AccountRequestEntity>
    >
{
  constructor(
    @Inject(PORTFOLIO_REQUEST_REPOSITORY)
    private readonly portfolioRequestRepository: PortfolioRequestRepositoryPort,
  ) {}

  async execute(
    query: GetPendingApprovalsQuery,
  ): Promise<PaginatedResult<AccountRequestEntity>> {
    return this.portfolioRequestRepository.findPendingApprovals({
      page: query.page,
      limit: query.limit,
      sortBy: 'requestDate',
      sortOrder: 'DESC',
    });
  }
}
