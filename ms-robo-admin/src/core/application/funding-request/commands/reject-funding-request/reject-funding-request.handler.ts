import { Inject, Injectable } from '@nestjs/common';
import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { AccountRequestStatus } from '@persistence/entities/enums';
import {
  FUNDING_REQUEST_REPOSITORY,
  FUNDING_NOTIFICATION_PORT,
} from '@shared/constants/injection-tokens';
import {
  FundingRequestNotFoundError,
  FundingRequestNotRejectableError,
} from '@core/domain/funding-request/errors';
import { FundingValidationService } from '@core/domain/funding-request/services';
import { RejectFundingRequestCommand } from './reject-funding-request.command';
import { RejectFundingRequestResult } from './reject-funding-request.result';
import type { FundingRequestRepositoryPort } from '../../ports/funding-request-repository.port';
import type { FundingNotificationPort } from '../../ports/notification.port';

@Injectable()
@CommandHandler(RejectFundingRequestCommand)
export class RejectFundingRequestHandler
  implements
    ICommandHandler<RejectFundingRequestCommand, RejectFundingRequestResult>
{
  constructor(
    @Inject(FUNDING_REQUEST_REPOSITORY)
    private readonly repository: FundingRequestRepositoryPort,
    @Inject(FUNDING_NOTIFICATION_PORT)
    private readonly notification: FundingNotificationPort,
  ) {}

  async execute(
    command: RejectFundingRequestCommand,
  ): Promise<RejectFundingRequestResult> {
    // Find the request
    const request = await this.repository.findById(command.requestId);
    if (!request) {
      throw new FundingRequestNotFoundError(command.requestId);
    }

    const currentStatus = request.status as AccountRequestStatus;

    // Validate status transition
    if (currentStatus !== AccountRequestStatus.PENDING_APPROVAL) {
      throw new FundingRequestNotRejectableError(currentStatus);
    }

    FundingValidationService.validateStatusTransition(
      currentStatus,
      AccountRequestStatus.REJECTED,
    );

    // Update status and rejection info
    await this.repository.update(request.id, {
      status: AccountRequestStatus.REJECTED,
      rejectionReason: command.rejectionReason,
      updatedBy: command.rejectedBy,
      updatedIp: command.rejectedIp,
    });

    // Fetch updated request
    const updatedRequest = await this.repository.findById(request.id);

    // Send notification
    await this.notification.notifyRequestRejected(
      updatedRequest!,
      command.rejectionReason,
    );

    return new RejectFundingRequestResult(
      request.id,
      currentStatus,
      AccountRequestStatus.REJECTED,
      'Funding request rejected',
    );
  }
}
