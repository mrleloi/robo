import { Inject, Injectable } from '@nestjs/common';
import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { ConfirmPortfolioRequestCommand } from './confirm-portfolio-request.command';
import { ConfirmPortfolioRequestResult } from './confirm-portfolio-request.result';
import {
  PortfolioRequestRepositoryPort,
  PortfolioRequestNotificationPort,
  PortfolioPort,
} from '../../ports';
import {
  PORTFOLIO_REQUEST_REPOSITORY,
  PORTFOLIO_REQUEST_NOTIFICATION,
  PORTFOLIO_REPOSITORY,
  SUBMISSION_REPOSITORY,
  PORTFOLIO_DETAIL_REPOSITORY,
} from '@shared/constants/injection-tokens';
import { PortfolioDetailPort } from '@core/application/portfolio-request/ports/portfolio-detail.port';
import { SubmissionRepositoryPort } from '@core/application/questionnaire/ports/submission-repository.port';
import { AccountRequestStatus } from '@persistence/entities/enums';
import { PortfolioStatus } from '@persistence/entities/enums/portfolio.enum';
import { PortfolioRequestValidationService } from '@core/domain/portfolio-request/services';
import {
  PortfolioRequestNotFoundError,
  UnauthorizedConfirmationError,
  PortfolioRequestInvalidStatusTransitionError,
  RequestAlreadyConfirmedError,
} from '@core/domain/portfolio-request/errors';
import type { PortfolioAssignmentDetails } from '@persistence/entities/account/account-request.entity';
import { PortfolioAccountService } from '@core/application/shared/services/portfolio-account.service';

