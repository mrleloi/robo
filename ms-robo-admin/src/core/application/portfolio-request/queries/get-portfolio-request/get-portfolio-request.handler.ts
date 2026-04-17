import { Inject, Injectable } from '@nestjs/common';
import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import { GetPortfolioRequestQuery } from './get-portfolio-request.query';
import { PortfolioRequestRepositoryPort } from '../../ports';
import { PORTFOLIO_REQUEST_REPOSITORY } from '@shared/constants/injection-tokens';
import { AccountRequestEntity } from '@persistence/entities/account/account-request.entity';
import { PortfolioRequestNotFoundError } from '@core/domain/portfolio-request/errors';

@Injectable()
@QueryHandler(GetPortfolioRequestQuery)
export class GetPortfolioRequestHandler
  implements IQueryHandler<GetPortfolioRequestQuery, AccountRequestEntity>
{
  constructor(
    @Inject(PORTFOLIO_REQUEST_REPOSITORY)
    private readonly portfolioRequestRepository: PortfolioRequestRepositoryPort,
  ) {}

  async execute(
    query: GetPortfolioRequestQuery,
  ): Promise<AccountRequestEntity> {
    const request = await this.portfolioRequestRepository.findById(query.id);

    if (!request) {
      throw new PortfolioRequestNotFoundError(query.id);
    }

    return request;
  }
}
