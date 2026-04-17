import { Inject, Injectable } from '@nestjs/common';
import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import { GetPendingConfirmationsQuery } from './get-pending-confirmations.query';
import { PortfolioRequestRepositoryPort, PaginatedResult } from '../../ports';
import { PORTFOLIO_REQUEST_REPOSITORY } from '@shared/constants/injection-tokens';
import { AccountRequestEntity } from '@persistence/entities/account/account-request.entity';

@Injectable()
@QueryHandler(GetPendingConfirmationsQuery)
export class GetPendingConfirmationsHandler
  implements
    IQueryHandler<
      GetPendingConfirmationsQuery,
      PaginatedResult<AccountRequestEntity>
    >
{
  constructor(
    @Inject(PORTFOLIO_REQUEST_REPOSITORY)
    private readonly portfolioRequestRepository: PortfolioRequestRepositoryPort,
  ) {}

  async execute(
    query: GetPendingConfirmationsQuery,
  ): Promise<PaginatedResult<AccountRequestEntity>> {
    return this.portfolioRequestRepository.findPendingUserConfirmations(
      query.userId,
      {
        page: query.page,
        limit: query.limit,
        sortBy: 'requestDate',
        sortOrder: 'DESC',
      },
    );
  }
}
