import { Inject, Injectable } from '@nestjs/common';
import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import { GetMyPortfoliosQuery } from './get-my-portfolios.query';
import {
  PortfolioPort,
  PaginatedPortfolioResult,
} from '@core/application/portfolio-request/ports';
import { PORTFOLIO_REPOSITORY } from '@shared/constants/injection-tokens';

@Injectable()
@QueryHandler(GetMyPortfoliosQuery)
export class GetMyPortfoliosHandler
  implements IQueryHandler<GetMyPortfoliosQuery, PaginatedPortfolioResult>
{
  constructor(
    @Inject(PORTFOLIO_REPOSITORY)
    private readonly portfolioRepository: PortfolioPort,
  ) {}

  async execute(
    query: GetMyPortfoliosQuery,
  ): Promise<PaginatedPortfolioResult> {
    return this.portfolioRepository.findByUserId(query.userId, {
      page: query.page,
      limit: query.limit,
      sortBy: query.sortBy,
      sortOrder: query.sortOrder,
    });
  }
}
