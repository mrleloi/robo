import { Inject, Injectable } from '@nestjs/common';
import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import { GetPortfolioByIdQuery } from './get-portfolio-by-id.query';
import {
  PortfolioPort,
  PortfolioWithRequestStatus,
} from '@core/application/portfolio-request/ports';
import { PORTFOLIO_REPOSITORY } from '@shared/constants/injection-tokens';
import { PortfolioNotFoundError } from '@core/domain/portfolio/errors';
import { validatePortfolioOwnership } from '../../shared/portfolio-ownership.utils';

@Injectable()
@QueryHandler(GetPortfolioByIdQuery)
export class GetPortfolioByIdHandler
  implements IQueryHandler<GetPortfolioByIdQuery, PortfolioWithRequestStatus>
{
  constructor(
    @Inject(PORTFOLIO_REPOSITORY)
    private readonly portfolioRepository: PortfolioPort,
  ) {}

  async execute(
    query: GetPortfolioByIdQuery,
  ): Promise<PortfolioWithRequestStatus> {
    await validatePortfolioOwnership(
      this.portfolioRepository,
      query.portfolioId,
      query.userId,
    );

    const result = await this.portfolioRepository.findByIdWithRequestStatus(
      query.portfolioId,
    );

    if (!result) {
      throw new PortfolioNotFoundError(query.portfolioId);
    }

    return result;
  }
}
