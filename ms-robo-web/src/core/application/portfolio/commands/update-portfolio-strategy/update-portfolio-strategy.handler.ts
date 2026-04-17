import { Inject, Injectable } from '@nestjs/common';
import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { DataSource } from 'typeorm';
import { PinoLogger } from 'nestjs-pino';
import { UpdatePortfolioStrategyCommand } from './update-portfolio-strategy.command';
import { UpdatePortfolioStrategyResult } from './update-portfolio-strategy.result';
import { PortfolioPort } from '@core/application/portfolio-request/ports/portfolio.port';
import { PortfolioDetailPort } from '@core/application/portfolio-request/ports/portfolio-detail.port';
import { PortfolioAccountService } from '@core/application/shared/services';
import {
  PORTFOLIO_REPOSITORY,
  PORTFOLIO_DETAIL_REPOSITORY,
} from '@shared/constants/injection-tokens';
import { NoExistingStrategyError } from '@core/domain/portfolio/errors';

@Injectable()
@CommandHandler(UpdatePortfolioStrategyCommand)
export class UpdatePortfolioStrategyHandler
  implements
    ICommandHandler<
      UpdatePortfolioStrategyCommand,
      UpdatePortfolioStrategyResult
    >
{
  constructor(
    @Inject(PORTFOLIO_REPOSITORY)
    private readonly portfolioRepository: PortfolioPort,
    @Inject(PORTFOLIO_DETAIL_REPOSITORY)
    private readonly portfolioDetailRepository: PortfolioDetailPort,
    private readonly portfolioAccountService: PortfolioAccountService,
    private readonly dataSource: DataSource,
    private readonly logger: PinoLogger,
  ) {
    this.logger.setContext(UpdatePortfolioStrategyHandler.name);
  }

  async execute(
    command: UpdatePortfolioStrategyCommand,
  ): Promise<UpdatePortfolioStrategyResult> {
    const { userId, newRiskLevel } = command;

    this.logger.info(
      { userId, newRiskLevel },
      'Starting portfolio strategy update',
    );

    // Step 1: Find user's primary portfolio
    const currentPortfolio =
      await this.portfolioRepository.findPrimaryByUserId(userId);

    if (!currentPortfolio) {
      throw new NoExistingStrategyError();
    }

    // Step 2: No-op if same risk level
    if (currentPortfolio.riskLevel === newRiskLevel) {
      this.logger.info(
        { userId, riskLevel: newRiskLevel },
        'Risk level unchanged, skipping update',
      );
      return new UpdatePortfolioStrategyResult(currentPortfolio);
    }

    // Step 3: Update in-place within a transaction
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      // Update portfolio risk level
      const updatedPortfolio = await this.portfolioRepository.update(
        currentPortfolio.id,
        {
          riskLevel: newRiskLevel,
          updatedBy: userId,
        },
      );

      // Replace portfolio details with model template
      await this.portfolioDetailRepository.deleteByPortfolioId(
        currentPortfolio.id,
      );
      await this.portfolioAccountService.copyPortfolioDetailsFromModel(
        currentPortfolio.id,
        currentPortfolio.companyId,
        newRiskLevel,
        userId,
      );

      await queryRunner.commitTransaction();

      this.logger.info(
        {
          userId,
          portfolioId: currentPortfolio.id,
          oldRiskLevel: currentPortfolio.riskLevel,
          newRiskLevel,
        },
        'Portfolio strategy updated successfully',
      );

      return new UpdatePortfolioStrategyResult(updatedPortfolio);
    } catch (error) {
      await queryRunner.rollbackTransaction();

      this.logger.error(
        { error, userId },
        'Failed to update portfolio strategy, transaction rolled back',
      );

      throw error;
    } finally {
      await queryRunner.release();
    }
  }
}
