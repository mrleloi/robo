import { Inject, Injectable } from '@nestjs/common';
import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import Decimal from 'decimal.js';
import { DataSource } from 'typeorm';
import { ExecuteOrderCommand } from './execute-order.command';
import { ExecuteOrderResult } from './execute-order.result';
import {
  OrderStatus,
  TradeSource,
  AccountMovementEntity,
} from '@persistence/entities';
import {
  AccountMovementRepository,
  AccountHoldingRepository,
} from '@persistence/repositories';
import { EntityTypes } from '@core/domain/shared/entity-types';
import {
  OrderNotFoundError,
  OrderNotExecutableError,
} from '@core/domain/trading/errors';
import { ID_GENERATOR } from '@shared/constants/injection-tokens';
import { AccountBalanceService } from '@core/application/shared/services';
import type { IdGeneratorPort } from '@core/application/shared/ports/id-generator.port';

const EXECUTABLE_STATUSES: OrderStatus[] = [
  OrderStatus.NEW,
  OrderStatus.PENDING,
  OrderStatus.PARTIAL_FILL,
];

@Injectable()
@CommandHandler(ExecuteOrderCommand)
export class ExecuteOrderHandler
  implements ICommandHandler<ExecuteOrderCommand, ExecuteOrderResult>
{
  constructor(
    private readonly movementRepository: AccountMovementRepository,
    private readonly accountBalanceService: AccountBalanceService,
    private readonly holdingRepository: AccountHoldingRepository,
    @Inject(ID_GENERATOR)
    private readonly idGenerator: IdGeneratorPort,
    private readonly dataSource: DataSource,
  ) {}

  async execute(command: ExecuteOrderCommand): Promise<ExecuteOrderResult> {
    const order = await this.findAndValidateOrder(command.orderId);
    const previousStatus = order.transStatus;

    const params = this.computeExecutionParams(command, order);

    await this.executeInTransaction(command, order, params);

    return this.buildResult(order, previousStatus, params);
  }

  private async findAndValidateOrder(
    orderId: string,
  ): Promise<AccountMovementEntity> {
    const order = await this.movementRepository.findById(orderId);
    if (!order) {
      throw new OrderNotFoundError(orderId);
    }
    if (!EXECUTABLE_STATUSES.includes(order.transStatus)) {
      throw new OrderNotExecutableError(orderId, order.transStatus);
    }
    return order;
  }

  private computeExecutionParams(
    command: ExecuteOrderCommand,
    order: AccountMovementEntity,
  ) {
    const executionPrice =
      command.executionPrice ?? new Decimal(order.fPrice?.toString() ?? '0');
    const executionQuantity = command.executedQuantity
      ? new Decimal(command.executedQuantity)
      : new Decimal(order.quantity?.toString() ?? '0');
    const executionAmount = executionQuantity.mul(executionPrice);

    const totalOrderedQty = new Decimal(order.quantity?.toString() ?? '0');
    const previouslyFilled = this.parsePreviouslyFilled(order.remarks);
    const cumulativeFilled = previouslyFilled.plus(executionQuantity);
    const isFullyFilled =
      cumulativeFilled.greaterThanOrEqualTo(totalOrderedQty);
    const newStatus = isFullyFilled
      ? OrderStatus.FILLED
      : OrderStatus.PARTIAL_FILL;

    const side = order.transCode?.toUpperCase();
    const fCurrency = order.fCurrency ?? 'SGD';
    const bCurrency = order.bCurrency ?? fCurrency;
    const fbCurrRate = new Decimal(order.fbCurrRate?.toString() ?? '1');

    const baseExecutionPrice = this.convertToBaseCurrency(
      executionPrice,
      fbCurrRate,
    );
    const baseExecutionAmount = this.convertToBaseCurrency(
      executionAmount,
      fbCurrRate,
    );

    const cumulativeAmount = cumulativeFilled.mul(executionPrice);
    const baseCumulativeAmount = this.convertToBaseCurrency(
      cumulativeAmount,
      fbCurrRate,
    );

    return {
      executionPrice,
      executionQuantity,
      cumulativeFilled,
      totalOrderedQty,
      newStatus,
      side,
      fCurrency,
      bCurrency,
      fbCurrRate,
      baseExecutionPrice,
      baseExecutionAmount,
      cumulativeAmount,
      baseCumulativeAmount,
    };
  }

  private convertToBaseCurrency(amount: Decimal, fbCurrRate: Decimal): Decimal {
    return fbCurrRate.isZero() ? amount : amount.div(fbCurrRate);
  }

  private async executeInTransaction(
    command: ExecuteOrderCommand,
    order: AccountMovementEntity,
    params: ReturnType<ExecuteOrderHandler['computeExecutionParams']>,
  ): Promise<void> {
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      await this.movementRepository.update(command.orderId, {
        transStatus: params.newStatus,
        fPrice: params.executionPrice as any,
        bPrice: params.baseExecutionPrice as any,
        fAmount: params.cumulativeAmount as any,
        bAmount: params.baseCumulativeAmount as any,
        remarks: `filled:${params.cumulativeFilled}`,
        prcDate: new Date(),
      });

      const balanceAmount =
        params.side === 'BUY'
          ? params.baseExecutionAmount.negated()
          : params.baseExecutionAmount;

      await this.accountBalanceService.updateBalance(
        order.accountId,
        params.bCurrency,
        balanceAmount,
      );

      if (params.side === 'BUY') {
        await this.upsertHolding(
          order,
          params.executionQuantity,
          params.executionPrice,
          command,
          params.fCurrency,
          params.bCurrency,
          params.fbCurrRate,
        );
      } else {
        await this.reduceHolding(
          order,
          params.executionQuantity,
          params.fbCurrRate,
        );
      }

      await queryRunner.commitTransaction();
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }
  }

  private buildResult(
    order: AccountMovementEntity,
    previousStatus: OrderStatus,
    params: ReturnType<ExecuteOrderHandler['computeExecutionParams']>,
  ): ExecuteOrderResult {
    const balanceSign = params.side === 'BUY' ? '-' : '+';
    const holdingSign = params.side === 'BUY' ? '+' : '-';
    const message =
      params.newStatus === OrderStatus.FILLED
        ? `Order ${order.id} filled successfully`
        : `Order ${order.id} partially filled (${params.cumulativeFilled}/${params.totalOrderedQty})`;

    return new ExecuteOrderResult(
      order.id,
      previousStatus,
      params.newStatus,
      message,
      `${balanceSign}${params.baseExecutionAmount.toFixed(2)} ${params.bCurrency}`,
      `${holdingSign}${params.executionQuantity} units`,
    );
  }

  private async upsertHolding(
    order: AccountMovementEntity,
    quantity: number | Decimal,
    price: Decimal,
    _command: ExecuteOrderCommand,
    fCurrency: string,
    bCurrency: string,
    fbCurrRate: Decimal,
  ): Promise<void> {
    const existing = await this.holdingRepository.findByAccountAndInstrument(
      order.accountId,
      order.instrumentId!,
    );

    const addQty = new Decimal(quantity.toString());
    const addValue = addQty.mul(price);
    const basePrice = fbCurrRate.isZero() ? price : price.div(fbCurrRate);
    const baseValue = fbCurrRate.isZero() ? addValue : addValue.div(fbCurrRate);

    if (existing) {
      const oldQty = new Decimal(existing.quantity?.toString() ?? '0');
      const oldFValue = new Decimal(existing.fValue?.toString() ?? '0');
      const oldBValue = new Decimal(existing.bValue?.toString() ?? '0');
      const newQty = oldQty.plus(addQty);
      const newFValue = oldFValue.plus(addValue);
      const newBValue = oldBValue.plus(baseValue);

      await this.holdingRepository.update(existing.id, {
        quantity: newQty as any,
        fLastDonePrice: price as any,
        bLastDonePrice: basePrice as any,
        fValue: newFValue as any,
        bValue: newBValue as any,
        fbCurrRate: fbCurrRate as any,
        lastBizDate: new Date(),
      });
    } else {
      const holdingId = await this.idGenerator.generate(
        EntityTypes.ACCOUNT_HOLDING,
      );
      await this.holdingRepository.create({
        id: holdingId,
        tradeSource: TradeSource.INTERNAL,
        accountId: order.accountId,
        instrumentId: order.instrumentId!,
        lastBizDate: new Date(),
        fCurrency,
        bCurrency,
        fbCurrRate: fbCurrRate as any,
        quantity: addQty as any,
        fLastDonePrice: price as any,
        bLastDonePrice: basePrice as any,
        fValue: addValue as any,
        bValue: baseValue as any,
      });
    }
  }

  private parsePreviouslyFilled(remarks: string | null): Decimal {
    if (!remarks) return new Decimal(0);
    const regex = /filled:(\d+(?:\.\d+)?)/;
    const match = regex.exec(remarks);
    return match ? new Decimal(match[1]) : new Decimal(0);
  }

  private async reduceHolding(
    order: AccountMovementEntity,
    quantity: number | Decimal,
    fbCurrRate: Decimal,
  ): Promise<void> {
    const existing = await this.holdingRepository.findByAccountAndInstrument(
      order.accountId,
      order.instrumentId!,
    );

    if (!existing) {
      throw new Error(
        `No holding found for account ${order.accountId} instrument ${order.instrumentId}`,
      );
    }

    const oldQty = new Decimal(existing.quantity?.toString() ?? '0');
    const sellQty = new Decimal(quantity.toString());
    const newQty = oldQty.minus(sellQty);

    if (newQty.isNegative()) {
      throw new Error(
        `Cannot sell more than held: have ${oldQty}, selling ${sellQty}`,
      );
    }

    if (newQty.isZero()) {
      await this.holdingRepository.delete(existing.id);
    } else {
      const ratio = newQty.div(oldQty);
      const newFValue = new Decimal(existing.fValue?.toString() ?? '0').mul(
        ratio,
      );
      const newBValue = new Decimal(existing.bValue?.toString() ?? '0').mul(
        ratio,
      );

      await this.holdingRepository.update(existing.id, {
        quantity: newQty as any,
        fValue: newFValue as any,
        bValue: newBValue as any,
        fbCurrRate: fbCurrRate as any,
        lastBizDate: new Date(),
      });
    }
  }
}
