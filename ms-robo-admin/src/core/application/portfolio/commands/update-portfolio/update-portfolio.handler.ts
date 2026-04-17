import { Inject, Injectable } from '@nestjs/common';
import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { UpdatePortfolioCommand } from './update-portfolio.command';
import { PortfolioPort } from '@core/application/portfolio-request/ports';
import { PORTFOLIO_REPOSITORY } from '@shared/constants/injection-tokens';
import { PortfolioEntity } from '@persistence/entities/portfolio/portfolio.entity';
import {
  PortfolioNotFoundError,
  PortfolioAccessDeniedError,
} from '@core/domain/portfolio/errors';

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
    // Skip ownership check for admin access (userId undefined)
    if (command.userId) {
      const isOwner = await this.portfolioRepository.isOwner(
        command.portfolioId,
        command.userId,
      );

      if (!isOwner) {
        const exists = await this.portfolioRepository.findById(
          command.portfolioId,
        );
        if (!exists) {
          throw new PortfolioNotFoundError(command.portfolioId);
        }
        throw new PortfolioAccessDeniedError(command.portfolioId);
      }
    }

    return this.portfolioRepository.update(command.portfolioId, {
      name: command.name,
      description: command.description,
      riskLevel: command.riskLevel,
      status: command.status,
      isPrimary: command.isPrimary,
      updatedBy: command.updatedBy,
      updatedIp: command.updatedIp,
    });
  }
}
