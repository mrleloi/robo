import { Inject, Injectable } from '@nestjs/common';
import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { AccountRequestStatus } from '@persistence/entities/enums';
import { AccountRepository } from '@persistence/repositories';
import {
  FUNDING_REQUEST_REPOSITORY,
  FUNDING_NOTIFICATION_PORT,
} from '@shared/constants/injection-tokens';
import {
  DuplicatePendingFundingRequestError,
  AccountNotFoundForFundingError,
} from '@core/domain/funding-request/errors';
import { FundingValidationService } from '@core/domain/funding-request/services';
import { CreateFundingRequestCommand } from './create-funding-request.command';
import { CreateFundingRequestResult } from './create-funding-request.result';
import type { FundingRequestRepositoryPort } from '../../ports/funding-request-repository.port';
import type { FundingNotificationPort } from '../../ports/notification.port';

@Injectable()
@CommandHandler(CreateFundingRequestCommand)
export class CreateFundingRequestHandler
  implements
    ICommandHandler<CreateFundingRequestCommand, CreateFundingRequestResult>
{
  constructor(
    @Inject(FUNDING_REQUEST_REPOSITORY)
    private readonly repository: FundingRequestRepositoryPort,
    @Inject(FUNDING_NOTIFICATION_PORT)
    private readonly notification: FundingNotificationPort,
    private readonly accountRepository: AccountRepository,
  ) {}

  async execute(
    command: CreateFundingRequestCommand,
  ): Promise<CreateFundingRequestResult> {
    // Validate account exists
    const account = await this.accountRepository.findById(command.accountId);
    if (!account) {
      throw new AccountNotFoundForFundingError(command.accountId);
    }

    // Validate amount
    FundingValidationService.validateAmount(command.amount);

    // Check for duplicate pending requests
    const hasPending = await this.repository.hasPendingRequest(
      command.accountId,
    );
    if (hasPending) {
      throw new DuplicatePendingFundingRequestError(command.accountId);
    }

    // Calculate expiry (30 days from now)
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 30);

    // Create the request - goes directly to PENDING_APPROVAL (simple workflow)
    const request = await this.repository.create({
      accountId: command.accountId,
      requesterId: command.requesterId,
      requestDate: new Date(),
      status: AccountRequestStatus.PENDING_APPROVAL,
      amount: command.amount,
      currency: command.currency,
      details: {
        attachmentKey: command.attachment.key,
        attachmentName: command.attachment.fileName,
        attachmentType: command.attachment.mimeType,
        attachmentSize: command.attachment.size,
      },
      expiresAt,
      createdBy: command.createdBy,
      createdIp: command.createdIp,
    });

    // Send notification
    await this.notification.notifyRequestCreated(request);

    return new CreateFundingRequestResult(
      request.id,
      request.status as AccountRequestStatus,
      'Funding request created successfully and pending approval',
    );
  }
}