@Injectable()
@CommandHandler(ConfirmPortfolioRequestCommand)
export class ConfirmPortfolioRequestHandler
  implements
    ICommandHandler<
      ConfirmPortfolioRequestCommand,
      ConfirmPortfolioRequestResult
    >
{
  constructor(
    @Inject(PORTFOLIO_REQUEST_REPOSITORY)
    private readonly portfolioRequestRepository: PortfolioRequestRepositoryPort,
    @Inject(PORTFOLIO_REQUEST_NOTIFICATION)
    private readonly notificationPort: PortfolioRequestNotificationPort,
    @Inject(PORTFOLIO_REPOSITORY)
    private readonly portfolioRepository: PortfolioPort,
    @Inject(SUBMISSION_REPOSITORY)
    private readonly submissionRepository: SubmissionRepositoryPort,
    private readonly portfolioAccountService: PortfolioAccountService,
    @Inject(PORTFOLIO_DETAIL_REPOSITORY)
    private readonly portfolioDetailRepository: PortfolioDetailPort,
  ) {}

  async execute(
    command: ConfirmPortfolioRequestCommand,
  ): Promise<ConfirmPortfolioRequestResult> {
    // Find the request
    const request = await this.portfolioRequestRepository.findById(
      command.requestId,
    );

    if (!request) {
      throw new PortfolioRequestNotFoundError(command.requestId);
    }

    // Validate that request is pending user confirmation
    if (request.status !== AccountRequestStatus.PENDING_USER_CONFIRMATION) {
      if (
        request.status === AccountRequestStatus.APPROVED ||
        request.status === AccountRequestStatus.PROCESSING ||
        request.status === AccountRequestStatus.COMPLETED
      ) {
        throw new RequestAlreadyConfirmedError(command.requestId);
      }
      throw new PortfolioRequestInvalidStatusTransitionError(
        request.status as AccountRequestStatus,
        AccountRequestStatus.APPROVED,
      );
    }

    // Validate that the user is the target user
    const details = request.details as PortfolioAssignmentDetails;
    if (details?.targetUserId !== command.userId) {
      throw new UnauthorizedConfirmationError();
    }

    // Validate status transition
    PortfolioRequestValidationService.validateStatusTransition(
      request.status as AccountRequestStatus,
      AccountRequestStatus.APPROVED,
    );

    const confirmedAt = new Date();

    // Auto-approve: update request with confirmation
    const updatedDetails: Partial<PortfolioAssignmentDetails> = {
      ...details,
      userConfirmedAt: confirmedAt.toISOString(),
    };

    await this.portfolioRequestRepository.update(command.requestId, {
      status: AccountRequestStatus.APPROVED,
      approvedAt: confirmedAt,
      details: updatedDetails,
      updatedBy: command.confirmedBy,
      updatedIp: command.confirmedIp,
    });

    // Send confirmation notification
    const approvedRequest = await this.portfolioRequestRepository.findById(
      command.requestId,
    );
    await this.notificationPort.notifyUserConfirmed(approvedRequest!);

    // Auto-process: transition to PROCESSING
    await this.portfolioRequestRepository.update(command.requestId, {
      status: AccountRequestStatus.PROCESSING,
      updatedBy: command.confirmedBy,
      updatedIp: command.confirmedIp,
    });

    try {
      const result = await this.processPortfolioUpdate(
        command,
        details,
        confirmedAt,
      );
      return result;
    } catch (error) {
      // Mark request as failed on processing error
      await this.portfolioRequestRepository.update(command.requestId, {
        status: AccountRequestStatus.FAILED,
        rejectionReason:
          error instanceof Error ? error.message : 'Processing failed',
        updatedBy: command.confirmedBy,
        updatedIp: command.confirmedIp,
      });

      throw error;
    }
  }

  private async processPortfolioUpdate(
    command: ConfirmPortfolioRequestCommand,
    details: PortfolioAssignmentDetails,
    confirmedAt: Date,
  ): Promise<ConfirmPortfolioRequestResult> {
    // Resolve model portfolio
    const modelPortfolio = await this.portfolioRepository.findById(
      details.suggestedPortfolioId,
    );

    if (!modelPortfolio) {
      throw new Error(
        `Model portfolio ${details.suggestedPortfolioId} not found`,
      );
    }

    let portfolioId = details.currentPortfolioId;

    if (portfolioId) {
      // Update existing portfolio in-place (strategy change)
      const currentPortfolio =
        await this.portfolioRepository.findById(portfolioId);

      if (
        currentPortfolio &&
        currentPortfolio.riskLevel !== modelPortfolio.riskLevel
      ) {
        await this.portfolioRepository.update(portfolioId, {
          riskLevel: modelPortfolio.riskLevel,
          updatedBy: command.confirmedBy,
          updatedIp: command.confirmedIp,
        });

        await this.portfolioDetailRepository.deleteByPortfolioId(portfolioId);
        await this.portfolioAccountService.copyPortfolioDetailsFromModel(
          portfolioId,
          modelPortfolio.companyId,
          modelPortfolio.riskLevel,
          command.confirmedBy,
        );
      }
    } else {
      // Create new portfolio for first-time assignment
      const newPortfolio = await this.portfolioRepository.create({
        companyId: modelPortfolio.companyId,
        riskLevel: modelPortfolio.riskLevel,
        name: details.submissionId
          ? `Portfolio - ${details.submissionId}`
          : undefined,
        userId: details.targetUserId,
        status: PortfolioStatus.DRAFT,
        isPrimary: true,
        createdBy: command.confirmedBy,
        createdIp: command.confirmedIp,
      });

      await this.portfolioAccountService.copyPortfolioDetailsFromModel(
        newPortfolio.id,
        modelPortfolio.companyId,
        modelPortfolio.riskLevel,
        command.confirmedBy,
      );

      portfolioId = newPortfolio.id;
    }

    // Link submission to the portfolio
    if (details.submissionId && portfolioId) {
      await this.submissionRepository.update(details.submissionId, {
        portfolioId,
      });
    }

    // Complete request
    const processedAt = new Date();
    const completedRequest = await this.portfolioRequestRepository.update(
      command.requestId,
      {
        status: AccountRequestStatus.COMPLETED,
        processedAt,
        updatedBy: command.confirmedBy,
        updatedIp: command.confirmedIp,
      },
    );

    // Send completion notification
    await this.notificationPort.notifyRequestCompleted(completedRequest);

    return new ConfirmPortfolioRequestResult(
      completedRequest,
      AccountRequestStatus.COMPLETED,
      confirmedAt,
      portfolioId ?? undefined,
    );
  }
}
