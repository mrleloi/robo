import { Inject, Injectable } from '@nestjs/common';
import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { ProcessPortfolioRequestCommand } from './process-portfolio-request.command';
import { ProcessPortfolioRequestResult } from './process-portfolio-request.result';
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
@CommandHandler(ProcessPortfolioRequestCommand)
export class ProcessPortfolioRequestHandler
  implements
    ICommandHandler<
      ProcessPortfolioRequestCommand,
      ProcessPortfolioRequestResult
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
    command: ProcessPortfolioRequestCommand,
  ): Promise<ProcessPortfolioRequestResult> {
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

    // Validate status - must be APPROVED to process
    PortfolioRequestValidationService.validateStatusTransition(
      request.status as AccountRequestStatus,
      AccountRequestStatus.PROCESSING,
    );

    const details = request.details as PortfolioAssignmentDetails;

    // Update request to PROCESSING
    await this.portfolioRequestRepository.update(command.requestId, {
      status: AccountRequestStatus.PROCESSING,
      updatedBy: command.processedBy,
      updatedIp: command.processedIp,
    });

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

      const processedAt = new Date();

      // Mark request as completed
      const updatedRequest = await this.portfolioRequestRepository.update(
        command.requestId,
        {
          status: AccountRequestStatus.COMPLETED,
          processedAt,
          updatedBy: command.processedBy,
          updatedIp: command.processedIp,
        },
      );

      // Send notification
      await this.notificationPort.notifyRequestCompleted(updatedRequest);

      return new ProcessPortfolioRequestResult(
        updatedRequest,
        details.suggestedPortfolioId,
        processedAt,
      );
    } catch (error) {
      // Mark request as failed
      await this.portfolioRequestRepository.update(command.requestId, {
        status: AccountRequestStatus.FAILED,
        rejectionReason:
          error instanceof Error ? error.message : 'Processing failed',
        updatedBy: command.processedBy,
        updatedIp: command.processedIp,
      });

      throw error;
    }
  }
}
