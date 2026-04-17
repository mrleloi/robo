import { randomUUID } from 'crypto';
import { IdGeneratorPort } from '@core/application/shared/ports';
import { WithdrawRequestNotFoundError } from '@core/domain/withdraw-request/errors';
import { WithdrawValidationService } from '@core/domain/withdraw-request/services';
import { EntityTypes } from '@core/domain/shared/entity-types';
import { Inject, Injectable } from '@nestjs/common';
import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { AccountRequestStatus } from '@persistence/entities/enums';
import {
  OrderStatus,
  TradeSource,
} from '@persistence/entities/enums/holdings.enum';
import { AccountMovementRepository } from '@persistence/repositories';
import {
  WITHDRAW_REQUEST_REPOSITORY,
  WITHDRAW_NOTIFICATION_PORT,
  ID_GENERATOR,
} from '@shared/constants/injection-tokens';
import { AccountBalanceService } from '@core/application/shared/services';
import Decimal from 'decimal.js';
import { DataSource } from 'typeorm';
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
    @Inject(ID_GENERATOR)
    private readonly idGenerator: IdGeneratorPort,
    private readonly movementRepository: AccountMovementRepository,
    private readonly accountBalanceService: AccountBalanceService,
    private readonly dataSource: DataSource,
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

    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      // 1. Update status to processing
      await this.repository.update(request.id, {
        status: AccountRequestStatus.PROCESSING,
        updatedBy: command.processedBy,
        updatedIp: command.processedIp,
      });

      // 2. Create withdrawal movement
      const movementId = await this.idGenerator.generate(
        EntityTypes.ACCOUNT_MOVEMENT,
      );
      const transRefCode = `WDR-${Date.now()}-${randomUUID().substring(0, 8).toUpperCase()}`;
      const currency = request.currency ?? 'SGD';
      const withdrawAmount = new Decimal(request.amount?.toString() ?? '0');

      await this.movementRepository.create({
        id: movementId,
        tradeSource: TradeSource.INTERNAL,
        accountId: request.accountId,
        lastBizDate: new Date(),
        transRefCode,
        transCode: 'WITHDRAWAL',
        transSubCode: request.requestType?.toUpperCase() ?? 'FUND_WITHDRAWAL',
        transDesc: `Fund withdrawal - ${request.requestType ?? 'fund_withdrawal'}`,
        fCurrency: currency,
        bCurrency: currency,
        fAmount: withdrawAmount.negated() as any,
        bAmount: withdrawAmount.negated() as any,
        transStatus: OrderStatus.FILLED,
        remarks: `Withdraw request ${request.id}`,
        createdBy: command.processedBy,
        createdIp: command.processedIp,
      });

      // 3. Deduct account balance
      await this.accountBalanceService.updateBalance(
        request.accountId,
        currency,
        withdrawAmount.negated(),
      );

      // 4. Update status to completed
      await this.repository.update(request.id, {
        status: AccountRequestStatus.COMPLETED,
        processedAt: new Date(),
        updatedBy: command.processedBy,
        updatedIp: command.processedIp,
      });

      await queryRunner.commitTransaction();
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }

    // Outside transaction: fetch updated + notify
    const updatedRequest = await this.repository.findById(request.id);
    await this.notification.notifyRequestCompleted(updatedRequest!);

    return new ProcessWithdrawRequestResult(
      request.id,
      currentStatus,
      AccountRequestStatus.COMPLETED,
      'Request processed and completed successfully',
    );
  }
}
