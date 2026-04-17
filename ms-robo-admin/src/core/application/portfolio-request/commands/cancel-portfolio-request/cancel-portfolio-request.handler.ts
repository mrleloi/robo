import { Inject, Injectable } from '@nestjs/common';
import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { CancelPortfolioRequestCommand } from './cancel-portfolio-request.command';
import { CancelPortfolioRequestResult } from './cancel-portfolio-request.result';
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
  RequestNotCancellableError,
} from '@core/domain/portfolio-request/errors';

@Injectable()
@CommandHandler(CancelPortfolioRequestCommand)
export class CancelPortfolioRequestHandler
  implements
    ICommandHandler<CancelPortfolioRequestCommand, CancelPortfolioRequestResult>
{
  constructor(
    @Inject(PORTFOLIO_REQUEST_REPOSITORY)
    private readonly portfolioRequestRepository: PortfolioRequestRepositoryPort,
    @Inject(PORTFOLIO_REQUEST_NOTIFICATION)
    private readonly notificationPort: PortfolioRequestNotificationPort,
  ) {}

  async execute(
    command: CancelPortfolioRequestCommand,
  ): Promise<CancelPortfolioRequestResult> {
    // Find the request
    const request = await this.portfolioRequestRepository.findById(
      command.requestId,
    );

    if (!request) {
      throw new PortfolioRequestNotFoundError(command.requestId);
    }

    // Check if can be cancelled
    if (
      !PortfolioRequestValidationService.canBeCancelled(
        request.status as AccountRequestStatus,
      )
    ) {
      throw new RequestNotCancellableError(request.status);
    }

    // Update the request
    const updatedRequest = await this.portfolioRequestRepository.update(
      command.requestId,
      {
        status: AccountRequestStatus.CANCELLED,
        rejectionReason: command.reason,
        updatedBy: command.cancelledBy ?? 'system',
        updatedIp: command.cancelledIp,
      },
    );

    // Send notification
    await this.notificationPort.notifyRequestCancelled(updatedRequest);

    return new CancelPortfolioRequestResult(updatedRequest);
  }
}
