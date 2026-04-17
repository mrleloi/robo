import { Inject, Injectable } from '@nestjs/common';
import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { AccountRequestStatus } from '@persistence/entities/enums';
import {
  WITHDRAW_REQUEST_REPOSITORY,
  WITHDRAW_NOTIFICATION_PORT,
} from '@shared/constants/injection-tokens';
import { WithdrawRequestNotFoundError } from '@core/domain/withdraw-request/errors';
import { WithdrawValidationService } from '@core/domain/withdraw-request/services';
import { ProcessWithdrawRequestCommand } from './process-withdraw-request.command';
import { ProcessWithdrawRequestResult } from './process-withdraw-request.result';
import type { WithdrawRequestRepositoryPort } from '../../ports/withdraw-request-repository.port';
import type { WithdrawNotificationPort } from '../../ports/notification.port';

@Injectable()
@CommandHandler(ProcessWithdrawRequestCommand)
export class ProcessWithdrawRequestHandler
  implements
    ICommandHandler<ProcessWithdrawRequestCommand, ProcessWithdrawRequestResult>
{
  constructor(
    @Inject(WITHDRAW_REQUEST_REPOSITORY)
    private readonly repository: WithdrawRequestRepositoryPort,
    @Inject(WITHDRAW_NOTIFICATION_PORT)
    private readonly notification: WithdrawNotificationPort,
  ) {}

  async execute(
    command: ProcessWithdrawRequestCommand,
  ): Promise<ProcessWithdrawRequestResult> {
    // Find the request
    const request = await this.repository.findById(command.requestId);
    if (!request) {
      throw new WithdrawRequestNotFoundError(command.requestId);
    }

    const currentStatus = request.status as AccountRequestStatus;

    // Validate status transition (APPROVED -> PROCESSING)
    WithdrawValidationService.validateStatusTransition(
      currentStatus,
      AccountRequestStatus.PROCESSING,
    );

    // Update status to processing
    await this.repository.update(request.id, {
      status: AccountRequestStatus.PROCESSING,
      updatedBy: command.processedBy,
      updatedIp: command.processedIp,
    });

    // For now, we complete the request immediately since there's no payment gateway
    // In a real scenario, this would be done asynchronously after payment processing
    await this.repository.update(request.id, {
      status: AccountRequestStatus.COMPLETED,
      processedAt: new Date(),
      updatedBy: command.processedBy,
      updatedIp: command.processedIp,
    });

    // Fetch updated request
    const updatedRequest = await this.repository.findById(request.id);

    // Send notification
    await this.notification.notifyRequestCompleted(updatedRequest!);

    return new ProcessWithdrawRequestResult(
      request.id,
      currentStatus,
      AccountRequestStatus.COMPLETED,
      'Request processed and completed successfully',
    );
  }
}
