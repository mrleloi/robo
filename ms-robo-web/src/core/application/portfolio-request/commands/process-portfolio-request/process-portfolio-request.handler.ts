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
import { PortfolioRequestSubmissionNotFoundError } from '@core/domain/portfolio-request/errors';
import { findAndValidatePortfolioRequest } from '../../shared/portfolio-request.utils';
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
    const request = await findAndValidatePortfolioRequest(
      this.portfolioRequestRepository,
      command.requestId,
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
