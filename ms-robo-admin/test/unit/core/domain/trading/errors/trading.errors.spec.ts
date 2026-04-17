import {
  OrderNotFoundError,
  OrderCannotBeCancelledError,
  InsufficientBalanceForOrderError,
  InsufficientHoldingsForOrderError,
  InstrumentNotFoundError,
  InstrumentNotTradeableError,
  InvalidOrderQuantityError,
  InvalidOrderPriceError,
  LotSizeViolationError,
  AccountNotFoundForOrderError,
  AccountAccessDeniedForOrderError,
  DuplicatePendingOrderError,
  MarketClosedError,
  PriceNotAvailableError,
} from '@core/domain/trading/errors/trading.errors';
import { DomainException } from '@shared/exceptions';

describe('Trading Errors', () => {
  describe('OrderNotFoundError', () => {
    it('should create error with identifier', () => {
      const error = new OrderNotFoundError('ORD001');
      expect(error.message).toBe("Order with identifier 'ORD001' not found");
      expect(error.code).toBe('ORDER_NOT_FOUND');
      expect(error).toBeInstanceOf(DomainException);
    });

    it('should create error without identifier', () => {
      const error = new OrderNotFoundError();
      expect(error.message).toBe('Order not found');
    });
  });

  describe('OrderCannotBeCancelledError', () => {
    it('should create error with status', () => {
      const error = new OrderCannotBeCancelledError('filled');
      expect(error.message).toBe(
        "Order with status 'filled' cannot be cancelled",
      );
      expect(error.code).toBe('ORDER_CANNOT_BE_CANCELLED');
    });
  });

  describe('InsufficientBalanceForOrderError', () => {
    it('should create error with available, required, and currency', () => {
      const error = new InsufficientBalanceForOrderError('100', '200', 'USD');
      expect(error.message).toBe(
        'Insufficient balance: available 100 USD, required 200 USD',
      );
      expect(error.code).toBe('INSUFFICIENT_BALANCE_FOR_ORDER');
    });

    it('should create error with available and required only', () => {
      const error = new InsufficientBalanceForOrderError('100', '200');
      expect(error.message).toBe(
        'Insufficient balance: available 100, required 200',
      );
    });

    it('should create error without amounts', () => {
      const error = new InsufficientBalanceForOrderError();
      expect(error.message).toBe('Insufficient balance for order');
    });

    it('should create error with only available', () => {
      const error = new InsufficientBalanceForOrderError('100');
      expect(error.message).toBe('Insufficient balance for order');
    });
  });

  describe('InsufficientHoldingsForOrderError', () => {
    it('should create error with instrument name, available, and required', () => {
      const error = new InsufficientHoldingsForOrderError('AAPL', 10, 20);
      expect(error.message).toBe(
        'Insufficient holdings for AAPL: available 10, required 20',
      );
      expect(error.code).toBe('INSUFFICIENT_HOLDINGS_FOR_ORDER');
    });

    it('should create error with available and required only', () => {
      const error = new InsufficientHoldingsForOrderError(undefined, 10, 20);
      expect(error.message).toBe(
        'Insufficient holdings: available 10, required 20',
      );
    });

    it('should create error without details', () => {
      const error = new InsufficientHoldingsForOrderError();
      expect(error.message).toBe('Insufficient holdings for sell order');
    });

    it('should create error with only instrument name', () => {
      const error = new InsufficientHoldingsForOrderError('AAPL');
      expect(error.message).toBe('Insufficient holdings for sell order');
    });
  });

  describe('InstrumentNotFoundError', () => {
    it('should create error with instrument ID', () => {
      const error = new InstrumentNotFoundError('INST001');
      expect(error.message).toBe("Instrument with id 'INST001' not found");
      expect(error.code).toBe('INSTRUMENT_NOT_FOUND');
    });
  });

  describe('InstrumentNotTradeableError', () => {
    it('should create error with instrument ID and reason', () => {
      const error = new InstrumentNotTradeableError('INST001', 'Suspended');
      expect(error.message).toBe(
        "Instrument 'INST001' is not tradeable: Suspended",
      );
      expect(error.code).toBe('INSTRUMENT_NOT_TRADEABLE');
    });

    it('should create error with instrument ID only', () => {
      const error = new InstrumentNotTradeableError('INST001');
      expect(error.message).toBe("Instrument 'INST001' is not tradeable");
    });
  });

  describe('InvalidOrderQuantityError', () => {
    it('should create error with custom message', () => {
      const error = new InvalidOrderQuantityError(
        'Quantity must be at least 1',
      );
      expect(error.message).toBe('Quantity must be at least 1');
      expect(error.code).toBe('INVALID_ORDER_QUANTITY');
    });

    it('should create error with default message', () => {
      const error = new InvalidOrderQuantityError();
      expect(error.message).toBe(
        'Invalid order quantity. Must be a positive number.',
      );
    });
  });

  describe('InvalidOrderPriceError', () => {
    it('should create error with custom message', () => {
      const error = new InvalidOrderPriceError('Price must be positive');
      expect(error.message).toBe('Price must be positive');
      expect(error.code).toBe('INVALID_ORDER_PRICE');
    });

    it('should create error with default message', () => {
      const error = new InvalidOrderPriceError();
      expect(error.message).toBe(
        'Invalid order price. Must be a positive number.',
      );
    });
  });

  describe('LotSizeViolationError', () => {
    it('should create error with quantity and lot size', () => {
      const error = new LotSizeViolationError(15, 10);
      expect(error.message).toBe(
        'Order quantity 15 is not a multiple of lot size 10',
      );
      expect(error.code).toBe('LOT_SIZE_VIOLATION');
    });
  });

  describe('AccountNotFoundForOrderError', () => {
    it('should create error with account ID', () => {
      const error = new AccountNotFoundForOrderError('ACC001');
      expect(error.message).toBe("Account with id 'ACC001' not found");
      expect(error.code).toBe('ACCOUNT_NOT_FOUND_FOR_ORDER');
    });
  });

  describe('AccountAccessDeniedForOrderError', () => {
    it('should create error with account ID', () => {
      const error = new AccountAccessDeniedForOrderError('ACC001');
      expect(error.message).toBe("You do not have access to account 'ACC001'");
      expect(error.code).toBe('ACCOUNT_ACCESS_DENIED_FOR_ORDER');
    });
  });

  describe('DuplicatePendingOrderError', () => {
    it('should create error with instrument ID and side', () => {
      const error = new DuplicatePendingOrderError('INST001', 'buy');
      expect(error.message).toBe(
        'A pending buy order already exists for this instrument',
      );
      expect(error.code).toBe('DUPLICATE_PENDING_ORDER');
    });
  });

  describe('MarketClosedError', () => {
    it('should create error with market name', () => {
      const error = new MarketClosedError('NYSE');
      expect(error.message).toBe("Market 'NYSE' is currently closed");
      expect(error.code).toBe('MARKET_CLOSED');
    });

    it('should create error without market name', () => {
      const error = new MarketClosedError();
      expect(error.message).toBe('Market is currently closed');
    });
  });

  describe('PriceNotAvailableError', () => {
    it('should create error with instrument ID', () => {
      const error = new PriceNotAvailableError('INST001');
      expect(error.message).toBe(
        "Price not available for instrument 'INST001'",
      );
      expect(error.code).toBe('PRICE_NOT_AVAILABLE');
    });
  });
});
