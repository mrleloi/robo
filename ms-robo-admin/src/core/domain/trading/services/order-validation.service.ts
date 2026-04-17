import { Injectable } from '@nestjs/common';
import Decimal from 'decimal.js';
import {
  AccountNotFoundForOrderError,
  AccountAccessDeniedForOrderError,
  InstrumentNotFoundError,
  InstrumentNotTradeableError,
  InsufficientBalanceForOrderError,
  InsufficientHoldingsForOrderError,
  InvalidOrderQuantityError,
  InvalidOrderPriceError,
  LotSizeViolationError,
} from '../errors';
import {
  AccountEntity,
  InstrumentEntity,
  OrderStatus,
  EntityStatus,
} from '@persistence/entities';

export type OrderSide = 'buy' | 'sell';

export interface ValidateBuyOrderParams {
  account: AccountEntity;
  instrument: InstrumentEntity;
  quantity: number;
  price: Decimal;
  availableBalance: Decimal;
  currency: string;
}

export interface ValidateSellOrderParams {
  account: AccountEntity;
  instrument: InstrumentEntity;
  quantity: number;
  availableQuantity: Decimal;
  pendingSellQuantity?: Decimal;
}

export interface ValidateOrderParams {
  side: OrderSide;
  quantity: number;
  limitPrice?: number;
}

@Injectable()
export class OrderValidationService {
  /**
   * Validate basic order parameters
   */
  validateOrderParams(params: ValidateOrderParams): void {
    const { quantity, limitPrice } = params;

    // Validate quantity
    if (!quantity || quantity <= 0) {
      throw new InvalidOrderQuantityError(
        'Order quantity must be a positive number',
      );
    }

    if (!Number.isInteger(quantity)) {
      throw new InvalidOrderQuantityError(
        'Order quantity must be a whole number',
      );
    }

    // Validate limit price if provided
    if (limitPrice !== undefined && limitPrice !== null) {
      if (limitPrice <= 0) {
        throw new InvalidOrderPriceError(
          'Limit price must be a positive number',
        );
      }
    }
  }

  /**
   * Validate account exists and user has access
   */
  validateAccountAccess(
    account: AccountEntity | null,
    accountId: string,
    hasAccess: boolean,
  ): void {
    if (!account) {
      throw new AccountNotFoundForOrderError(accountId);
    }

    if (!hasAccess) {
      throw new AccountAccessDeniedForOrderError(accountId);
    }

    // Check account is active
    if (account.status !== EntityStatus.ACTIVE) {
      throw new AccountAccessDeniedForOrderError(accountId);
    }
  }

  /**
   * Validate instrument exists and is tradeable
   */
  validateInstrument(
    instrument: InstrumentEntity | null,
    instrumentId: string,
  ): void {
    if (!instrument) {
      throw new InstrumentNotFoundError(instrumentId);
    }

    // Check if instrument is active
    if (instrument.status !== EntityStatus.ACTIVE) {
      throw new InstrumentNotTradeableError(
        instrumentId,
        'Instrument is not active',
      );
    }
  }

  /**
   * Validate lot size (instrument.size field)
   */
  validateLotSize(quantity: number, size: number | null): void {
    if (size && size > 1) {
      if (quantity % size !== 0) {
        throw new LotSizeViolationError(quantity, size);
      }
    }
  }

  /**
   * Validate buy order has sufficient funds
   */
  validateBuyOrder(params: ValidateBuyOrderParams): void {
    const { instrument, quantity, price, availableBalance, currency } = params;

    // Calculate required amount: quantity * price
    const requiredAmount = new Decimal(quantity).mul(price);

    // Check balance
    if (availableBalance.lessThan(requiredAmount)) {
      throw new InsufficientBalanceForOrderError(
        availableBalance.toFixed(2),
        requiredAmount.toFixed(2),
        currency,
      );
    }

    // Validate lot size (using instrument.size field)
    this.validateLotSize(quantity, instrument.size);
  }

  /**
   * Validate sell order has sufficient holdings
   */
  validateSellOrder(params: ValidateSellOrderParams): void {
    const {
      instrument,
      quantity,
      availableQuantity,
      pendingSellQuantity = new Decimal(0),
    } = params;

    // Calculate effective available quantity (holdings - pending sells)
    const effectiveAvailable = availableQuantity.minus(pendingSellQuantity);

    // Check holdings
    if (effectiveAvailable.lessThan(quantity)) {
      throw new InsufficientHoldingsForOrderError(
        instrument.name || instrument.id,
        effectiveAvailable.toNumber(),
        quantity,
      );
    }

    // Validate lot size (using instrument.size field)
    this.validateLotSize(quantity, instrument.size);
  }

  /**
   * Check if an order can be cancelled based on its status
   */
  canCancelOrder(status: OrderStatus): boolean {
    return [
      OrderStatus.NEW,
      OrderStatus.PENDING,
      OrderStatus.PARTIAL_FILL,
    ].includes(status);
  }

  /**
   * Get the list of open order statuses
   */
  getOpenOrderStatuses(): OrderStatus[] {
    return [OrderStatus.NEW, OrderStatus.PENDING, OrderStatus.PARTIAL_FILL];
  }

  /**
   * Calculate settlement date (T+2)
   */
  calculateSettlementDate(tradeDate: Date): Date {
    const settlementDate = new Date(tradeDate);
    let businessDays = 0;

    while (businessDays < 2) {
      settlementDate.setDate(settlementDate.getDate() + 1);
      // Skip weekends
      const dayOfWeek = settlementDate.getDay();
      if (dayOfWeek !== 0 && dayOfWeek !== 6) {
        businessDays++;
      }
    }

    return settlementDate;
  }
}
