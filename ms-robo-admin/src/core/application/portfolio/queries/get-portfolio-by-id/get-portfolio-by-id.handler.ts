import { Inject, Injectable } from '@nestjs/common';
import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import { GetPortfolioByIdQuery } from './get-portfolio-by-id.query';
import {
  PortfolioPort,
  PortfolioWithRequestStatus,
} from '@core/application/portfolio-request/ports';
import { PORTFOLIO_REPOSITORY } from '@shared/constants/injection-tokens';
import {
  PortfolioNotFoundError,
  PortfolioAccessDeniedError,
} from '@core/domain/portfolio/errors';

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
    // Skip ownership check for admin access (userId undefined)
    if (query.userId) {
      const isOwner = await this.portfolioRepository.isOwner(
        query.portfolioId,
        query.userId,
      );

      if (!isOwner) {
        const exists = await this.portfolioRepository.findById(
          query.portfolioId,
        );
        if (!exists) {
          throw new PortfolioNotFoundError(query.portfolioId);
        }
        throw new PortfolioAccessDeniedError(query.portfolioId);
      }
    }

    const result = await this.portfolioRepository.findByIdWithRequestStatus(
      query.portfolioId,
    );

    if (!result) {
      throw new PortfolioNotFoundError(query.portfolioId);
    }

    return result;
  }
}
