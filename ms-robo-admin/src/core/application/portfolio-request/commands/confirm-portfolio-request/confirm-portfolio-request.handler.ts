import { Inject, Injectable } from '@nestjs/common';
import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { ConfirmPortfolioRequestCommand } from './confirm-portfolio-request.command';
import { ConfirmPortfolioRequestResult } from './confirm-portfolio-request.result';
import {
  PortfolioRequestRepositoryPort,
  PortfolioRequestNotificationPort,
} from '../../ports';
import { SubmissionRepositoryPort } from '@core/application/questionnaire/ports';
import {
  PORTFOLIO_REQUEST_REPOSITORY,
  PORTFOLIO_REQUEST_NOTIFICATION,
  SUBMISSION_REPOSITORY,
} from '@shared/constants/injection-tokens';
import { AccountRequestStatus } from '@persistence/entities/enums';
import { PortfolioRequestValidationService } from '@core/domain/portfolio-request/services';
import {
  PortfolioRequestNotFoundError,
  UnauthorizedConfirmationError,
  PortfolioRequestInvalidStatusTransitionError,
  RequestAlreadyConfirmedError,
  PortfolioRequestSubmissionNotFoundError,
} from '@core/domain/portfolio-request/errors';
import type { PortfolioAssignmentDetails } from '@persistence/entities/account/account-request.entity';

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
    @Inject(SUBMISSION_REPOSITORY)
    private readonly submissionRepository: SubmissionRepositoryPort,
    @Inject(PORTFOLIO_REQUEST_NOTIFICATION)
    private readonly notificationPort: PortfolioRequestNotificationPort,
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
    if (
      request.status !==
      (AccountRequestStatus.PENDING_USER_CONFIRMATION as string)
    ) {
      if (
        request.status === (AccountRequestStatus.APPROVED as string) ||
        request.status === (AccountRequestStatus.PROCESSING as string) ||
        request.status === (AccountRequestStatus.COMPLETED as string)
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

    // Update the request with confirmation - auto-approve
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

    // Auto-assign portfolio (merged from process step)
    try {
      // Update submission only if one is linked (user-initiated requests)
      if (details.submissionId) {
        const submission = await this.submissionRepository.findById(
          details.submissionId,
        );

        if (!submission) {
          throw new PortfolioRequestSubmissionNotFoundError(
            details.submissionId,
          );
        }

        await this.submissionRepository.update(details.submissionId, {
          portfolioId: details.suggestedPortfolioId,
        });
      }

      const updatedRequest = await this.portfolioRequestRepository.update(
        command.requestId,
        {
          processedAt: confirmedAt,
          updatedBy: command.confirmedBy,
          updatedIp: command.confirmedIp,
        },
      );

      // Send notifications
      await this.notificationPort.notifyUserConfirmed(updatedRequest);
      await this.notificationPort.notifyRequestApproved(updatedRequest);

      return new ConfirmPortfolioRequestResult(
        updatedRequest,
        AccountRequestStatus.APPROVED,
        confirmedAt,
      );
    } catch (error) {
      // Mark request as failed if portfolio assignment fails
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
}
