import { Inject, Injectable } from '@nestjs/common';
import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { RejectPortfolioRequestCommand } from './reject-portfolio-request.command';
import { RejectPortfolioRequestResult } from './reject-portfolio-request.result';
import {
  PortfolioRequestRepositoryPort,
  PortfolioRequestNotificationPort,
} from '../../ports';
import {
  PORTFOLIO_REQUEST_REPOSITORY,
  PORTFOLIO_REQUEST_NOTIFICATION,
} from '@shared/constants/injection-tokens';
import { AccountRequestStatus } from '@persistence/entities/enums';
import { PortfolioRequestValidationService } from '@core/domain/portfolio-request/services';
import {
  PortfolioRequestNotFoundError,
  RequestAlreadyProcessedError,
} from '@core/domain/portfolio-request/errors';

@Injectable()
@CommandHandler(RejectPortfolioRequestCommand)
export class RejectPortfolioRequestHandler
  implements
    ICommandHandler<RejectPortfolioRequestCommand, RejectPortfolioRequestResult>
{
  constructor(
    @Inject(PORTFOLIO_REQUEST_REPOSITORY)
    private readonly portfolioRequestRepository: PortfolioRequestRepositoryPort,
    @Inject(PORTFOLIO_REQUEST_NOTIFICATION)
    private readonly notificationPort: PortfolioRequestNotificationPort,
  ) {}

  async execute(
    command: RejectPortfolioRequestCommand,
  ): Promise<RejectPortfolioRequestResult> {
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
      AccountRequestStatus.REJECTED,
    );

    // Update the request
    const updatedRequest = await this.portfolioRequestRepository.update(
      command.requestId,
      {
        status: AccountRequestStatus.REJECTED,
        approverId: command.rejectedById,
        rejectionReason: command.reason,
        updatedBy: command.rejectedBy,
        updatedIp: command.rejectedIp,
      },
    );

    // Send notification
    await this.notificationPort.notifyRequestRejected(
      updatedRequest,
      command.reason,
    );

    return new RejectPortfolioRequestResult(updatedRequest, command.reason);
  }
}
