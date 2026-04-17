import { OrderValidationService } from '@core/domain/trading/services/order-validation.service';
import { Decimal } from 'decimal.js';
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
} from '@core/domain/trading/errors';
import { EntityStatus, OrderStatus } from '@persistence/entities';

describe('OrderValidationService', () => {
  let service: OrderValidationService;

  beforeEach(() => {
    service = new OrderValidationService();
  });

  describe('validateOrderParams', () => {
    it('should pass with valid parameters', () => {
      // Act & Assert
      expect(() => {
        service.validateOrderParams({
          side: 'buy',
          quantity: 10,
          limitPrice: 100,
        });
      }).not.toThrow();
    });

    it('should throw InvalidOrderQuantityError for zero quantity', () => {
      // Act & Assert
      expect(() => {
        service.validateOrderParams({
          side: 'buy',
          quantity: 0,
        });
      }).toThrow(InvalidOrderQuantityError);
    });

    it('should throw InvalidOrderQuantityError for negative quantity', () => {
      // Act & Assert
      expect(() => {
        service.validateOrderParams({
          side: 'buy',
          quantity: -5,
        });
      }).toThrow(InvalidOrderQuantityError);
    });

    it('should throw InvalidOrderQuantityError for non-integer quantity', () => {
      // Act & Assert
      expect(() => {
        service.validateOrderParams({
          side: 'buy',
          quantity: 10.5,
        });
      }).toThrow(InvalidOrderQuantityError);
    });

    it('should throw InvalidOrderPriceError for zero limit price', () => {
      // Act & Assert
      expect(() => {
        service.validateOrderParams({
          side: 'buy',
          quantity: 10,
          limitPrice: 0,
        });
      }).toThrow(InvalidOrderPriceError);
    });

    it('should throw InvalidOrderPriceError for negative limit price', () => {
      // Act & Assert
      expect(() => {
        service.validateOrderParams({
          side: 'buy',
          quantity: 10,
          limitPrice: -50,
        });
      }).toThrow(InvalidOrderPriceError);
    });

    it('should pass without limit price (market order)', () => {
      // Act & Assert
      expect(() => {
        service.validateOrderParams({
          side: 'buy',
          quantity: 10,
        });
      }).not.toThrow();
    });

    it('should pass with null limit price', () => {
      // Act & Assert
      expect(() => {
        service.validateOrderParams({
          side: 'buy',
          quantity: 10,
          limitPrice: undefined,
        });
      }).not.toThrow();
    });
  });

  describe('validateAccountAccess', () => {
    const mockActiveAccount = {
      id: 'ACC-001',
      status: EntityStatus.ACTIVE,
    };

    const mockInactiveAccount = {
      id: 'ACC-001',
      status: EntityStatus.INACTIVE,
    };

    it('should pass for active account with access', () => {
      // Act & Assert
      expect(() => {
        service.validateAccountAccess(
          mockActiveAccount as any,
          'ACC-001',
          true,
        );
      }).not.toThrow();
    });

    it('should throw AccountNotFoundForOrderError for null account', () => {
      // Act & Assert
      expect(() => {
        service.validateAccountAccess(null, 'ACC-001', true);
      }).toThrow(AccountNotFoundForOrderError);
    });

    it('should throw AccountAccessDeniedForOrderError when user has no access', () => {
      // Act & Assert
      expect(() => {
        service.validateAccountAccess(
          mockActiveAccount as any,
          'ACC-001',
          false,
        );
      }).toThrow(AccountAccessDeniedForOrderError);
    });

    it('should throw AccountAccessDeniedForOrderError for inactive account', () => {
      // Act & Assert
      expect(() => {
        service.validateAccountAccess(
          mockInactiveAccount as any,
          'ACC-001',
          true,
        );
      }).toThrow(AccountAccessDeniedForOrderError);
    });
  });

  describe('validateInstrument', () => {
    const mockActiveInstrument = {
      id: 'INST-001',
      name: 'Test Instrument',
      status: EntityStatus.ACTIVE,
    };

    const mockInactiveInstrument = {
      id: 'INST-001',
      name: 'Test Instrument',
      status: EntityStatus.INACTIVE,
    };

    it('should pass for active instrument', () => {
      // Act & Assert
      expect(() => {
        service.validateInstrument(mockActiveInstrument as any, 'INST-001');
      }).not.toThrow();
    });

    it('should throw InstrumentNotFoundError for null instrument', () => {
      // Act & Assert
      expect(() => {
        service.validateInstrument(null, 'INST-001');
      }).toThrow(InstrumentNotFoundError);
    });

    it('should throw InstrumentNotTradeableError for inactive instrument', () => {
      // Act & Assert
      expect(() => {
        service.validateInstrument(mockInactiveInstrument as any, 'INST-001');
      }).toThrow(InstrumentNotTradeableError);
    });
  });

  describe('validateLotSize', () => {
    it('should pass when quantity is divisible by lot size', () => {
      // Act & Assert
      expect(() => {
        service.validateLotSize(100, 10);
      }).not.toThrow();
    });

    it('should throw LotSizeViolationError when quantity not divisible', () => {
      // Act & Assert
      expect(() => {
        service.validateLotSize(15, 10);
      }).toThrow(LotSizeViolationError);
    });

    it('should pass when lot size is 1', () => {
      // Act & Assert
      expect(() => {
        service.validateLotSize(17, 1);
      }).not.toThrow();
    });

    it('should pass when lot size is null', () => {
      // Act & Assert
      expect(() => {
        service.validateLotSize(17, null);
      }).not.toThrow();
    });

    it('should pass when lot size is 0', () => {
      // Act & Assert - 0 is falsy, so it should skip validation
      expect(() => {
        service.validateLotSize(17, 0);
      }).not.toThrow();
    });
  });

  describe('validateBuyOrder', () => {
    const mockAccount = { id: 'ACC-001' } as any;
    const mockInstrument = { id: 'INST-001', size: 1 } as any;

    it('should pass with sufficient balance', () => {
      // Act & Assert
      expect(() => {
        service.validateBuyOrder({
          account: mockAccount,
          instrument: mockInstrument,
          quantity: 10,
          price: new Decimal(100),
          availableBalance: new Decimal(2000),
          currency: 'SGD',
        });
      }).not.toThrow();
    });

    it('should throw InsufficientBalanceForOrderError when balance too low', () => {
      // Act & Assert
      expect(() => {
        service.validateBuyOrder({
          account: mockAccount,
          instrument: mockInstrument,
          quantity: 10,
          price: new Decimal(100),
          availableBalance: new Decimal(500), // Need 1000
          currency: 'SGD',
        });
      }).toThrow(InsufficientBalanceForOrderError);
    });

    it('should pass when balance exactly matches required amount', () => {
      // Act & Assert
      expect(() => {
        service.validateBuyOrder({
          account: mockAccount,
          instrument: mockInstrument,
          quantity: 10,
          price: new Decimal(100),
          availableBalance: new Decimal(1000), // Exactly enough
          currency: 'SGD',
        });
      }).not.toThrow();
    });

    it('should validate lot size for buy orders', () => {
      // Arrange
      const instrumentWithLotSize = { id: 'INST-001', size: 10 } as any;

      // Act & Assert
      expect(() => {
        service.validateBuyOrder({
          account: mockAccount,
          instrument: instrumentWithLotSize,
          quantity: 15, // Not divisible by 10
          price: new Decimal(100),
          availableBalance: new Decimal(5000),
          currency: 'SGD',
        });
      }).toThrow(LotSizeViolationError);
    });
  });

  describe('validateSellOrder', () => {
    const mockAccount = { id: 'ACC-001' } as any;
    const mockInstrument = { id: 'INST-001', name: 'Test', size: 1 } as any;

    it('should pass with sufficient holdings', () => {
      // Act & Assert
      expect(() => {
        service.validateSellOrder({
          account: mockAccount,
          instrument: mockInstrument,
          quantity: 10,
          availableQuantity: new Decimal(100),
        });
      }).not.toThrow();
    });

    it('should throw InsufficientHoldingsForOrderError when holdings too low', () => {
      // Act & Assert
      expect(() => {
        service.validateSellOrder({
          account: mockAccount,
          instrument: mockInstrument,
          quantity: 50,
          availableQuantity: new Decimal(30),
        });
      }).toThrow(InsufficientHoldingsForOrderError);
    });

    it('should account for pending sell orders', () => {
      // Act & Assert
      expect(() => {
        service.validateSellOrder({
          account: mockAccount,
          instrument: mockInstrument,
          quantity: 50,
          availableQuantity: new Decimal(100),
          pendingSellQuantity: new Decimal(60), // Effective: 100 - 60 = 40
        });
      }).toThrow(InsufficientHoldingsForOrderError);
    });

    it('should pass when holdings exactly match quantity', () => {
      // Act & Assert
      expect(() => {
        service.validateSellOrder({
          account: mockAccount,
          instrument: mockInstrument,
          quantity: 50,
          availableQuantity: new Decimal(50),
        });
      }).not.toThrow();
    });

    it('should validate lot size for sell orders', () => {
      // Arrange
      const instrumentWithLotSize = {
        id: 'INST-001',
        name: 'Test',
        size: 10,
      } as any;

      // Act & Assert
      expect(() => {
        service.validateSellOrder({
          account: mockAccount,
          instrument: instrumentWithLotSize,
          quantity: 15, // Not divisible by 10
          availableQuantity: new Decimal(100),
        });
      }).toThrow(LotSizeViolationError);
    });

    it('should default pendingSellQuantity to 0', () => {
      // Act & Assert - should pass because pendingSellQuantity defaults to 0
      expect(() => {
        service.validateSellOrder({
          account: mockAccount,
          instrument: mockInstrument,
          quantity: 50,
          availableQuantity: new Decimal(50),
          // No pendingSellQuantity provided
        });
      }).not.toThrow();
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
    it('should calculate T+2 for Monday trade', () => {
      // Monday Jan 15, 2024
      const tradeDate = new Date('2024-01-15');
      const settlement = service.calculateSettlementDate(tradeDate);

      // Should be Wednesday Jan 17, 2024
      expect(settlement.getDay()).toBe(3); // Wednesday
      expect(settlement.getDate()).toBe(17);
    });

    it('should skip weekends for Friday trade', () => {
      // Friday Jan 19, 2024
      const tradeDate = new Date('2024-01-19');
      const settlement = service.calculateSettlementDate(tradeDate);

      // Should be Tuesday Jan 23, 2024 (skip Sat/Sun)
      expect(settlement.getDay()).toBe(2); // Tuesday
      expect(settlement.getDate()).toBe(23);
    });

    it('should skip weekends for Thursday trade', () => {
      // Thursday Jan 18, 2024
      const tradeDate = new Date('2024-01-18');
      const settlement = service.calculateSettlementDate(tradeDate);

      // Should be Monday Jan 22, 2024 (Fri + skip Sat/Sun)
      expect(settlement.getDay()).toBe(1); // Monday
      expect(settlement.getDate()).toBe(22);
    });

    it('should handle mid-week trades', () => {
      // Wednesday Jan 17, 2024
      const tradeDate = new Date('2024-01-17');
      const settlement = service.calculateSettlementDate(tradeDate);

      // Should be Friday Jan 19, 2024
      expect(settlement.getDay()).toBe(5); // Friday
      expect(settlement.getDate()).toBe(19);
    });
  });
});
