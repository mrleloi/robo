import { randomUUID } from 'crypto';
import { IdGeneratorPort } from '@core/application/shared/ports';
import {
  FundingRequestNotApprovableError,
  FundingRequestNotFoundError,
} from '@core/domain/funding-request/errors';
import { FundingValidationService } from '@core/domain/funding-request/services';
import { EntityTypes } from '@core/domain/shared/entity-types';
import { Inject, Injectable, Logger } from '@nestjs/common';
import { CommandBus, CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { AccountRequestStatus } from '@persistence/entities/enums';
import {
  OrderStatus,
  TradeSource,
} from '@persistence/entities/enums/holdings.enum';
import {
  AccountBalanceRepository,
  AccountMovementRepository,
} from '@persistence/repositories';
import {
  FUNDING_NOTIFICATION_PORT,
  FUNDING_REQUEST_REPOSITORY,
  ID_GENERATOR,
} from '@shared/constants/injection-tokens';
import { GenerateAllocationOrdersCommand } from '@core/application/trading/commands';
import Decimal from 'decimal.js';
import { DataSource } from 'typeorm';
import type { FundingRequestRepositoryPort } from '../../ports/funding-request-repository.port';
import type { FundingNotificationPort } from '../../ports/notification.port';
import { ApproveFundingRequestCommand } from './approve-funding-request.command';
import { ApproveFundingRequestResult } from './approve-funding-request.result';

@Injectable()
@CommandHandler(ApproveFundingRequestCommand)
export class ApproveFundingRequestHandler
  implements
    ICommandHandler<ApproveFundingRequestCommand, ApproveFundingRequestResult>
{
  private readonly logger = new Logger(ApproveFundingRequestHandler.name);

  constructor(
    @Inject(FUNDING_REQUEST_REPOSITORY)
    private readonly repository: FundingRequestRepositoryPort,
    @Inject(FUNDING_NOTIFICATION_PORT)
    private readonly notification: FundingNotificationPort,
    @Inject(ID_GENERATOR)
    private readonly idGenerator: IdGeneratorPort,
    private readonly movementRepository: AccountMovementRepository,
    private readonly balanceRepository: AccountBalanceRepository,
    private readonly dataSource: DataSource,
    private readonly commandBus: CommandBus,
  ) {}

  async execute(
    command: ApproveFundingRequestCommand,
  ): Promise<ApproveFundingRequestResult> {
    // Find the request
    const request = await this.repository.findById(command.requestId);
    if (!request) {
      throw new FundingRequestNotFoundError(command.requestId);
    }

    const currentStatus = request.status as AccountRequestStatus;

    // Validate status transition
    if (currentStatus !== AccountRequestStatus.PENDING_APPROVAL) {
      throw new FundingRequestNotApprovableError(currentStatus);
    }

    FundingValidationService.validateStatusTransition(
      currentStatus,
      AccountRequestStatus.APPROVED,
    );

    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    await this.executeTransaction(queryRunner, () =>
      this.processApproval(request, command),
    );

    await this.triggerOrderGeneration(request, command);

    // Fetch updated request
    const updatedRequest = await this.repository.findById(request.id);

    // Send notification
    await this.notification.notifyRequestApproved(updatedRequest!);

    return new ApproveFundingRequestResult(
      request.id,
      currentStatus,
      AccountRequestStatus.COMPLETED,
      'Funding request approved and processed successfully',
    );
  }

  private async executeTransaction(
    queryRunner: any,
    operation: () => Promise<void>,
  ): Promise<void> {
    try {
      await operation();
      await queryRunner.commitTransaction();
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }
  }

  private async processApproval(
    request: any,
    command: ApproveFundingRequestCommand,
  ): Promise<void> {
    await this.repository.update(request.id, {
      status: AccountRequestStatus.APPROVED,
      approverId: command.approverId,
      approvedAt: new Date(),
      updatedBy: command.approvedBy,
      updatedIp: command.approvedIp,
    });

    await this.createDepositMovement(request, command);
    await this.updateAccountBalance(request);

    await this.repository.update(request.id, {
      status: AccountRequestStatus.COMPLETED,
      processedAt: new Date(),
      updatedBy: command.approvedBy,
      updatedIp: command.approvedIp,
    });
  }

  private async createDepositMovement(
    request: any,
    command: ApproveFundingRequestCommand,
  ): Promise<void> {
    const movementId = await this.idGenerator.generate(
      EntityTypes.ACCOUNT_MOVEMENT,
    );
    const transRefCode = `DEP-${Date.now()}-${randomUUID().substring(0, 8).toUpperCase()}`;

    await this.movementRepository.create({
      id: movementId,
      tradeSource: TradeSource.INTERNAL,
      accountId: request.accountId,
      lastBizDate: new Date(),
      transRefCode,
      transCode: 'DEPOSIT',
      transSubCode: 'FUNDING',
      transDesc: 'Client funding deposit',
      fCurrency: request.currency ?? 'SGD',
      bCurrency: request.currency ?? 'SGD',
      fAmount: request.amount,
      bAmount: request.amount,
      transStatus: OrderStatus.FILLED,
      remarks: `Funding request ${request.id}`,
      createdBy: command.approvedBy,
      createdIp: command.approvedIp,
    });
  }

  private async triggerOrderGeneration(
    request: any,
    command: ApproveFundingRequestCommand,
  ): Promise<void> {
    try {
      await this.commandBus.execute(
        new GenerateAllocationOrdersCommand(
          request.accountId,
          new Decimal(request.amount?.toString() ?? '0'),
          request.currency ?? 'SGD',
          request.id,
          command.approvedBy,
          command.approvedIp,
        ),
      );
    } catch (orderError) {
      this.logger.error(
        `Failed to generate orders for funding request ${request.id}: ${orderError.message}`,
        orderError.stack,
      );
    }
  }

  private async updateAccountBalance(request: any): Promise<void> {
    const currency = request.currency ?? 'SGD';
    const depositAmount = new Decimal(request.amount?.toString() ?? '0');
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const existingBalance =
      await this.balanceRepository.findByAccountAndCurrency(
        request.accountId,
        currency,
        TradeSource.INTERNAL,
      );

    const isSameDayBalance =
      existingBalance &&
      existingBalance.lastBizDate?.getTime() === today.getTime();

    if (isSameDayBalance) {
      await this.updateExistingBalance(existingBalance, depositAmount);
    } else {
      await this.createNewBalanceRecord(
        request.accountId,
        currency,
        today,
        existingBalance,
        depositAmount,
      );
    }
  }

  private async updateExistingBalance(
    existingBalance: any,
    depositAmount: Decimal,
  ): Promise<void> {
    const newFAmount = new Decimal(
      existingBalance.fAmount?.toString() ?? '0',
    ).plus(depositAmount);
    const newBAmount = new Decimal(
      existingBalance.bAmount?.toString() ?? '0',
    ).plus(depositAmount);
    await this.balanceRepository.update(existingBalance.id, {
      fAmount: newFAmount as any,
      bAmount: newBAmount as any,
    });
  }

  private async createNewBalanceRecord(
    accountId: string,
    currency: string,
    today: Date,
    existingBalance: any,
    depositAmount: Decimal,
  ): Promise<void> {
    const previousFAmount = new Decimal(
      existingBalance?.fAmount?.toString() ?? '0',
    );
    const previousBAmount = new Decimal(
      existingBalance?.bAmount?.toString() ?? '0',
    );
    const balanceId = await this.idGenerator.generate(
      EntityTypes.ACCOUNT_BALANCE,
    );
    await this.balanceRepository.create({
      id: balanceId,
      tradeSource: TradeSource.INTERNAL,
      accountId,
      lastBizDate: today,
      fCurrency: currency,
      bCurrency: currency,
      fbCurrRate: new Decimal(1) as any,
      fAmount: previousFAmount.plus(depositAmount) as any,
      bAmount: previousBAmount.plus(depositAmount) as any,
    });
  }
}
