import { Inject, Injectable } from '@nestjs/common';
import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { AccountRequestStatus } from '@persistence/entities/enums';
import {
  WITHDRAW_REQUEST_REPOSITORY,
  WITHDRAW_NOTIFICATION_PORT,
} from '@shared/constants/injection-tokens';
import { WithdrawRequestNotFoundError } from '@core/domain/withdraw-request/errors';
import { WithdrawValidationService } from '@core/domain/withdraw-request/services';
import { RejectWithdrawRequestCommand } from './reject-withdraw-request.command';
import { RejectWithdrawRequestResult } from './reject-withdraw-request.result';
import type { WithdrawRequestRepositoryPort } from '../../ports/withdraw-request-repository.port';
import type { WithdrawNotificationPort } from '../../ports/notification.port';

@Injectable()
@CommandHandler(RejectWithdrawRequestCommand)
export class RejectWithdrawRequestHandler
  implements
    ICommandHandler<RejectWithdrawRequestCommand, RejectWithdrawRequestResult>
{
  constructor(
    @Inject(WITHDRAW_REQUEST_REPOSITORY)
    private readonly repository: WithdrawRequestRepositoryPort,
    @Inject(WITHDRAW_NOTIFICATION_PORT)
    private readonly notification: WithdrawNotificationPort,
  ) {}

  async execute(
    command: RejectWithdrawRequestCommand,
  ): Promise<RejectWithdrawRequestResult> {
    // Find the request
    const request = await this.repository.findById(command.requestId);
    if (!request) {
      throw new WithdrawRequestNotFoundError(command.requestId);
    }

    const currentStatus = request.status as AccountRequestStatus;

    // Validate status transition
    WithdrawValidationService.validateStatusTransition(
      currentStatus,
      AccountRequestStatus.REJECTED,
    );

    // Update status and rejection info
    await this.repository.update(request.id, {
      status: AccountRequestStatus.REJECTED,
      approverId: command.approverId,
      approvedAt: new Date(),
      rejectionReason: command.rejectionReason,
      updatedBy: command.rejectedBy ?? command.approverId,
      updatedIp: command.rejectedIp,
    });

    // Fetch updated request
    const updatedRequest = await this.repository.findById(request.id);

    // Send notification
    await this.notification.notifyRequestRejected(
      updatedRequest!,
      command.rejectionReason,
    );

    return new RejectWithdrawRequestResult(
      request.id,
      currentStatus,
      AccountRequestStatus.REJECTED,
      'Request rejected',
    );
  }
}
