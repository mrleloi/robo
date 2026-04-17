import { Inject, Injectable } from '@nestjs/common';
import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import {
  AccountRequestStatus,
  AccountRequestType,
} from '@persistence/entities/enums';
import { AccountHoldingRepository } from '@persistence/repositories';
import {
  WITHDRAW_REQUEST_REPOSITORY,
  WITHDRAW_NOTIFICATION_PORT,
} from '@shared/constants/injection-tokens';
import {
  HoldingNotFoundError,
  InsufficientHoldingsError,
  DuplicatePendingRequestError,
} from '@core/domain/withdraw-request/errors';
import { WithdrawValidationService } from '@core/domain/withdraw-request/services';
import { CreateInvestmentRedemptionCommand } from './create-investment-redemption.command';
import { CreateInvestmentRedemptionResult } from './create-investment-redemption.result';
import type { WithdrawRequestRepositoryPort } from '../../ports/withdraw-request-repository.port';
import type { WithdrawNotificationPort } from '../../ports/notification.port';

@Injectable()
@CommandHandler(CreateInvestmentRedemptionCommand)
export class CreateInvestmentRedemptionHandler
  implements
    ICommandHandler<
      CreateInvestmentRedemptionCommand,
      CreateInvestmentRedemptionResult
    >
{
  constructor(
    @Inject(WITHDRAW_REQUEST_REPOSITORY)
    private readonly repository: WithdrawRequestRepositoryPort,
    @Inject(WITHDRAW_NOTIFICATION_PORT)
    private readonly notification: WithdrawNotificationPort,
    private readonly holdingRepository: AccountHoldingRepository,
  ) {}

  async execute(
    command: CreateInvestmentRedemptionCommand,
  ): Promise<CreateInvestmentRedemptionResult> {
    // Check for duplicate pending requests
    const hasPending = await this.repository.hasPendingRequest(
      command.accountId,
      AccountRequestType.INVESTMENT_REDEMPTION,
    );
    if (hasPending) {
      throw new DuplicatePendingRequestError(command.accountId);
    }

    // Calculate expiry (30 days from now)
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 30);

    const details =
      command.redemptionType === 'full' && !command.holdingId
        ? await this.buildFullRedemptionDetails(command)
        : await this.buildSingleHoldingDetails(command);

    // Create the request
    const request = await this.repository.create({
      accountId: command.accountId,
      requesterId: command.requesterId,
      requestType: AccountRequestType.INVESTMENT_REDEMPTION,
      requestDate: new Date(),
      status: AccountRequestStatus.DRAFT,
      amount: command.estimatedValue ?? undefined,
      currency: command.settlementCurrency,
      details,
      expiresAt,
      createdBy: command.createdBy,
      createdIp: command.createdIp,
    });

    // Send notification
    await this.notification.notifyRequestCreated(request);

    return new CreateInvestmentRedemptionResult(
      request.id,
      request.status as AccountRequestStatus,
      'Investment redemption request created successfully',
    );
  }

  private async buildFullRedemptionDetails(
    command: CreateInvestmentRedemptionCommand,
  ): Promise<Record<string, unknown>> {
    const holdings = await this.holdingRepository.findByAccount(
      command.accountId,
    );
    if (!holdings || holdings.length === 0) {
      throw new HoldingNotFoundError(command.accountId);
    }

    const holdingsSummary = holdings.map((h) => ({
      holdingId: h.id,
      instrumentId: h.instrumentId,
      quantity: h.quantity?.toNumber() ?? 0,
    }));

    return {
      redemptionType: command.redemptionType,
      settlementCurrency: command.settlementCurrency,
      fullPortfolioRedemption: true,
      holdings: holdingsSummary,
    };
  }

  private async buildSingleHoldingDetails(
    command: CreateInvestmentRedemptionCommand,
  ): Promise<Record<string, unknown>> {
    const holding = await this.holdingRepository.findById(command.holdingId!);
    if (!holding) {
      throw new HoldingNotFoundError(command.holdingId!);
    }

    if (holding.accountId !== command.accountId) {
      throw new HoldingNotFoundError(command.holdingId!);
    }

    const availableQuantity = holding.quantity?.toNumber() ?? 0;

    if (command.quantity! > availableQuantity) {
      throw new InsufficientHoldingsError(availableQuantity, command.quantity!);
    }

    WithdrawValidationService.validateRedemptionQuantity(
      command.quantity!,
      availableQuantity,
      command.redemptionType,
    );

    return {
      holdingId: command.holdingId,
      instrumentId: command.instrumentId,
      instrumentCode: command.instrumentCode,
      instrumentName: command.instrumentName,
      quantity: command.quantity,
      redemptionType: command.redemptionType,
      estimatedValue: command.estimatedValue?.toString(),
      settlementCurrency: command.settlementCurrency,
    };
  }
}
