import { Inject, Injectable } from '@nestjs/common';
import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { DeletePortfolioCommand } from './delete-portfolio.command';
import { PortfolioPort } from '@core/application/portfolio-request/ports';
import { PORTFOLIO_REPOSITORY } from '@shared/constants/injection-tokens';
import { validatePortfolioOwnership } from '../../shared/portfolio-ownership.utils';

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
    await validatePortfolioOwnership(
      this.portfolioRepository,
      command.portfolioId,
      command.userId,
    );

    await this.portfolioRepository.softDelete(command.portfolioId);
  }
}
