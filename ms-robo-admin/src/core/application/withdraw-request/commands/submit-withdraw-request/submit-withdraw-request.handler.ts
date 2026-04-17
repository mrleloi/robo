import { Inject, Injectable } from '@nestjs/common';
import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { AccountRequestStatus } from '@persistence/entities/enums';
import {
  WITHDRAW_REQUEST_REPOSITORY,
  WITHDRAW_NOTIFICATION_PORT,
} from '@shared/constants/injection-tokens';
import { WithdrawRequestNotFoundError } from '@core/domain/withdraw-request/errors';
import { WithdrawValidationService } from '@core/domain/withdraw-request/services';
import { SubmitWithdrawRequestCommand } from './submit-withdraw-request.command';
import { SubmitWithdrawRequestResult } from './submit-withdraw-request.result';
import type { WithdrawRequestRepositoryPort } from '../../ports/withdraw-request-repository.port';
import type { WithdrawNotificationPort } from '../../ports/notification.port';

@Injectable()
@CommandHandler(SubmitWithdrawRequestCommand)
export class SubmitWithdrawRequestHandler
  implements
    ICommandHandler<SubmitWithdrawRequestCommand, SubmitWithdrawRequestResult>
{
  constructor(
    @Inject(WITHDRAW_REQUEST_REPOSITORY)
    private readonly repository: WithdrawRequestRepositoryPort,
    @Inject(WITHDRAW_NOTIFICATION_PORT)
    private readonly notification: WithdrawNotificationPort,
  ) {}

  async execute(
    command: SubmitWithdrawRequestCommand,
  ): Promise<SubmitWithdrawRequestResult> {
    // Find the request
    const request = await this.repository.findById(command.requestId);
    if (!request) {
      throw new WithdrawRequestNotFoundError(command.requestId);
    }

    const currentStatus = request.status as AccountRequestStatus;

    // Validate status transition
    WithdrawValidationService.validateStatusTransition(
      currentStatus,
      AccountRequestStatus.PENDING_APPROVAL,
    );

    // Update status
    await this.repository.update(request.id, {
      status: AccountRequestStatus.PENDING_APPROVAL,
      updatedBy: command.submittedBy,
      updatedIp: command.submittedIp,
    });

    // Fetch updated request
    const updatedRequest = await this.repository.findById(request.id);

    // Send notification
    await this.notification.notifyRequestSubmitted(updatedRequest!);

    return new SubmitWithdrawRequestResult(
      request.id,
      currentStatus,
      AccountRequestStatus.PENDING_APPROVAL,
      'Request submitted for approval',
    );
  }
}
