import { Inject, Injectable } from '@nestjs/common';
import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';

import {
  PaginatedPortfolioResult,
  PortfolioPort,
} from '@core/application/portfolio-request/ports';
import { PORTFOLIO_REPOSITORY } from '@shared/constants/injection-tokens';

import { GetAllPortfoliosQuery } from './get-all-portfolios.query';

@Injectable()
@QueryHandler(GetAllPortfoliosQuery)
export class GetAllPortfoliosHandler
  implements IQueryHandler<GetAllPortfoliosQuery, PaginatedPortfolioResult>
{
  constructor(
    @Inject(PORTFOLIO_REPOSITORY)
    private readonly portfolioRepository: PortfolioPort,
  ) {}

  async execute(
    query: GetAllPortfoliosQuery,
  ): Promise<PaginatedPortfolioResult> {
    return this.portfolioRepository.findAllPaginated({
      page: query.page,
      limit: query.limit,
      sortBy: query.sortBy,
      sortOrder: query.sortOrder,
      search: query.search,
      riskLevel: query.riskLevel,
      companyId: query.companyId,
      status: query.status,
      userId: query.userId,
    });
  }
}
