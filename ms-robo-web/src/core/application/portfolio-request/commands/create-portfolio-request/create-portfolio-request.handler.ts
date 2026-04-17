import { Inject, Injectable } from '@nestjs/common';
import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { CreatePortfolioRequestCommand } from './create-portfolio-request.command';
import { CreatePortfolioRequestResult } from './create-portfolio-request.result';
import {
  PortfolioRequestRepositoryPort,
  PortfolioPort,
  PortfolioRequestNotificationPort,
} from '../../ports';
import {
  PORTFOLIO_REQUEST_REPOSITORY,
  PORTFOLIO_REPOSITORY,
  PORTFOLIO_REQUEST_NOTIFICATION,
} from '@shared/constants/injection-tokens';
import {
  AccountRequestStatus,
  AccountRequestType,
} from '@persistence/entities/enums';
import { PortfolioRequestValidationService } from '@core/domain/portfolio-request/services';
import {
  PortfolioNotFoundError,
  DuplicatePendingRequestError,
  NoPortfolioChangeRequiredError,
} from '@core/domain/portfolio-request/errors';
import type { PortfolioAssignmentDetails } from '@persistence/entities/account/account-request.entity';

@Injectable()
@CommandHandler(CreatePortfolioRequestCommand)
export class CreatePortfolioRequestHandler
  implements
    ICommandHandler<CreatePortfolioRequestCommand, CreatePortfolioRequestResult>
{
  constructor(
    @Inject(PORTFOLIO_REQUEST_REPOSITORY)
    private readonly portfolioRequestRepository: PortfolioRequestRepositoryPort,
    @Inject(PORTFOLIO_REPOSITORY)
    private readonly portfolioRepository: PortfolioPort,
    @Inject(PORTFOLIO_REQUEST_NOTIFICATION)
    private readonly notificationPort: PortfolioRequestNotificationPort,
  ) {}

  async execute(
    command: CreatePortfolioRequestCommand,
  ): Promise<CreatePortfolioRequestResult> {
    // Get the suggested portfolio
    const suggestedPortfolio = await this.portfolioRepository.findById(
      command.suggestedPortfolioId,
    );

    if (!suggestedPortfolio) {
      throw new PortfolioNotFoundError(command.suggestedPortfolioId);
    }

    // Determine request type (assignment or change)
    const requestType = PortfolioRequestValidationService.determineRequestType(
      command.currentPortfolioId,
    );

    // For portfolio change, validate that the portfolio is actually different
    if (requestType === AccountRequestType.PORTFOLIO_CHANGE) {
      if (command.currentPortfolioId === command.suggestedPortfolioId) {
        throw new NoPortfolioChangeRequiredError();
      }
    }

    // Check for duplicate pending requests
    const hasPending = await this.portfolioRequestRepository.hasPendingRequest(
      command.accountId,
      requestType,
    );

    if (hasPending) {
      throw new DuplicatePendingRequestError(
        command.accountId,
        requestType === AccountRequestType.PORTFOLIO_ASSIGNMENT
          ? 'portfolio assignment'
          : 'portfolio change',
      );
    }

    // Get current portfolio details if exists
    let currentRiskLevel: string | null = null;

    if (command.currentPortfolioId) {
      const currentPortfolio = await this.portfolioRepository.findById(
        command.currentPortfolioId,
      );
      if (currentPortfolio) {
        currentRiskLevel = currentPortfolio.riskLevel;
      }
    }

    // Build the details object
    const details: PortfolioAssignmentDetails = {
      requestType:
        requestType === AccountRequestType.PORTFOLIO_ASSIGNMENT
          ? 'assignment'
          : 'change',
      initiatedBy: 'user',
      submissionId: command.submissionId,
      currentPortfolioId: command.currentPortfolioId,
      currentRiskLevel,
      suggestedPortfolioId: command.suggestedPortfolioId,
      suggestedRiskLevel: suggestedPortfolio.riskLevel,
      riskProfile: command.riskProfile,
    };

    // Create the request
    const request = await this.portfolioRequestRepository.create({
      accountId: command.accountId,
      requesterId: command.userId,
      requestType,
      requestDate: new Date(),
      status: AccountRequestStatus.PENDING_APPROVAL,
      details,
      createdBy: command.createdBy,
      createdIp: command.createdIp,
    });

    // Send notifications
    await this.notificationPort.notifyRequestCreated(request);

    return new CreatePortfolioRequestResult(
      request,
      details.requestType,
      suggestedPortfolio.id,
      suggestedPortfolio.riskLevel,
    );
  }
}
