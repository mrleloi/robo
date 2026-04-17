import { Inject, Injectable } from '@nestjs/common';
import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import {
  AccountRequestStatus,
  AccountRequestType,
} from '@persistence/entities/enums';
import {
  WITHDRAW_REQUEST_REPOSITORY,
  WITHDRAW_NOTIFICATION_PORT,
} from '@shared/constants/injection-tokens';
import {
  OriginalRequestNotFoundError,
  RequestNotCancellableError,
  UnauthorizedCancellationError,
} from '@core/domain/withdraw-request/errors';
import { WithdrawValidationService } from '@core/domain/withdraw-request/services';
import { CreateRequestCancellationCommand } from './create-request-cancellation.command';
import { CreateRequestCancellationResult } from './create-request-cancellation.result';
import type { WithdrawRequestRepositoryPort } from '../../ports/withdraw-request-repository.port';
import type { WithdrawNotificationPort } from '../../ports/notification.port';

@Injectable()
@CommandHandler(CreateRequestCancellationCommand)
export class CreateRequestCancellationHandler
  implements
    ICommandHandler<
      CreateRequestCancellationCommand,
      CreateRequestCancellationResult
    >
{
  constructor(
    @Inject(WITHDRAW_REQUEST_REPOSITORY)
    private readonly repository: WithdrawRequestRepositoryPort,
    @Inject(WITHDRAW_NOTIFICATION_PORT)
    private readonly notification: WithdrawNotificationPort,
  ) {}

  async execute(
    command: CreateRequestCancellationCommand,
  ): Promise<CreateRequestCancellationResult> {
    // Find the original request
    const originalRequest = await this.repository.findById(
      command.originalRequestId,
    );
    if (!originalRequest) {
      throw new OriginalRequestNotFoundError(command.originalRequestId);
    }

    // Verify the requester is authorized to cancel
    if (
      originalRequest.requesterId?.toString() !== command.requesterId.toString()
    ) {
      throw new UnauthorizedCancellationError();
    }

    // Verify the original request can be cancelled
    const originalStatus = originalRequest.status as AccountRequestStatus;
    if (!WithdrawValidationService.canBeCancelled(originalStatus)) {
      throw new RequestNotCancellableError(originalStatus);
    }

    // Calculate expiry (7 days for cancellation requests)
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 7);

    // Create the cancellation request
    const request = await this.repository.create({
      accountId: command.accountId,
      requesterId: command.requesterId,
      requestType: AccountRequestType.REQUEST_CANCELLATION,
      requestDate: new Date(),
      status: AccountRequestStatus.DRAFT,
      details: {
        originalRequestId: originalRequest.id,
        originalRequestType: originalRequest.requestType,
        cancellationReason: command.cancellationReason,
      },
      expiresAt,
      createdBy: command.createdBy,
      createdIp: command.createdIp,
    });

    // Send notification
    await this.notification.notifyRequestCreated(request);

    return new CreateRequestCancellationResult(
      request.id,
      request.status as AccountRequestStatus,
      'Request cancellation created successfully',
    );
  }
}
