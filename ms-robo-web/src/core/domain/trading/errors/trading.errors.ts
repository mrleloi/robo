import { DomainException } from '@shared/exceptions';

export class OrderNotFoundError extends DomainException {
  constructor(identifier?: string) {
    super(
      identifier
        ? `Order with identifier '${identifier}' not found`
        : 'Order not found',
      'ORDER_NOT_FOUND',
    );
  }
}

export class OrderCannotBeCancelledError extends DomainException {
  constructor(status: string) {
    super(
      `Order with status '${status}' cannot be cancelled`,
      'ORDER_CANNOT_BE_CANCELLED',
    );
  }
}

export class InsufficientBalanceForOrderError extends DomainException {
  constructor(available?: string, required?: string, currency?: string) {
    const currencyStr = currency ? ` ${currency}` : '';
    const message =
      available && required
        ? `Insufficient balance: available ${available}${currencyStr}, required ${required}${currencyStr}`
        : 'Insufficient balance for order';
    super(message, 'INSUFFICIENT_BALANCE_FOR_ORDER');
  }
}

export class InsufficientHoldingsForOrderError extends DomainException {
  constructor(instrumentName?: string, available?: number, required?: number) {
    let message = 'Insufficient holdings for sell order';
    if (instrumentName && available !== undefined && required !== undefined) {
      message = `Insufficient holdings for ${instrumentName}: available ${available}, required ${required}`;
    } else if (available !== undefined && required !== undefined) {
      message = `Insufficient holdings: available ${available}, required ${required}`;
    }
    super(message, 'INSUFFICIENT_HOLDINGS_FOR_ORDER');
  }
}

export class InstrumentNotFoundError extends DomainException {
  constructor(instrumentId: string) {
    super(
      `Instrument with id '${instrumentId}' not found`,
      'INSTRUMENT_NOT_FOUND',
    );
  }
}

export class InstrumentNotTradeableError extends DomainException {
  constructor(instrumentId: string, reason?: string) {
    const message = reason
      ? `Instrument '${instrumentId}' is not tradeable: ${reason}`
      : `Instrument '${instrumentId}' is not tradeable`;
    super(message, 'INSTRUMENT_NOT_TRADEABLE');
  }
}

export class InvalidOrderQuantityError extends DomainException {
  constructor(message?: string) {
    super(
      message ?? 'Invalid order quantity. Must be a positive number.',
      'INVALID_ORDER_QUANTITY',
    );
  }
}

export class InvalidOrderPriceError extends DomainException {
  constructor(message?: string) {
    super(
      message ?? 'Invalid order price. Must be a positive number.',
      'INVALID_ORDER_PRICE',
    );
  }
}

export class LotSizeViolationError extends DomainException {
  constructor(quantity: number, lotSize: number) {
    super(
      `Order quantity ${quantity} is not a multiple of lot size ${lotSize}`,
      'LOT_SIZE_VIOLATION',
    );
  }
}

export class AccountNotFoundForOrderError extends DomainException {
  constructor(accountId: string) {
    super(
      `Account with id '${accountId}' not found`,
      'ACCOUNT_NOT_FOUND_FOR_ORDER',
    );
  }
}

export class AccountAccessDeniedForOrderError extends DomainException {
  constructor(accountId: string) {
    super(
      `You do not have access to account '${accountId}'`,
      'ACCOUNT_ACCESS_DENIED_FOR_ORDER',
    );
  }
}

export class DuplicatePendingOrderError extends DomainException {
  constructor(instrumentId: string, side: string) {
    super(
      `A pending ${side} order already exists for this instrument`,
      'DUPLICATE_PENDING_ORDER',
    );
  }
}

export class MarketClosedError extends DomainException {
  constructor(market?: string) {
    const message = market
      ? `Market '${market}' is currently closed`
      : 'Market is currently closed';
    super(message, 'MARKET_CLOSED');
  }
}

export class PriceNotAvailableError extends DomainException {
  constructor(instrumentId: string) {
    super(
      `Price not available for instrument '${instrumentId}'`,
      'PRICE_NOT_AVAILABLE',
    );
  }
}

export class OrderNotExecutableError extends DomainException {
  constructor(orderId: string, currentStatus: string) {
    super(
      `Order ${orderId} cannot be executed: current status is ${currentStatus}`,
      'ORDER_NOT_EXECUTABLE',
    );
  }
}
