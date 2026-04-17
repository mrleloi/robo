import { Inject, Injectable } from '@nestjs/common';
import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { CreateAdminPortfolioRequestCommand } from './create-admin-portfolio-request.command';
import { CreateAdminPortfolioRequestResult } from './create-admin-portfolio-request.result';
import {
  PortfolioRequestRepositoryPort,
  PortfolioPort,
  PortfolioRequestNotificationPort,
} from '../../ports';
import { AccountRepository } from '@persistence/repositories/abstracts/account.repository';
import {
  PORTFOLIO_REQUEST_REPOSITORY,
  PORTFOLIO_REPOSITORY,
  PORTFOLIO_REQUEST_NOTIFICATION,
  ACCOUNT_REPOSITORY,
} from '@shared/constants/injection-tokens';
import {
  AccountRequestStatus,
  AccountRequestType,
  RiskLevel,
} from '@persistence/entities/enums';
import {
  PortfolioNotFoundError,
  PortfolioNotPrimaryError,
  DuplicatePendingRequestError,
  NoPortfolioChangeRequiredError,
  InvalidRiskProfileError,
} from '@core/domain/portfolio-request/errors';
import type {
  PortfolioAssignmentDetails,
  RiskProfileInfo,
} from '@persistence/entities/account/account-request.entity';

@Injectable()
@CommandHandler(CreateAdminPortfolioRequestCommand)
export class CreateAdminPortfolioRequestHandler
  implements
    ICommandHandler<
      CreateAdminPortfolioRequestCommand,
      CreateAdminPortfolioRequestResult
    >
{
  constructor(
    @Inject(PORTFOLIO_REQUEST_REPOSITORY)
    private readonly portfolioRequestRepository: PortfolioRequestRepositoryPort,
    @Inject(PORTFOLIO_REPOSITORY)
    private readonly portfolioRepository: PortfolioPort,
    @Inject(ACCOUNT_REPOSITORY)
    private readonly accountRepository: AccountRepository,
    @Inject(PORTFOLIO_REQUEST_NOTIFICATION)
    private readonly notificationPort: PortfolioRequestNotificationPort,
  ) {}

  async execute(
    command: CreateAdminPortfolioRequestCommand,
  ): Promise<CreateAdminPortfolioRequestResult> {
    // Step 1: Find current portfolio
    const currentPortfolio = await this.portfolioRepository.findById(
      command.portfolioId,
    );

    if (!currentPortfolio) {
      throw new PortfolioNotFoundError(command.portfolioId);
    }

    // Validate: must be primary portfolio
    if (!currentPortfolio.isPrimary) {
      throw new PortfolioNotPrimaryError(command.portfolioId);
    }

    // Step 2: Resolve accountId from portfolio owner
    const account = await this.accountRepository.findDefaultByUserId(
      currentPortfolio.userId!,
    );

    if (!account) {
      throw new PortfolioNotFoundError(`No account found for portfolio owner`);
    }

    const accountId = account.id;

    // Step 3: Resolve the suggested portfolio
    let suggestedPortfolio;

    if (command.suggestedPortfolioId) {
      suggestedPortfolio = await this.portfolioRepository.findById(
        command.suggestedPortfolioId,
      );
      if (!suggestedPortfolio) {
        throw new PortfolioNotFoundError(command.suggestedPortfolioId);
      }
    } else if (command.suggestedRiskLevel) {
      const riskLevel = command.suggestedRiskLevel as RiskLevel;
      suggestedPortfolio =
        await this.portfolioRepository.findModelPortfolioByCompanyAndRiskLevel(
          currentPortfolio.companyId,
          riskLevel,
        );
      if (!suggestedPortfolio) {
        throw new PortfolioNotFoundError(
          `No model portfolio found for risk level: ${riskLevel}`,
        );
      }
    } else {
      throw new InvalidRiskProfileError(
        'Either suggestedPortfolioId or suggestedRiskLevel must be provided',
      );
    }

    // Step 4: Validate portfolio change is needed
    if (command.portfolioId === suggestedPortfolio.id) {
      throw new NoPortfolioChangeRequiredError();
    }

    // Step 5: Determine request type
    const requestType = AccountRequestType.PORTFOLIO_CHANGE;

    // Step 6: Check for duplicate pending requests
    const hasPending = await this.portfolioRequestRepository.hasPendingRequest(
      accountId,
      requestType,
    );

    if (hasPending) {
      throw new DuplicatePendingRequestError(accountId, 'portfolio change');
    }

    // Step 7: Build risk profile from suggested portfolio (admin override)
    const riskProfile: RiskProfileInfo = {
      type: suggestedPortfolio.riskLevel,
      score: 0,
      isOverridden: true,
    };

    // Step 8: Build the details object
    const details: PortfolioAssignmentDetails = {
      requestType: 'change',
      initiatedBy: 'admin',
      targetUserId: command.targetUserId,
      currentPortfolioId: command.portfolioId,
      currentRiskLevel: currentPortfolio.riskLevel,
      suggestedPortfolioId: suggestedPortfolio.id,
      suggestedRiskLevel: suggestedPortfolio.riskLevel,
      riskProfile,
      reason: command.reason,
    };

    // Step 9: Create the request with PENDING_USER_CONFIRMATION status
    const request = await this.portfolioRequestRepository.create({
      accountId,
      requesterId: command.adminId,
      requestType,
      requestDate: new Date(),
      status: AccountRequestStatus.PENDING_USER_CONFIRMATION,
      details,
      createdBy: command.createdBy,
      createdIp: command.createdIp,
    });

    // Step 10: Send notifications
    await this.notificationPort.notifyAdminRequestCreated(request);
    await this.notificationPort.notifyPendingUserConfirmation(request);

    return new CreateAdminPortfolioRequestResult(
      request,
      command.targetUserId,
      suggestedPortfolio.id,
      suggestedPortfolio.riskLevel,
      true,
    );
  }
}
