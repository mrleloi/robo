import Decimal from 'decimal.js';
import { OrderValidationService } from './order-validation.service';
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

describe('OrderValidationService', () => {
  let service: OrderValidationService;

  beforeEach(() => {
    service = new OrderValidationService();
  });

  const createMockAccount = (
    overrides: Partial<AccountEntity> = {},
  ): AccountEntity => {
    return {
      id: 'ACC001',
      agentId: 'AGENT001',
      name: 'Test Account',
      shortName: 'Test',
      accountGroupId: 'GROUP001',
      externalAccountId: null,
      openDate: new Date(),
      contactId: null,
      status: EntityStatus.ACTIVE,
      statementPrintType: null,
      createdAt: new Date(),
      updatedAt: new Date(),
      createdBy: 'system',
      updatedBy: 'system',
      ...overrides,
    } as AccountEntity;
  };

  const createMockInstrument = (
    overrides: Partial<InstrumentEntity> = {},
  ): InstrumentEntity => {
    return {
      id: 'INST001',
      shortName: 'AAPL',
      name: 'Apple Inc.',
      ticker: 'AAPL',
      assetClass: null,
      market: null,
      productClass: null,
      productType: null,
      sector: null,
      riskLevel: null,
      currency: 'USD',
      isin: null,
      size: null,
      expiryDate: null,
      status: EntityStatus.ACTIVE,
      createdAt: new Date(),
      updatedAt: new Date(),
      createdBy: 'system',
      updatedBy: 'system',
      ...overrides,
    } as InstrumentEntity;
  };

  describe('validateOrderParams', () => {
    describe('quantity validation', () => {
      it('should not throw for valid positive integer quantity', () => {
        expect(() =>
          service.validateOrderParams({ side: 'buy', quantity: 100 }),
        ).not.toThrow();
        expect(() =>
          service.validateOrderParams({ side: 'sell', quantity: 1 }),
        ).not.toThrow();
        expect(() =>
          service.validateOrderParams({ side: 'buy', quantity: 10000 }),
        ).not.toThrow();
      });

      it('should throw InvalidOrderQuantityError for zero quantity', () => {
        expect(() =>
          service.validateOrderParams({ side: 'buy', quantity: 0 }),
        ).toThrow(InvalidOrderQuantityError);
      });

      it('should throw InvalidOrderQuantityError for negative quantity', () => {
        expect(() =>
          service.validateOrderParams({ side: 'buy', quantity: -100 }),
        ).toThrow(InvalidOrderQuantityError);
      });

      it('should throw InvalidOrderQuantityError for decimal quantity', () => {
        expect(() =>
          service.validateOrderParams({ side: 'buy', quantity: 10.5 }),
        ).toThrow(InvalidOrderQuantityError);
        expect(() =>
          service.validateOrderParams({ side: 'sell', quantity: 0.5 }),
        ).toThrow(InvalidOrderQuantityError);
      });

      it('should throw InvalidOrderQuantityError for NaN', () => {
        expect(() =>
          service.validateOrderParams({ side: 'buy', quantity: NaN }),
        ).toThrow(InvalidOrderQuantityError);
      });
    });

    describe('limit price validation', () => {
      it('should not throw when limit price is not provided', () => {
        expect(() =>
          service.validateOrderParams({ side: 'buy', quantity: 100 }),
        ).not.toThrow();
        expect(() =>
          service.validateOrderParams({
            side: 'buy',
            quantity: 100,
            limitPrice: undefined,
          }),
        ).not.toThrow();
      });

      it('should not throw for valid positive limit price', () => {
        expect(() =>
          service.validateOrderParams({
            side: 'buy',
            quantity: 100,
            limitPrice: 150.5,
          }),
        ).not.toThrow();
        expect(() =>
          service.validateOrderParams({
            side: 'sell',
            quantity: 50,
            limitPrice: 0.01,
          }),
        ).not.toThrow();
      });

      it('should throw InvalidOrderPriceError for zero limit price', () => {
        expect(() =>
          service.validateOrderParams({
            side: 'buy',
            quantity: 100,
            limitPrice: 0,
          }),
        ).toThrow(InvalidOrderPriceError);
      });

      it('should throw InvalidOrderPriceError for negative limit price', () => {
        expect(() =>
          service.validateOrderParams({
            side: 'buy',
            quantity: 100,
            limitPrice: -50,
          }),
        ).toThrow(InvalidOrderPriceError);
      });
    });
  });

  describe('validateAccountAccess', () => {
    it('should not throw for valid active account with access', () => {
      const account = createMockAccount();
      expect(() =>
        service.validateAccountAccess(account, 'ACC001', true),
      ).not.toThrow();
    });

    it('should throw AccountNotFoundForOrderError when account is null', () => {
      expect(() => service.validateAccountAccess(null, 'ACC001', true)).toThrow(
        AccountNotFoundForOrderError,
      );
    });

    it('should throw AccountAccessDeniedForOrderError when access is denied', () => {
      const account = createMockAccount();
      expect(() =>
        service.validateAccountAccess(account, 'ACC001', false),
      ).toThrow(AccountAccessDeniedForOrderError);
    });

    it('should throw AccountAccessDeniedForOrderError for inactive account', () => {
      const account = createMockAccount({ status: EntityStatus.INACTIVE });
      expect(() =>
        service.validateAccountAccess(account, 'ACC001', true),
      ).toThrow(AccountAccessDeniedForOrderError);
    });

    it('should throw AccountAccessDeniedForOrderError for suspended account', () => {
      const account = createMockAccount({ status: EntityStatus.SUSPENDED });
      expect(() =>
        service.validateAccountAccess(account, 'ACC001', true),
      ).toThrow(AccountAccessDeniedForOrderError);
    });

    it('should throw AccountAccessDeniedForOrderError for closed account', () => {
      const account = createMockAccount({ status: EntityStatus.CLOSED });
      expect(() =>
        service.validateAccountAccess(account, 'ACC001', true),
      ).toThrow(AccountAccessDeniedForOrderError);
    });

    it('should throw AccountAccessDeniedForOrderError for pending account', () => {
      const account = createMockAccount({ status: EntityStatus.PENDING });
      expect(() =>
        service.validateAccountAccess(account, 'ACC001', true),
      ).toThrow(AccountAccessDeniedForOrderError);
    });
  });

  describe('validateInstrument', () => {
    it('should not throw for active instrument', () => {
      const instrument = createMockInstrument();
      expect(() =>
        service.validateInstrument(instrument, 'INST001'),
      ).not.toThrow();
    });

    it('should throw InstrumentNotFoundError when instrument is null', () => {
      expect(() => service.validateInstrument(null, 'INST001')).toThrow(
        InstrumentNotFoundError,
      );
    });

    it('should throw InstrumentNotTradeableError for inactive instrument', () => {
      const instrument = createMockInstrument({
        status: EntityStatus.INACTIVE,
      });
      expect(() => service.validateInstrument(instrument, 'INST001')).toThrow(
        InstrumentNotTradeableError,
      );
    });

    it('should throw InstrumentNotTradeableError for suspended instrument', () => {
      const instrument = createMockInstrument({
        status: EntityStatus.SUSPENDED,
      });
      expect(() => service.validateInstrument(instrument, 'INST001')).toThrow(
        InstrumentNotTradeableError,
      );
    });

    it('should throw InstrumentNotTradeableError for closed instrument', () => {
      const instrument = createMockInstrument({ status: EntityStatus.CLOSED });
      expect(() => service.validateInstrument(instrument, 'INST001')).toThrow(
        InstrumentNotTradeableError,
      );
    });
  });

  describe('validateLotSize', () => {
    it('should not throw when lot size is null', () => {
      expect(() => service.validateLotSize(10, null)).not.toThrow();
    });

    it('should not throw when lot size is 1', () => {
      expect(() => service.validateLotSize(10, 1)).not.toThrow();
      expect(() => service.validateLotSize(1, 1)).not.toThrow();
    });

    it('should not throw when quantity is a multiple of lot size', () => {
      expect(() => service.validateLotSize(100, 100)).not.toThrow();
      expect(() => service.validateLotSize(200, 100)).not.toThrow();
      expect(() => service.validateLotSize(50, 10)).not.toThrow();
    });

    it('should throw LotSizeViolationError when quantity is not a multiple of lot size', () => {
      expect(() => service.validateLotSize(15, 10)).toThrow(
        LotSizeViolationError,
      );
      expect(() => service.validateLotSize(101, 100)).toThrow(
        LotSizeViolationError,
      );
      expect(() => service.validateLotSize(99, 100)).toThrow(
        LotSizeViolationError,
      );
    });
  });

  describe('validateBuyOrder', () => {
    it('should not throw when balance is sufficient', () => {
      const account = createMockAccount();
      const instrument = createMockInstrument();
      const price = new Decimal(100);
      const availableBalance = new Decimal(10000);

      expect(() =>
        service.validateBuyOrder({
          account,
          instrument,
          quantity: 50,
          price,
          availableBalance,
          currency: 'USD',
        }),
      ).not.toThrow();
    });

    it('should not throw when balance exactly matches required amount', () => {
      const account = createMockAccount();
      const instrument = createMockInstrument();
      const price = new Decimal(100);
      const availableBalance = new Decimal(5000);

      expect(() =>
        service.validateBuyOrder({
          account,
          instrument,
          quantity: 50,
          price,
          availableBalance,
          currency: 'USD',
        }),
      ).not.toThrow();
    });

    it('should throw InsufficientBalanceForOrderError when balance is insufficient', () => {
      const account = createMockAccount();
      const instrument = createMockInstrument();
      const price = new Decimal(100);
      const availableBalance = new Decimal(1000);

      expect(() =>
        service.validateBuyOrder({
          account,
          instrument,
          quantity: 50,
          price,
          availableBalance,
          currency: 'USD',
        }),
      ).toThrow(InsufficientBalanceForOrderError);
    });

    it('should validate lot size for buy orders', () => {
      const account = createMockAccount();
      const instrument = createMockInstrument({ size: 100 });
      const price = new Decimal(10);
      const availableBalance = new Decimal(100000);

      expect(() =>
        service.validateBuyOrder({
          account,
          instrument,
          quantity: 150,
          price,
          availableBalance,
          currency: 'USD',
        }),
      ).toThrow(LotSizeViolationError);
    });

    it('should pass lot size validation when quantity is valid', () => {
      const account = createMockAccount();
      const instrument = createMockInstrument({ size: 100 });
      const price = new Decimal(10);
      const availableBalance = new Decimal(100000);

      expect(() =>
        service.validateBuyOrder({
          account,
          instrument,
          quantity: 200,
          price,
          availableBalance,
          currency: 'USD',
        }),
      ).not.toThrow();
    });
  });

  describe('validateSellOrder', () => {
    it('should not throw when holdings are sufficient', () => {
      const account = createMockAccount();
      const instrument = createMockInstrument();
      const availableQuantity = new Decimal(100);

      expect(() =>
        service.validateSellOrder({
          account,
          instrument,
          quantity: 50,
          availableQuantity,
        }),
      ).not.toThrow();
    });

    it('should not throw when selling exact available quantity', () => {
      const account = createMockAccount();
      const instrument = createMockInstrument();
      const availableQuantity = new Decimal(100);

      expect(() =>
        service.validateSellOrder({
          account,
          instrument,
          quantity: 100,
          availableQuantity,
        }),
      ).not.toThrow();
    });

    it('should throw InsufficientHoldingsForOrderError when holdings are insufficient', () => {
      const account = createMockAccount();
      const instrument = createMockInstrument();
      const availableQuantity = new Decimal(30);

      expect(() =>
        service.validateSellOrder({
          account,
          instrument,
          quantity: 50,
          availableQuantity,
        }),
      ).toThrow(InsufficientHoldingsForOrderError);
    });

    it('should consider pending sell orders when validating', () => {
      const account = createMockAccount();
      const instrument = createMockInstrument();
      const availableQuantity = new Decimal(100);
      const pendingSellQuantity = new Decimal(60);

      expect(() =>
        service.validateSellOrder({
          account,
          instrument,
          quantity: 50,
          availableQuantity,
          pendingSellQuantity,
        }),
      ).toThrow(InsufficientHoldingsForOrderError);
    });

    it('should pass when effective available quantity is sufficient', () => {
      const account = createMockAccount();
      const instrument = createMockInstrument();
      const availableQuantity = new Decimal(100);
      const pendingSellQuantity = new Decimal(30);

      expect(() =>
        service.validateSellOrder({
          account,
          instrument,
          quantity: 50,
          availableQuantity,
          pendingSellQuantity,
        }),
      ).not.toThrow();
    });

    it('should validate lot size for sell orders', () => {
      const account = createMockAccount();
      const instrument = createMockInstrument({ size: 100 });
      const availableQuantity = new Decimal(1000);

      expect(() =>
        service.validateSellOrder({
          account,
          instrument,
          quantity: 150,
          availableQuantity,
        }),
      ).toThrow(LotSizeViolationError);
    });
  });

  describe('canCancelOrder', () => {
    it('should return true for NEW status', () => {
      expect(service.canCancelOrder(OrderStatus.NEW)).toBe(true);
    });

    it('should return true for PENDING status', () => {
      expect(service.canCancelOrder(OrderStatus.PENDING)).toBe(true);
    });

    it('should return true for PARTIAL_FILL status', () => {
      expect(service.canCancelOrder(OrderStatus.PARTIAL_FILL)).toBe(true);
    });

    it('should return false for FILLED status', () => {
      expect(service.canCancelOrder(OrderStatus.FILLED)).toBe(false);
    });

    it('should return false for CANCELLED status', () => {
      expect(service.canCancelOrder(OrderStatus.CANCELLED)).toBe(false);
    });

    it('should return false for REJECTED status', () => {
      expect(service.canCancelOrder(OrderStatus.REJECTED)).toBe(false);
    });

    it('should return false for EXPIRED status', () => {
      expect(service.canCancelOrder(OrderStatus.EXPIRED)).toBe(false);
    });
  });

  describe('getOpenOrderStatuses', () => {
    it('should return array containing NEW, PENDING, and PARTIAL_FILL', () => {
      const statuses = service.getOpenOrderStatuses();
      expect(statuses).toContain(OrderStatus.NEW);
      expect(statuses).toContain(OrderStatus.PENDING);
      expect(statuses).toContain(OrderStatus.PARTIAL_FILL);
    });

    it('should not include terminal statuses', () => {
      const statuses = service.getOpenOrderStatuses();
      expect(statuses).not.toContain(OrderStatus.FILLED);
      expect(statuses).not.toContain(OrderStatus.CANCELLED);
      expect(statuses).not.toContain(OrderStatus.REJECTED);
      expect(statuses).not.toContain(OrderStatus.EXPIRED);
    });

    it('should return exactly 3 statuses', () => {
      const statuses = service.getOpenOrderStatuses();
      expect(statuses).toHaveLength(3);
    });
  });

  describe('calculateSettlementDate', () => {
    it('should calculate T+2 for Monday trade', () => {
      // Monday January 6, 2025
      const tradeDate = new Date('2025-01-06');
      const settlementDate = service.calculateSettlementDate(tradeDate);
      // Expected: Wednesday January 8, 2025
      expect(settlementDate.getDay()).toBe(3); // Wednesday
      expect(settlementDate.getDate()).toBe(8);
    });

    it('should calculate T+2 for Tuesday trade', () => {
      // Tuesday January 7, 2025
      const tradeDate = new Date('2025-01-07');
      const settlementDate = service.calculateSettlementDate(tradeDate);
      // Expected: Thursday January 9, 2025
      expect(settlementDate.getDay()).toBe(4); // Thursday
      expect(settlementDate.getDate()).toBe(9);
    });

    it('should calculate T+2 for Wednesday trade', () => {
      // Wednesday January 8, 2025
      const tradeDate = new Date('2025-01-08');
      const settlementDate = service.calculateSettlementDate(tradeDate);
      // Expected: Friday January 10, 2025
      expect(settlementDate.getDay()).toBe(5); // Friday
      expect(settlementDate.getDate()).toBe(10);
    });

    it('should skip weekends for Thursday trade', () => {
      // Thursday January 9, 2025
      const tradeDate = new Date('2025-01-09');
      const settlementDate = service.calculateSettlementDate(tradeDate);
      // Expected: Monday January 13, 2025 (Friday + skip weekend)
      expect(settlementDate.getDay()).toBe(1); // Monday
      expect(settlementDate.getDate()).toBe(13);
    });

    it('should skip weekends for Friday trade', () => {
      // Friday January 10, 2025
      const tradeDate = new Date('2025-01-10');
      const settlementDate = service.calculateSettlementDate(tradeDate);
      // Expected: Tuesday January 14, 2025 (skip weekend)
      expect(settlementDate.getDay()).toBe(2); // Tuesday
      expect(settlementDate.getDate()).toBe(14);
    });

    it('should handle Saturday trade (skip to business days)', () => {
      // Saturday January 11, 2025
      const tradeDate = new Date('2025-01-11');
      const settlementDate = service.calculateSettlementDate(tradeDate);
      // Expected: Tuesday January 14, 2025 (Sunday is not business day, Monday is 1, Tuesday is 2)
      expect(settlementDate.getDay()).toBe(2); // Tuesday
    });

    it('should handle Sunday trade (skip to business days)', () => {
      // Sunday January 12, 2025
      const tradeDate = new Date('2025-01-12');
      const settlementDate = service.calculateSettlementDate(tradeDate);
      // Expected: Tuesday January 14, 2025 (Monday is 1, Tuesday is 2)
      expect(settlementDate.getDay()).toBe(2); // Tuesday
    });
  });
});
