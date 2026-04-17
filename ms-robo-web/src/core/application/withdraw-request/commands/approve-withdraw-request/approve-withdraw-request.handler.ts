import { Inject, Injectable } from '@nestjs/common';
import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { AccountRequestStatus } from '@persistence/entities/enums';
import {
  WITHDRAW_REQUEST_REPOSITORY,
  WITHDRAW_NOTIFICATION_PORT,
} from '@shared/constants/injection-tokens';
import { ApproveWithdrawRequestCommand } from './approve-withdraw-request.command';
import { ApproveWithdrawRequestResult } from './approve-withdraw-request.result';
import type { WithdrawRequestRepositoryPort } from '../../ports/withdraw-request-repository.port';
import type { WithdrawNotificationPort } from '../../ports/notification.port';
import { findAndValidateWithdrawRequest } from '../../shared/withdraw-request.utils';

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
    const { request, currentStatus } = await findAndValidateWithdrawRequest(
      this.repository,
      command.requestId,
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
