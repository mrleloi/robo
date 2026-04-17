import { OrderValidationService } from '@core/domain/trading/services/order-validation.service';
import {
  InvalidOrderQuantityError,
  InvalidOrderPriceError,
  AccountNotFoundForOrderError,
  AccountAccessDeniedForOrderError,
  InstrumentNotFoundError,
  InstrumentNotTradeableError,
  InsufficientBalanceForOrderError,
  InsufficientHoldingsForOrderError,
  LotSizeViolationError,
} from '@core/domain/trading/errors';
import { OrderStatus, EntityStatus } from '@persistence/entities';
import Decimal from 'decimal.js';

describe('OrderValidationService', () => {
  let service: OrderValidationService;

  beforeEach(() => {
    service = new OrderValidationService();
  });

  describe('validateOrderParams', () => {
    it('should not throw for valid order params', () => {
      expect(() =>
        service.validateOrderParams({ side: 'buy', quantity: 100 }),
      ).not.toThrow();
    });

    it('should not throw for valid order with limit price', () => {
      expect(() =>
        service.validateOrderParams({
          side: 'buy',
          quantity: 100,
          limitPrice: 150,
        }),
      ).not.toThrow();
    });

    it('should throw for zero quantity', () => {
      expect(() =>
        service.validateOrderParams({ side: 'buy', quantity: 0 }),
      ).toThrow(InvalidOrderQuantityError);
    });

    it('should throw for negative quantity', () => {
      expect(() =>
        service.validateOrderParams({ side: 'buy', quantity: -10 }),
      ).toThrow(InvalidOrderQuantityError);
    });

    it('should throw for non-integer quantity', () => {
      expect(() =>
        service.validateOrderParams({ side: 'buy', quantity: 10.5 }),
      ).toThrow(InvalidOrderQuantityError);
    });

    it('should throw for zero limit price', () => {
      expect(() =>
        service.validateOrderParams({
          side: 'buy',
          quantity: 100,
          limitPrice: 0,
        }),
      ).toThrow(InvalidOrderPriceError);
    });

    it('should throw for negative limit price', () => {
      expect(() =>
        service.validateOrderParams({
          side: 'sell',
          quantity: 100,
          limitPrice: -50,
        }),
      ).toThrow(InvalidOrderPriceError);
    });
  });

  describe('validateAccountAccess', () => {
    const mockAccount = {
      id: 'ACC-00000001',
      status: EntityStatus.ACTIVE,
    } as any;

    it('should not throw for active account with access', () => {
      expect(() =>
        service.validateAccountAccess(mockAccount, 'ACC-00000001', true),
      ).not.toThrow();
    });

    it('should throw for null account', () => {
      expect(() =>
        service.validateAccountAccess(null, 'ACC-00000001', true),
      ).toThrow(AccountNotFoundForOrderError);
    });

    it('should throw when user has no access', () => {
      expect(() =>
        service.validateAccountAccess(mockAccount, 'ACC-00000001', false),
      ).toThrow(AccountAccessDeniedForOrderError);
    });

    it('should throw for inactive account', () => {
      const inactiveAccount = { ...mockAccount, status: EntityStatus.INACTIVE };
      expect(() =>
        service.validateAccountAccess(inactiveAccount, 'ACC-00000001', true),
      ).toThrow(AccountAccessDeniedForOrderError);
    });
  });

  describe('validateInstrument', () => {
    const mockInstrument = {
      id: 'ins-1',
      status: EntityStatus.ACTIVE,
    } as any;

    it('should not throw for active instrument', () => {
      expect(() =>
        service.validateInstrument(mockInstrument, 'ins-1'),
      ).not.toThrow();
    });

    it('should throw for null instrument', () => {
      expect(() => service.validateInstrument(null, 'ins-1')).toThrow(
        InstrumentNotFoundError,
      );
    });

    it('should throw for inactive instrument', () => {
      const inactiveInstrument = {
        ...mockInstrument,
        status: EntityStatus.INACTIVE,
      };
      expect(() =>
        service.validateInstrument(inactiveInstrument, 'ins-1'),
      ).toThrow(InstrumentNotTradeableError);
    });
  });

  describe('validateLotSize', () => {
    it('should not throw when lot size is null', () => {
      expect(() => service.validateLotSize(100, null)).not.toThrow();
    });

    it('should not throw when lot size is 1', () => {
      expect(() => service.validateLotSize(100, 1)).not.toThrow();
    });

    it('should not throw when quantity is multiple of lot size', () => {
      expect(() => service.validateLotSize(100, 10)).not.toThrow();
      expect(() => service.validateLotSize(500, 100)).not.toThrow();
    });

    it('should throw when quantity is not multiple of lot size', () => {
      expect(() => service.validateLotSize(105, 10)).toThrow(
        LotSizeViolationError,
      );
      expect(() => service.validateLotSize(550, 100)).toThrow(
        LotSizeViolationError,
      );
    });
  });

  describe('validateBuyOrder', () => {
    const mockInstrument = {
      id: 'ins-1',
      name: 'Apple Inc.',
      size: null,
    } as any;

    it('should not throw when balance is sufficient', () => {
      expect(() =>
        service.validateBuyOrder({
          account: {} as any,
          instrument: mockInstrument,
          quantity: 100,
          price: new Decimal(150),
          availableBalance: new Decimal(20000),
          currency: 'USD',
        }),
      ).not.toThrow();
    });

    it('should throw when balance is insufficient', () => {
      expect(() =>
        service.validateBuyOrder({
          account: {} as any,
          instrument: mockInstrument,
          quantity: 100,
          price: new Decimal(150),
          availableBalance: new Decimal(10000), // Need 15000
          currency: 'USD',
        }),
      ).toThrow(InsufficientBalanceForOrderError);
    });

    it('should validate lot size', () => {
      const instrumentWithLotSize = { ...mockInstrument, size: 10 };
      expect(() =>
        service.validateBuyOrder({
          account: {} as any,
          instrument: instrumentWithLotSize,
          quantity: 105, // Not multiple of 10
          price: new Decimal(150),
          availableBalance: new Decimal(20000),
          currency: 'USD',
        }),
      ).toThrow(LotSizeViolationError);
    });
  });

  describe('validateSellOrder', () => {
    const mockInstrument = {
      id: 'ins-1',
      name: 'Apple Inc.',
      size: null,
    } as any;

    it('should not throw when holdings are sufficient', () => {
      expect(() =>
        service.validateSellOrder({
          account: {} as any,
          instrument: mockInstrument,
          quantity: 50,
          availableQuantity: new Decimal(100),
        }),
      ).not.toThrow();
    });

    it('should throw when holdings are insufficient', () => {
      expect(() =>
        service.validateSellOrder({
          account: {} as any,
          instrument: mockInstrument,
          quantity: 150,
          availableQuantity: new Decimal(100),
        }),
      ).toThrow(InsufficientHoldingsForOrderError);
    });

    it('should account for pending sell orders', () => {
      expect(() =>
        service.validateSellOrder({
          account: {} as any,
          instrument: mockInstrument,
          quantity: 80,
          availableQuantity: new Decimal(100),
          pendingSellQuantity: new Decimal(30), // Effective: 70
        }),
      ).toThrow(InsufficientHoldingsForOrderError);
    });

    it('should validate lot size', () => {
      const instrumentWithLotSize = { ...mockInstrument, size: 10 };
      expect(() =>
        service.validateSellOrder({
          account: {} as any,
          instrument: instrumentWithLotSize,
          quantity: 55, // Not multiple of 10
          availableQuantity: new Decimal(100),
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
  });

  describe('getOpenOrderStatuses', () => {
    it('should return array of open statuses', () => {
      const statuses = service.getOpenOrderStatuses();

      expect(statuses).toContain(OrderStatus.NEW);
      expect(statuses).toContain(OrderStatus.PENDING);
      expect(statuses).toContain(OrderStatus.PARTIAL_FILL);
      expect(statuses).not.toContain(OrderStatus.FILLED);
      expect(statuses).not.toContain(OrderStatus.CANCELLED);
    });
  });

  describe('calculateSettlementDate', () => {
    it('should calculate T+2 for weekday (Monday)', () => {
      // Monday Jan 6, 2025
      const tradeDate = new Date('2025-01-06');
      const settlementDate = service.calculateSettlementDate(tradeDate);

      // Should be Wednesday Jan 8, 2025
      expect(settlementDate.getDay()).toBe(3); // Wednesday
      expect(settlementDate.getDate()).toBe(8);
    });

    it('should skip weekends (Thursday trade)', () => {
      // Thursday Jan 9, 2025
      const tradeDate = new Date('2025-01-09');
      const settlementDate = service.calculateSettlementDate(tradeDate);

      // Should be Monday Jan 13, 2025 (skip Sat/Sun)
      expect(settlementDate.getDay()).toBe(1); // Monday
      expect(settlementDate.getDate()).toBe(13);
    });

    it('should skip weekends (Friday trade)', () => {
      // Friday Jan 10, 2025
      const tradeDate = new Date('2025-01-10');
      const settlementDate = service.calculateSettlementDate(tradeDate);

      // Should be Tuesday Jan 14, 2025 (skip Sat/Sun)
      expect(settlementDate.getDay()).toBe(2); // Tuesday
      expect(settlementDate.getDate()).toBe(14);
    });
  });
});
