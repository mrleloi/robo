import { Inject, Injectable } from '@nestjs/common';
import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { AccountRequestStatus } from '@persistence/entities/enums';
import {
  WITHDRAW_REQUEST_REPOSITORY,
  WITHDRAW_NOTIFICATION_PORT,
} from '@shared/constants/injection-tokens';
import { WithdrawRequestNotFoundError } from '@core/domain/withdraw-request/errors';
import { WithdrawValidationService } from '@core/domain/withdraw-request/services';
import { ApproveWithdrawRequestCommand } from './approve-withdraw-request.command';
import { ApproveWithdrawRequestResult } from './approve-withdraw-request.result';
import type { WithdrawRequestRepositoryPort } from '../../ports/withdraw-request-repository.port';
import type { WithdrawNotificationPort } from '../../ports/notification.port';

@Injectable()
@CommandHandler(ApproveWithdrawRequestCommand)
export class ApproveWithdrawRequestHandler
  implements
    ICommandHandler<ApproveWithdrawRequestCommand, ApproveWithdrawRequestResult>
{
  constructor(
    @Inject(WITHDRAW_REQUEST_REPOSITORY)
    private readonly repository: WithdrawRequestRepositoryPort,
    @Inject(WITHDRAW_NOTIFICATION_PORT)
    private readonly notification: WithdrawNotificationPort,
  ) {}

  async execute(
    command: ApproveWithdrawRequestCommand,
  ): Promise<ApproveWithdrawRequestResult> {
    // Find the request
    const request = await this.repository.findById(command.requestId);
    if (!request) {
      throw new WithdrawRequestNotFoundError(command.requestId);
    }

    const currentStatus = request.status as AccountRequestStatus;

    // Validate status transition
    WithdrawValidationService.validateStatusTransition(
      currentStatus,
      AccountRequestStatus.APPROVED,
    );

    // Update status and approval info
    await this.repository.update(request.id, {
      status: AccountRequestStatus.APPROVED,
      approverId: command.approverId,
      approvedAt: new Date(),
      updatedBy: command.approvedBy ?? command.approverId,
      updatedIp: command.approvedIp,
    });

    // Fetch updated request
    const updatedRequest = await this.repository.findById(request.id);

    // Send notification
    await this.notification.notifyRequestApproved(updatedRequest!);

    return new ApproveWithdrawRequestResult(
      request.id,
      currentStatus,
      AccountRequestStatus.APPROVED,
      'Request approved successfully',
    );
  }
}
