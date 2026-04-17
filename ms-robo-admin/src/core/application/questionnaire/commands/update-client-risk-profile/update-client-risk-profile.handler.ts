import { Inject, Injectable } from '@nestjs/common';
import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { PinoLogger } from 'nestjs-pino';
import { UpdateClientRiskProfileCommand } from './update-client-risk-profile.command';
import { UpdateClientRiskProfileResult } from './update-client-risk-profile.result';
import { SubmissionRepositoryPort } from '../../ports/submission-repository.port';
import {
  SUBMISSION_REPOSITORY,
  PORTFOLIO_REPOSITORY,
} from '@shared/constants/injection-tokens';
import {
  SubmissionNotFoundError,
  InvalidRiskProfileTypeError,
} from '@core/domain/questionnaire/errors';
import { PortfolioPort } from '@core/application/portfolio-request/ports/portfolio.port';
import { RiskProfileType } from '@core/domain/questionnaire/value-objects/risk-profile.vo';
import { RiskLevel } from '@persistence/entities/enums/holdings.enum';

const RISK_PROFILE_GOAL = 'RISK_PROFILE';

const VALID_RISK_PROFILE_TYPES: string[] = Object.values(RiskProfileType);

const RISK_PROFILE_TO_RISK_LEVEL: Record<string, RiskLevel> = {
  [RiskProfileType.AGGRESSIVE]: RiskLevel.HIGH,
  [RiskProfileType.BALANCED]: RiskLevel.MEDIUM,
  [RiskProfileType.CONSERVATIVE]: RiskLevel.LOW,
};

@Injectable()
@CommandHandler(UpdateClientRiskProfileCommand)
export class UpdateClientRiskProfileHandler
  implements
    ICommandHandler<
      UpdateClientRiskProfileCommand,
      UpdateClientRiskProfileResult
    >
{
  constructor(
    @Inject(SUBMISSION_REPOSITORY)
    private readonly submissionRepository: SubmissionRepositoryPort,
    @Inject(PORTFOLIO_REPOSITORY)
    private readonly portfolioRepository: PortfolioPort,
    private readonly logger: PinoLogger,
  ) {
    this.logger.setContext(UpdateClientRiskProfileHandler.name);
  }

  async execute(
    command: UpdateClientRiskProfileCommand,
  ): Promise<UpdateClientRiskProfileResult> {
    const { clientId, newRiskProfileType, reason, updatedBy } = command;

    // Validate risk profile type
    if (!VALID_RISK_PROFILE_TYPES.includes(newRiskProfileType)) {
      throw new InvalidRiskProfileTypeError(newRiskProfileType);
    }

    const newRiskLevel = RISK_PROFILE_TO_RISK_LEVEL[newRiskProfileType];

    // Find the latest RISK_PROFILE submission for this user
    const submissions = await this.submissionRepository.findByUserAndGoal(
      clientId,
      RISK_PROFILE_GOAL,
    );

    if (!submissions || submissions.length === 0) {
      throw new SubmissionNotFoundError(clientId);
    }

    const latestSubmission = submissions[0];

    this.logger.info(
      {
        clientId,
        submissionId: latestSubmission.id,
        oldPortfolioId: latestSubmission.portfolioId,
        newRiskProfileType,
        reason,
        updatedBy,
      },
      'Admin overriding client risk profile',
    );

    // Mark the submission as admin-overridden
    await this.submissionRepository.update(latestSubmission.id, {
      userOverride: true,
      updatedBy,
    });

    // Update the linked portfolio's risk level if exists
    if (latestSubmission.portfolioId) {
      await this.portfolioRepository.update(latestSubmission.portfolioId, {
        riskLevel: newRiskLevel,
        updatedBy,
      });

      this.logger.info(
        {
          portfolioId: latestSubmission.portfolioId,
          newRiskLevel,
        },
        'Portfolio risk level updated',
      );
    }

    return new UpdateClientRiskProfileResult(
      latestSubmission.id,
      clientId,
      newRiskProfileType,
      newRiskLevel,
      true,
      latestSubmission.portfolioId,
    );
  }
}
