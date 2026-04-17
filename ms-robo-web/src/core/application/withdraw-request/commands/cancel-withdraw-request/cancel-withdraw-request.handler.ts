import { Inject, Injectable } from '@nestjs/common';
import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { AccountRequestStatus } from '@persistence/entities/enums';
import {
  WITHDRAW_REQUEST_REPOSITORY,
  WITHDRAW_NOTIFICATION_PORT,
} from '@shared/constants/injection-tokens';
import {
  WithdrawRequestNotFoundError,
  RequestNotCancellableError,
  UnauthorizedCancellationError,
} from '@core/domain/withdraw-request/errors';
import { WithdrawValidationService } from '@core/domain/withdraw-request/services';
import { CancelWithdrawRequestCommand } from './cancel-withdraw-request.command';
import { CancelWithdrawRequestResult } from './cancel-withdraw-request.result';
import type { WithdrawRequestRepositoryPort } from '../../ports/withdraw-request-repository.port';
import type { WithdrawNotificationPort } from '../../ports/notification.port';

@Injectable()
@CommandHandler(CancelWithdrawRequestCommand)
export class CancelWithdrawRequestHandler
  implements
    ICommandHandler<CancelWithdrawRequestCommand, CancelWithdrawRequestResult>
{
  constructor(
    @Inject(WITHDRAW_REQUEST_REPOSITORY)
    private readonly repository: WithdrawRequestRepositoryPort,
    @Inject(WITHDRAW_NOTIFICATION_PORT)
    private readonly notification: WithdrawNotificationPort,
  ) {}

  async execute(
    command: CancelWithdrawRequestCommand,
  ): Promise<CancelWithdrawRequestResult> {
    // Find the request
    const request = await this.repository.findById(command.requestId);
    if (!request) {
      throw new WithdrawRequestNotFoundError(command.requestId);
    }

    // Verify the user is authorized to cancel
    if (
      request.requesterId?.toString() !== command.cancelledByUserId.toString()
    ) {
      throw new UnauthorizedCancellationError();
    }

    const currentStatus = request.status as AccountRequestStatus;

    // Verify the request can be cancelled
    if (!WithdrawValidationService.canBeCancelled(currentStatus)) {
      throw new RequestNotCancellableError(currentStatus);
    }

    // Update status
    await this.repository.update(request.id, {
      status: AccountRequestStatus.CANCELLED,
      updatedBy: command.cancelledBy,
      updatedIp: command.cancelledIp,
    });

    // Fetch updated request
    const updatedRequest = await this.repository.findById(request.id);

    // Send notification
    await this.notification.notifyRequestCancelled(updatedRequest!);

    return new CancelWithdrawRequestResult(
      request.id,
      currentStatus,
      AccountRequestStatus.CANCELLED,
      'Request cancelled successfully',
    );
  }
}
