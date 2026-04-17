import { Inject, Injectable } from '@nestjs/common';
import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { PinoLogger } from 'nestjs-pino';
import { CreateTrStrategyChangeRequestCommand } from './create-tr-strategy-change-request.command';
import {
  PortfolioRequestRepositoryPort,
  PortfolioPort,
  PortfolioRequestNotificationPort,
} from '@core/application/portfolio-request/ports';
import {
  PORTFOLIO_REQUEST_REPOSITORY,
  PORTFOLIO_REPOSITORY,
  PORTFOLIO_REQUEST_NOTIFICATION,
  SUBMISSION_REPOSITORY,
  USER_REPOSITORY,
} from '@shared/constants/injection-tokens';
import { AccountRequestType } from '@persistence/entities/enums';
import type { PortfolioAssignmentDetails } from '@persistence/entities/account/account-request.entity';
import { TrAccessService } from '@core/application/shared/services';
import { TrRequestHelper } from '@core/application/shared/services/tr-request.helper';
import { SubmissionRepositoryPort } from '@core/application/questionnaire/ports/submission-repository.port';
import { UserRepositoryPort } from '@core/application/identity/ports/user-repository.port';
import {
  ClientRepository,
  ClientAccountRepository,
} from '@persistence/repositories/abstracts/account.repository';

@Injectable()
@CommandHandler(CreateTrStrategyChangeRequestCommand)
export class CreateTrStrategyChangeRequestHandler
  implements ICommandHandler<CreateTrStrategyChangeRequestCommand>
{
  constructor(
    @Inject(PORTFOLIO_REQUEST_REPOSITORY)
    private readonly portfolioRequestRepository: PortfolioRequestRepositoryPort,
    @Inject(PORTFOLIO_REPOSITORY)
    private readonly portfolioRepository: PortfolioPort,
    @Inject(PORTFOLIO_REQUEST_NOTIFICATION)
    private readonly notificationPort: PortfolioRequestNotificationPort,
    private readonly trAccessService: TrAccessService,
    @Inject(SUBMISSION_REPOSITORY)
    private readonly submissionRepository: SubmissionRepositoryPort,
    @Inject(USER_REPOSITORY)
    private readonly userRepository: UserRepositoryPort,
    private readonly clientRepository: ClientRepository,
    private readonly clientAccountRepository: ClientAccountRepository,
    private readonly logger: PinoLogger,
  ) {
    this.logger.setContext(CreateTrStrategyChangeRequestHandler.name);
  }

  async execute(command: CreateTrStrategyChangeRequestCommand) {
    this.logger.info(
      {
        trUserId: command.trUserId,
        targetUserId: command.targetUserId,
        newRiskLevel: command.newRiskLevel,
      },
      'TR creating strategy change request for client',
    );

    // Step 1: Validate TR manages this client
    await TrRequestHelper.validateTrManagesClient(
      this.trAccessService,
      command.trUserId,
      command.targetUserId,
    );

    // Step 2: Get current portfolio and validate upgrade
    const currentPortfolio = await this.portfolioRepository.findById(
      command.currentPortfolioId,
    );

    if (!currentPortfolio) {
      throw new Error(`Portfolio ${command.currentPortfolioId} not found`);
    }

    // Step 3: Find model portfolio for the new risk level
    const modelPortfolio = await TrRequestHelper.findModelPortfolio(
      this.userRepository,
      this.portfolioRepository,
      command.targetUserId,
      command.newRiskLevel,
    );

    // Step 4: Check for duplicate pending requests
    // Get accountId from the submission linked to this portfolio, or from client_accounts
    const accountId = await this.getAccountIdForPortfolio(
      command.targetUserId,
      command.currentPortfolioId,
    );
    await TrRequestHelper.validateNoPendingRequest(
      this.portfolioRequestRepository,
      accountId,
      AccountRequestType.PORTFOLIO_CHANGE,
      'portfolio change',
    );

    // Step 5: Build request details
    const details: PortfolioAssignmentDetails = {
      requestType: 'change',
      initiatedBy: 'tr',
      targetUserId: command.targetUserId,
      currentPortfolioId: currentPortfolio.id,
      currentRiskLevel: currentPortfolio.riskLevel,
      suggestedPortfolioId: modelPortfolio.id,
      suggestedRiskLevel: command.newRiskLevel,
      riskProfile: {
        type: '',
        score: 0,
        isOverridden: false,
      },
    };

    // Step 6: Create the portfolio request
    const request = await TrRequestHelper.createPortfolioRequest(
      this.portfolioRequestRepository,
      {
        accountId,
        requesterId: command.trUserId,
        requestType: AccountRequestType.PORTFOLIO_CHANGE,
        details,
        createdBy: command.createdBy,
        createdIp: command.createdIp,
      },
    );

    // Step 7: Send notification
    await TrRequestHelper.notifyWithFallback(
      this.notificationPort,
      request,
      this.logger,
    );

    this.logger.info(
      {
        requestId: request.id,
        targetUserId: command.targetUserId,
        newRiskLevel: command.newRiskLevel,
      },
      'TR strategy change request created successfully',
    );

    return {
      requestId: request.id,
      targetUserId: command.targetUserId,
      currentRiskLevel: currentPortfolio.riskLevel,
      suggestedRiskLevel: command.newRiskLevel,
      status: request.status,
    };
  }

  private async getAccountIdForPortfolio(
    userId: string,
    portfolioId: string,
  ): Promise<string> {
    // Try to find via submission first
    const submissions = await this.submissionRepository.findByUser(userId);
    const match = submissions.find(
      (s) => s.portfolioId === portfolioId && s.accountId,
    );

    if (match) {
      return match.accountId!;
    }

    // Fallback: get any account for this user
    const client = await this.clientAccountRepository.findByClient(
      await this.getClientId(userId),
    );

    const activeAccount = client.find((ca) => ca.account?.deletedAt == null);

    if (!activeAccount) {
      throw new Error(`No account found for user ${userId}`);
    }

    return activeAccount.accountId;
  }

  private async getClientId(userId: string): Promise<string> {
    const client = await this.clientRepository.findByUser(userId);

    if (!client) {
      throw new Error(`No client found for user ${userId}`);
    }

    return client.id;
  }
}
