import { PlaceOrderHandler } from '@core/application/trading/commands/place-order/place-order.handler';
import { PlaceOrderCommand } from '@core/application/trading/commands/place-order/place-order.command';
import { OrderStatus, EntityStatus } from '@persistence/entities';
import { OrderValidationService } from '@core/domain/trading/services';
import {
  AccountNotFoundForOrderError,
  AccountAccessDeniedForOrderError,
  InstrumentNotFoundError,
  PriceNotAvailableError,
  InsufficientBalanceForOrderError,
  InsufficientHoldingsForOrderError,
} from '@core/domain/trading/errors';
import Decimal from 'decimal.js';
import { TEST_IP } from '../../utils/test-builder';

describe('PlaceOrderHandler', () => {
  let handler: PlaceOrderHandler;
  let accountRepository: any;
  let instrumentRepository: any;
  let priceRepository: any;
  let holdingRepository: any;
  let balanceRepository: any;
  let movementRepository: any;
  let validationService: OrderValidationService;
  let idGenerator: any;

  const mockAccount = {
    id: 'ACC-00000001',
    status: EntityStatus.ACTIVE,
  };

  const mockInstrument = {
    id: 'INS-001',
    name: 'Apple Inc.',
    shortName: 'AAPL',
    currency: 'USD',
    status: EntityStatus.ACTIVE,
    size: null,
  };

  const mockPrice = {
    instrumentId: 'INS-001',
    closingPrice: new Decimal(150),
    date: new Date('2025-01-15'),
  };

  const mockBalance = {
    accountId: 'ACC-00000001',
    currency: 'USD',
    fAmount: new Decimal(50000),
  };

  const mockHolding = {
    accountId: 'ACC-00000001',
    instrumentId: 'INS-001',
    quantity: new Decimal(100),
  };

  const mockMovement = {
    id: 'MOV-00000001',
    transRefCode: 'ORD-123-ABC',
    transStatus: OrderStatus.NEW,
    dueDate: new Date('2025-01-17'),
  };

  beforeEach(() => {
    accountRepository = {
      findById: jest.fn(),
      isOwnedByUser: jest.fn(),
    };

    instrumentRepository = {
      findById: jest.fn(),
    };

    priceRepository = {
      findLatestByInstrument: jest.fn(),
    };

    holdingRepository = {
      findByAccountAndInstrument: jest.fn(),
    };

    balanceRepository = {
      findByAccountAndCurrency: jest.fn(),
    };

    movementRepository = {
      findByAccountAndInstrument: jest.fn(),
      create: jest.fn(),
    };

    validationService = new OrderValidationService();

    idGenerator = {
      generate: jest.fn(),
    };

    handler = new PlaceOrderHandler(
      accountRepository,
      instrumentRepository,
      priceRepository,
      holdingRepository,
      balanceRepository,
      movementRepository,
      validationService,
      idGenerator,
    );
  });

  describe('execute - Buy Orders', () => {
    it('should place a limit buy order successfully', async () => {
      const command = new PlaceOrderCommand(
        'ACC-00000001',
        'user-123',
        'INS-001',
        'buy',
        'limit',
        100,
        new Decimal(150),
        'user-123',
        TEST_IP,
      );

      accountRepository.findById.mockResolvedValue(mockAccount);
      accountRepository.isOwnedByUser.mockResolvedValue(true);
      instrumentRepository.findById.mockResolvedValue(mockInstrument);
      balanceRepository.findByAccountAndCurrency.mockResolvedValue(mockBalance);
      idGenerator.generate.mockResolvedValue('MOV-00000001');
      movementRepository.create.mockResolvedValue(mockMovement);

      const result = await handler.execute(command);

      expect(result.orderId).toBe('MOV-00000001');
      expect(result.status).toBe(OrderStatus.NEW);
      expect(result.message).toContain('Buy order placed successfully');
      expect(movementRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          accountId: 'ACC-00000001',
          instrumentId: 'INS-001',
          transCode: 'BUY',
          transSubCode: 'LIMIT',
          quantity: new Decimal(100),
        }),
      );
    });

    it('should place a market buy order using latest price', async () => {
      const command = new PlaceOrderCommand(
        'ACC-00000001',
        'user-123',
        'INS-001',
        'buy',
        'market',
        50,
        null,
        'user-123',
      );

      accountRepository.findById.mockResolvedValue(mockAccount);
      accountRepository.isOwnedByUser.mockResolvedValue(true);
      instrumentRepository.findById.mockResolvedValue(mockInstrument);
      priceRepository.findLatestByInstrument.mockResolvedValue(mockPrice);
      balanceRepository.findByAccountAndCurrency.mockResolvedValue(mockBalance);
      idGenerator.generate.mockResolvedValue('MOV-00000002');
      movementRepository.create.mockResolvedValue({
        ...mockMovement,
        id: 'MOV-00000002',
      });

      const result = await handler.execute(command);

      expect(result.orderId).toBe('MOV-00000002');
      expect(priceRepository.findLatestByInstrument).toHaveBeenCalledWith(
        'INS-001',
      );
    });

    it('should throw error when price not available for market order', async () => {
      const command = new PlaceOrderCommand(
        'ACC-00000001',
        'user-123',
        'INS-001',
        'buy',
        'market',
        50,
        null,
        'user-123',
      );

      accountRepository.findById.mockResolvedValue(mockAccount);
      accountRepository.isOwnedByUser.mockResolvedValue(true);
      instrumentRepository.findById.mockResolvedValue(mockInstrument);
      priceRepository.findLatestByInstrument.mockResolvedValue(null);

      await expect(handler.execute(command)).rejects.toThrow(
        PriceNotAvailableError,
      );
    });

    it('should throw error when balance is insufficient', async () => {
      const command = new PlaceOrderCommand(
        'ACC-00000001',
        'user-123',
        'INS-001',
        'buy',
        'limit',
        1000, // Need 150,000 but only have 50,000
        new Decimal(150),
        'user-123',
      );

      accountRepository.findById.mockResolvedValue(mockAccount);
      accountRepository.isOwnedByUser.mockResolvedValue(true);
      instrumentRepository.findById.mockResolvedValue(mockInstrument);
      balanceRepository.findByAccountAndCurrency.mockResolvedValue(mockBalance);

      await expect(handler.execute(command)).rejects.toThrow(
        InsufficientBalanceForOrderError,
      );
    });
  });

  describe('execute - Sell Orders', () => {
    it('should place a sell order successfully', async () => {
      const command = new PlaceOrderCommand(
        'ACC-00000001',
        'user-123',
        'INS-001',
        'sell',
        'limit',
        50,
        new Decimal(150),
        'user-123',
      );

      accountRepository.findById.mockResolvedValue(mockAccount);
      accountRepository.isOwnedByUser.mockResolvedValue(true);
      instrumentRepository.findById.mockResolvedValue(mockInstrument);
      holdingRepository.findByAccountAndInstrument.mockResolvedValue(
        mockHolding,
      );
      movementRepository.findByAccountAndInstrument.mockResolvedValue([]);
      idGenerator.generate.mockResolvedValue('MOV-00000003');
      movementRepository.create.mockResolvedValue({
        ...mockMovement,
        id: 'MOV-00000003',
        transCode: 'SELL',
      });

      const result = await handler.execute(command);

      expect(result.orderId).toBe('MOV-00000003');
      expect(movementRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          transCode: 'SELL',
        }),
      );
    });

    it('should throw error when holdings are insufficient', async () => {
      const command = new PlaceOrderCommand(
        'ACC-00000001',
        'user-123',
        'INS-001',
        'sell',
        'limit',
        200, // Only have 100
        new Decimal(150),
        'user-123',
      );

      accountRepository.findById.mockResolvedValue(mockAccount);
      accountRepository.isOwnedByUser.mockResolvedValue(true);
      instrumentRepository.findById.mockResolvedValue(mockInstrument);
      holdingRepository.findByAccountAndInstrument.mockResolvedValue(
        mockHolding,
      );
      movementRepository.findByAccountAndInstrument.mockResolvedValue([]);

      await expect(handler.execute(command)).rejects.toThrow(
        InsufficientHoldingsForOrderError,
      );
    });

    it('should account for pending sell orders', async () => {
      const command = new PlaceOrderCommand(
        'ACC-00000001',
        'user-123',
        'INS-001',
        'sell',
        'limit',
        80, // Have 100 but 30 pending = 70 effective
        new Decimal(150),
        'user-123',
      );

      const pendingOrders = [{ transCode: 'sell', quantity: new Decimal(30) }];

      accountRepository.findById.mockResolvedValue(mockAccount);
      accountRepository.isOwnedByUser.mockResolvedValue(true);
      instrumentRepository.findById.mockResolvedValue(mockInstrument);
      holdingRepository.findByAccountAndInstrument.mockResolvedValue(
        mockHolding,
      );
      movementRepository.findByAccountAndInstrument.mockResolvedValue(
        pendingOrders,
      );

      await expect(handler.execute(command)).rejects.toThrow(
        InsufficientHoldingsForOrderError,
      );
    });
  });

  describe('execute - Validation', () => {
    it('should throw error when account not found', async () => {
      const command = new PlaceOrderCommand(
        'ACC-NONEXISTENT',
        'user-123',
        'INS-001',
        'buy',
        'limit',
        100,
        new Decimal(150),
        'user-123',
      );

      accountRepository.findById.mockResolvedValue(null);
      accountRepository.isOwnedByUser.mockResolvedValue(false);

      await expect(handler.execute(command)).rejects.toThrow(
        AccountNotFoundForOrderError,
      );
    });

    it('should throw error when user does not have access to account', async () => {
      const command = new PlaceOrderCommand(
        'ACC-00000001',
        'other-user',
        'INS-001',
        'buy',
        'limit',
        100,
        new Decimal(150),
        'other-user',
      );

      accountRepository.findById.mockResolvedValue(mockAccount);
      accountRepository.isOwnedByUser.mockResolvedValue(false);

      await expect(handler.execute(command)).rejects.toThrow(
        AccountAccessDeniedForOrderError,
      );
    });

    it('should throw error when instrument not found', async () => {
      const command = new PlaceOrderCommand(
        'ACC-00000001',
        'user-123',
        'INS-NONEXISTENT',
        'buy',
        'limit',
        100,
        new Decimal(150),
        'user-123',
      );

      accountRepository.findById.mockResolvedValue(mockAccount);
      accountRepository.isOwnedByUser.mockResolvedValue(true);
      instrumentRepository.findById.mockResolvedValue(null);

      await expect(handler.execute(command)).rejects.toThrow(
        InstrumentNotFoundError,
      );
    });

    it('should handle zero balance', async () => {
      const command = new PlaceOrderCommand(
        'ACC-00000001',
        'user-123',
        'INS-001',
        'buy',
        'limit',
        100,
        new Decimal(150),
        'user-123',
      );

      accountRepository.findById.mockResolvedValue(mockAccount);
      accountRepository.isOwnedByUser.mockResolvedValue(true);
      instrumentRepository.findById.mockResolvedValue(mockInstrument);
      balanceRepository.findByAccountAndCurrency.mockResolvedValue(null);

      await expect(handler.execute(command)).rejects.toThrow(
        InsufficientBalanceForOrderError,
      );
    });

    it('should handle zero holdings', async () => {
      const command = new PlaceOrderCommand(
        'ACC-00000001',
        'user-123',
        'INS-001',
        'sell',
        'limit',
        50,
        new Decimal(150),
        'user-123',
      );

      accountRepository.findById.mockResolvedValue(mockAccount);
      accountRepository.isOwnedByUser.mockResolvedValue(true);
      instrumentRepository.findById.mockResolvedValue(mockInstrument);
      holdingRepository.findByAccountAndInstrument.mockResolvedValue(null);
      movementRepository.findByAccountAndInstrument.mockResolvedValue([]);

      await expect(handler.execute(command)).rejects.toThrow(
        InsufficientHoldingsForOrderError,
      );
    });
  });
});
