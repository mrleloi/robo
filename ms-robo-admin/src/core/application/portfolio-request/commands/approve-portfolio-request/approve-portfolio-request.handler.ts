import { Inject, Injectable } from '@nestjs/common';
import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { ApprovePortfolioRequestCommand } from './approve-portfolio-request.command';
import { ApprovePortfolioRequestResult } from './approve-portfolio-request.result';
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
  RequestAlreadyProcessedError,
  PortfolioRequestSubmissionNotFoundError,
} from '@core/domain/portfolio-request/errors';
import type { PortfolioAssignmentDetails } from '@persistence/entities/account/account-request.entity';

@Injectable()
@CommandHandler(ApprovePortfolioRequestCommand)
export class ApprovePortfolioRequestHandler
  implements
    ICommandHandler<
      ApprovePortfolioRequestCommand,
      ApprovePortfolioRequestResult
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
    command: ApprovePortfolioRequestCommand,
  ): Promise<ApprovePortfolioRequestResult> {
    // Find the request
    const request = await this.portfolioRequestRepository.findById(
      command.requestId,
    );

    if (!request) {
      throw new PortfolioRequestNotFoundError(command.requestId);
    }

    // Check if already processed
    if (
      PortfolioRequestValidationService.isFinalStatus(
        request.status as AccountRequestStatus,
      )
    ) {
      throw new RequestAlreadyProcessedError(command.requestId);
    }

    // Validate status transition
    PortfolioRequestValidationService.validateStatusTransition(
      request.status as AccountRequestStatus,
      AccountRequestStatus.APPROVED,
    );

    const approvedAt = new Date();

    // Update the request status to APPROVED
    await this.portfolioRequestRepository.update(command.requestId, {
      status: AccountRequestStatus.APPROVED,
      approverId: command.approverId,
      approvedAt,
      updatedBy: command.approvedBy,
      updatedIp: command.approvedIp,
    });

    // Auto-assign portfolio (merged from process step)
    const details = request.details as PortfolioAssignmentDetails;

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
          processedAt: approvedAt,
          updatedBy: command.approvedBy,
          updatedIp: command.approvedIp,
        },
      );

      // Send notification
      await this.notificationPort.notifyRequestApproved(updatedRequest);

      return new ApprovePortfolioRequestResult(updatedRequest, approvedAt);
    } catch (error) {
      // Mark request as failed if portfolio assignment fails
      await this.portfolioRequestRepository.update(command.requestId, {
        status: AccountRequestStatus.FAILED,
        rejectionReason:
          error instanceof Error ? error.message : 'Processing failed',
        updatedBy: command.approvedBy,
        updatedIp: command.approvedIp,
      });

      throw error;
    }
  }
}
