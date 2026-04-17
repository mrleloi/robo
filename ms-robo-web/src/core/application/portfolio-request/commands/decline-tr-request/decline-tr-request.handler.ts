import { Inject, Injectable } from '@nestjs/common';
import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { DeclineTrRequestCommand } from './decline-tr-request.command';
import { DeclineTrRequestResult } from './decline-tr-request.result';
import { PortfolioRequestRepositoryPort } from '../../ports';
import { PORTFOLIO_REQUEST_REPOSITORY } from '@shared/constants/injection-tokens';
import { AccountRequestStatus } from '@persistence/entities/enums';
import {
  PortfolioRequestNotFoundError,
  PortfolioRequestInvalidStatusTransitionError,
  UnauthorizedConfirmationError,
} from '@core/domain/portfolio-request/errors';
import type { PortfolioAssignmentDetails } from '@persistence/entities/account/account-request.entity';

@Injectable()
@CommandHandler(DeclineTrRequestCommand)
export class DeclineTrRequestHandler
  implements ICommandHandler<DeclineTrRequestCommand, DeclineTrRequestResult>
{
  constructor(
    @Inject(PORTFOLIO_REQUEST_REPOSITORY)
    private readonly portfolioRequestRepo: PortfolioRequestRepositoryPort,
  ) {}

  async execute(
    command: DeclineTrRequestCommand,
  ): Promise<DeclineTrRequestResult> {
    // 1. Find the request
    const request = await this.portfolioRequestRepo.findById(command.requestId);
    if (!request) {
      throw new PortfolioRequestNotFoundError(command.requestId);
    }

    // 2. Validate status is PENDING_USER_CONFIRMATION
    if (request.status !== AccountRequestStatus.PENDING_USER_CONFIRMATION) {
      throw new PortfolioRequestInvalidStatusTransitionError(
        request.status,
        AccountRequestStatus.REJECTED,
      );
    }

    // 3. Validate the user is the target user (account owner)
    const details = request.details as PortfolioAssignmentDetails;
    if (details?.targetUserId !== command.userId) {
      // Also check via account ownership — the client
      // declining must own the account
      throw new UnauthorizedConfirmationError();
    }

    // 4. Update the request to REJECTED
    const updatedRequest = await this.portfolioRequestRepo.update(
      command.requestId,
      {
        status: AccountRequestStatus.REJECTED,
        rejectionReason: command.reason ?? 'Declined by client',
        updatedBy: command.declinedBy ?? command.userId,
        updatedIp: command.declinedIp,
      },
    );

    return new DeclineTrRequestResult(updatedRequest, command.reason);
  }
}
