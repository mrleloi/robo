import { Inject, Injectable } from '@nestjs/common';
import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { ApprovePortfolioRequestCommand } from './approve-portfolio-request.command';
import { ApprovePortfolioRequestResult } from './approve-portfolio-request.result';
import {
  PortfolioRequestRepositoryPort,
  PortfolioRequestNotificationPort,
} from '../../ports';
import {
  PORTFOLIO_REQUEST_REPOSITORY,
  PORTFOLIO_REQUEST_NOTIFICATION,
} from '@shared/constants/injection-tokens';
import { AccountRequestStatus } from '@persistence/entities/enums';
import { findAndValidatePortfolioRequest } from '../../shared/portfolio-request.utils';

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
    @Inject(PORTFOLIO_REQUEST_NOTIFICATION)
    private readonly notificationPort: PortfolioRequestNotificationPort,
  ) {}

  async execute(
    command: ApprovePortfolioRequestCommand,
  ): Promise<ApprovePortfolioRequestResult> {
    await findAndValidatePortfolioRequest(
      this.portfolioRequestRepository,
      command.requestId,
      AccountRequestStatus.APPROVED,
    );

    const approvedAt = new Date();

    // Update the request
    const updatedRequest = await this.portfolioRequestRepository.update(
      command.requestId,
      {
        status: AccountRequestStatus.APPROVED,
        approverId: command.approverId,
        approvedAt,
        updatedBy: command.approvedBy,
        updatedIp: command.approvedIp,
      },
    );

    // Send notification
    await this.notificationPort.notifyRequestApproved(updatedRequest);

    return new ApprovePortfolioRequestResult(updatedRequest, approvedAt);
  }
}
