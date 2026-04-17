import { Inject, Injectable } from '@nestjs/common';
import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { DeletePortfolioCommand } from './delete-portfolio.command';
import { PortfolioPort } from '@core/application/portfolio-request/ports';
import { PORTFOLIO_REPOSITORY } from '@shared/constants/injection-tokens';
import {
  PortfolioNotFoundError,
  PortfolioAccessDeniedError,
} from '@core/domain/portfolio/errors';

@Injectable()
@CommandHandler(DeletePortfolioCommand)
export class DeletePortfolioHandler
  implements ICommandHandler<DeletePortfolioCommand, void>
{
  constructor(
    @Inject(PORTFOLIO_REPOSITORY)
    private readonly portfolioRepository: PortfolioPort,
  ) {}

  async execute(command: DeletePortfolioCommand): Promise<void> {
    // Check if user owns the portfolio
    const isOwner = await this.portfolioRepository.isOwner(
      command.portfolioId,
      command.userId,
    );

    if (!isOwner) {
      // Check if portfolio exists at all
      const exists = await this.portfolioRepository.findById(
        command.portfolioId,
      );
      if (!exists) {
        throw new PortfolioNotFoundError(command.portfolioId);
      }
      throw new PortfolioAccessDeniedError(command.portfolioId);
    }

    await this.portfolioRepository.softDelete(command.portfolioId);
  }
}
