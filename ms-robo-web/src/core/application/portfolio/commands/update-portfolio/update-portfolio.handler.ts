import { Inject, Injectable } from '@nestjs/common';
import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { UpdatePortfolioCommand } from './update-portfolio.command';
import { PortfolioPort } from '@core/application/portfolio-request/ports';
import { PORTFOLIO_REPOSITORY } from '@shared/constants/injection-tokens';
import { PortfolioEntity } from '@persistence/entities/portfolio/portfolio.entity';
import { validatePortfolioOwnership } from '../../shared/portfolio-ownership.utils';

@Injectable()
@CommandHandler(UpdatePortfolioCommand)
export class UpdatePortfolioHandler
  implements ICommandHandler<UpdatePortfolioCommand, PortfolioEntity>
{
  constructor(
    @Inject(PORTFOLIO_REPOSITORY)
    private readonly portfolioRepository: PortfolioPort,
  ) {}

  async execute(command: UpdatePortfolioCommand): Promise<PortfolioEntity> {
    await validatePortfolioOwnership(
      this.portfolioRepository,
      command.portfolioId,
      command.userId,
    );

    return this.portfolioRepository.update(command.portfolioId, {
      name: command.name,
      description: command.description,
      riskLevel: command.riskLevel,
      updatedBy: command.updatedBy,
      updatedIp: command.updatedIp,
    });
  }
}
