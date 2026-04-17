import { randomBytes } from 'crypto';
import { Inject, Injectable } from '@nestjs/common';
import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import Decimal from 'decimal.js';
import { PlaceOrderCommand } from './place-order.command';
import { PlaceOrderResult } from './place-order.result';
import {
  OrderStatus,
  TradeSource,
  AccountMovementEntity,
} from '@persistence/entities';
import {
  AccountRepository,
  AccountHoldingRepository,
  AccountBalanceRepository,
  AccountMovementRepository,
  InstrumentRepository,
  PriceRepository,
} from '@persistence/repositories';
import { EntityTypes } from '@core/domain/shared/entity-types';
import { OrderValidationService } from '@core/domain/trading/services';
import { PriceNotAvailableError } from '@core/domain/trading/errors';
import { ID_GENERATOR } from '@shared/constants/injection-tokens';
import type { IdGeneratorPort } from '@core/application/shared/ports/id-generator.port';

@Injectable()
@CommandHandler(PlaceOrderCommand)
export class PlaceOrderHandler
  implements ICommandHandler<PlaceOrderCommand, PlaceOrderResult>
{
  constructor(
    private readonly accountRepository: AccountRepository,
    private readonly instrumentRepository: InstrumentRepository,
    private readonly priceRepository: PriceRepository,
    private readonly holdingRepository: AccountHoldingRepository,
    private readonly balanceRepository: AccountBalanceRepository,
    private readonly movementRepository: AccountMovementRepository,
    private readonly validationService: OrderValidationService,
    @Inject(ID_GENERATOR)
    private readonly idGenerator: IdGeneratorPort,
  ) {}

  async execute(command: PlaceOrderCommand): Promise<PlaceOrderResult> {
    // 1. Validate account ownership
    const account = await this.accountRepository.findById(command.accountId);
    const hasAccess = await this.accountRepository.isOwnedByUser(
      command.accountId,
      command.userId,
    );
    this.validationService.validateAccountAccess(
      account,
      command.accountId,
      hasAccess,
    );

    // 2. Validate instrument
    const instrument = await this.instrumentRepository.findById(
      command.instrumentId,
    );
    this.validationService.validateInstrument(instrument, command.instrumentId);

    // 3. Validate basic order parameters
    this.validationService.validateOrderParams({
      side: command.side,
      quantity: command.quantity,
      limitPrice: command.limitPrice?.toNumber(),
    });

    // 4. Get price for valuation
    let orderPrice: Decimal;
    if (command.orderType === 'limit' && command.limitPrice) {
      orderPrice = command.limitPrice;
    } else {
      // Market order - use latest closing price
      const latestPrice = await this.priceRepository.findLatestByInstrument(
        command.instrumentId,
      );
      if (!latestPrice) {
        throw new PriceNotAvailableError(command.instrumentId);
      }
      orderPrice = latestPrice.closingPrice;
    }

    // 5. Validate based on side
    if (command.side === 'buy') {
      // Get available balance in instrument currency
      const currency = instrument!.currency ?? 'SGD';
      const balance = await this.balanceRepository.findByAccountAndCurrency(
        command.accountId,
        currency,
      );
      const availableBalance = balance?.fAmount ?? new Decimal(0);

      this.validationService.validateBuyOrder({
        account: account!,
        instrument: instrument!,
        quantity: command.quantity,
        price: orderPrice,
        availableBalance,
        currency,
      });
    } else {
      // Get available holdings
      const holding = await this.holdingRepository.findByAccountAndInstrument(
        command.accountId,
        command.instrumentId,
      );
      const availableQuantity = holding?.quantity ?? new Decimal(0);

      // Get pending sell orders to calculate effective available
      const pendingOrders =
        await this.movementRepository.findByAccountAndInstrument(
          command.accountId,
          command.instrumentId,
          this.validationService.getOpenOrderStatuses(),
        );

      // Sum up quantities from pending sell orders
      const pendingSellQuantity = pendingOrders
        .filter((o) => o.transCode?.toLowerCase() === 'sell')
        .reduce((sum, o) => sum.plus(o.quantity ?? 0), new Decimal(0));

      this.validationService.validateSellOrder({
        account: account!,
        instrument: instrument!,
        quantity: command.quantity,
        availableQuantity,
        pendingSellQuantity,
      });
    }

    // 6. Generate ID and trans ref code
    const movementId = await this.idGenerator.generate(
      EntityTypes.ACCOUNT_MOVEMENT,
    );
    const transRefCode = `ORD-${Date.now()}-${randomBytes(3).toString('hex').toUpperCase()}`;

    // 7. Calculate settlement date (T+2)
    const orderDate = new Date();
    const settlementDate =
      this.validationService.calculateSettlementDate(orderDate);

    // 8. Calculate order amount
    const orderAmount = new Decimal(command.quantity).mul(orderPrice);
    const currency = instrument!.currency ?? 'SGD';

    // 9. Create the order (movement record)
    const movement = await this.movementRepository.create({
      id: movementId,
      tradeSource: TradeSource.INTERNAL,
      accountId: command.accountId,
      lastBizDate: orderDate,
      transRefCode,
      instrumentId: command.instrumentId,
      fCurrency: currency,
      bCurrency: currency,
      transCode: command.side.toUpperCase(),
      transSubCode: command.orderType.toUpperCase(),
      transDesc: `${command.side.toUpperCase()} ${command.quantity} units of ${instrument!.shortName || instrument!.name}`,
      quantity: new Decimal(command.quantity),
      fPrice: orderPrice,
      fAmount: orderAmount,
      bPrice: orderPrice,
      bAmount: orderAmount,
      dueDate: settlementDate,
      transStatus: OrderStatus.NEW,
      createdBy: command.createdBy,
      createdIp: command.createdIp,
    } as Partial<AccountMovementEntity>);

    return new PlaceOrderResult(
      movement.id,
      movement.transRefCode,
      movement.transStatus,
      `${command.side.charAt(0).toUpperCase() + command.side.slice(1)} order placed successfully`,
      settlementDate,
    );
  }
}
