import { Inject, Injectable } from '@nestjs/common';
import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { Decimal } from 'decimal.js';
import {
  AccountRequestStatus,
  AccountRequestType,
} from '@persistence/entities/enums';
import {
  AccountRepository,
  AccountBalanceRepository,
} from '@persistence/repositories';
import {
  WITHDRAW_REQUEST_REPOSITORY,
  WITHDRAW_NOTIFICATION_PORT,
} from '@shared/constants/injection-tokens';
import {
  DuplicatePendingRequestError,
  AccountNotFoundError,
  InsufficientBalanceForWithdrawalError,
} from '@core/domain/withdraw-request/errors';
import { WithdrawValidationService } from '@core/domain/withdraw-request/services';
import { CreateFundWithdrawalCommand } from './create-fund-withdrawal.command';
import { CreateFundWithdrawalResult } from './create-fund-withdrawal.result';
import type { WithdrawRequestRepositoryPort } from '../../ports/withdraw-request-repository.port';
import type { WithdrawNotificationPort } from '../../ports/notification.port';

@Injectable()
@CommandHandler(CreateFundWithdrawalCommand)
export class CreateFundWithdrawalHandler
  implements
    ICommandHandler<CreateFundWithdrawalCommand, CreateFundWithdrawalResult>
{
  constructor(
    @Inject(WITHDRAW_REQUEST_REPOSITORY)
    private readonly repository: WithdrawRequestRepositoryPort,
    @Inject(WITHDRAW_NOTIFICATION_PORT)
    private readonly notification: WithdrawNotificationPort,
    private readonly accountRepository: AccountRepository,
    private readonly balanceRepository: AccountBalanceRepository,
  ) {}

  async execute(
    command: CreateFundWithdrawalCommand,
  ): Promise<CreateFundWithdrawalResult> {
    // Validate account exists
    const account = await this.accountRepository.findById(command.accountId);
    if (!account) {
      throw new AccountNotFoundError(command.accountId);
    }

    // Validate amount
    WithdrawValidationService.validateAmount(command.amount);

    // Validate bank details
    WithdrawValidationService.validateBankDetails(command.bankDetails);

    // Validate sufficient balance
    const balanceResult =
      await this.balanceRepository.getTotalBalanceInBaseCurrency(
        command.accountId,
      );
    const availableBalance = new Decimal(balanceResult.total);
    const withdrawAmount = new Decimal(command.amount?.toString() ?? '0');
    const currency = command.currency ?? 'SGD';

    if (availableBalance.lessThan(withdrawAmount)) {
      throw new InsufficientBalanceForWithdrawalError(
        availableBalance.toFixed(2),
        withdrawAmount.toFixed(2),
        currency,
      );
    }

    // Check for duplicate pending requests
    const hasPending = await this.repository.hasPendingRequest(
      command.accountId,
      AccountRequestType.FUND_WITHDRAWAL,
    );
    if (hasPending) {
      throw new DuplicatePendingRequestError(command.accountId);
    }

    // Calculate expiry (30 days from now)
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 30);

    // Create the request
    const request = await this.repository.create({
      accountId: command.accountId,
      requesterId: command.requesterId,
      requestType: AccountRequestType.FUND_WITHDRAWAL,
      requestDate: new Date(),
      status: AccountRequestStatus.DRAFT,
      amount: command.amount,
      currency: command.currency,
      details: command.bankDetails,
      expiresAt,
      createdBy: command.createdBy,
      createdIp: command.createdIp,
    });

    // Send notification
    await this.notification.notifyRequestCreated(request);

    return new CreateFundWithdrawalResult(
      request.id,
      request.status as AccountRequestStatus,
      'Fund withdrawal request created successfully',
    );
  }
}
