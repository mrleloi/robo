import { PlaceOrderHandler } from './place-order.handler';
import { PlaceOrderCommand } from './place-order.command';
import {
  AccountRepository,
  AccountHoldingRepository,
  AccountBalanceRepository,
  AccountMovementRepository,
  InstrumentRepository,
  PriceRepository,
} from '@persistence/repositories';
import { OrderValidationService } from '@core/domain/trading/services';
import {
  AccountNotFoundForOrderError,
  AccountAccessDeniedForOrderError,
  InstrumentNotFoundError,
  InstrumentNotTradeableError,
  InsufficientBalanceForOrderError,
  InsufficientHoldingsForOrderError,
  InvalidOrderQuantityError,
  InvalidOrderPriceError,
  PriceNotAvailableError,
} from '@core/domain/trading/errors';
import { OrderStatus, TradeSource, EntityStatus } from '@persistence/entities';
import { IdGeneratorPort } from '@core/application/shared/ports/id-generator.port';
import Decimal from 'decimal.js';
import { TEST_IPS } from '../../../../../../test/fixtures/test-credentials';

describe('PlaceOrderHandler', () => {
  let handler: PlaceOrderHandler;
  let accountRepository: jest.Mocked<AccountRepository>;
  let instrumentRepository: jest.Mocked<InstrumentRepository>;
  let priceRepository: jest.Mocked<PriceRepository>;
  let holdingRepository: jest.Mocked<AccountHoldingRepository>;
  let balanceRepository: jest.Mocked<AccountBalanceRepository>;
  let movementRepository: jest.Mocked<AccountMovementRepository>;
  let validationService: OrderValidationService;
  let idGenerator: jest.Mocked<IdGeneratorPort>;

  const mockAccount = {
    id: 'ACC-00000001',
    name: 'Test Account',
    status: EntityStatus.ACTIVE,
  };

  const mockInstrument = {
    id: 'INS-00000001',
    name: 'Test Stock',
    shortName: 'TST',
    currency: 'SGD',
    status: EntityStatus.ACTIVE,
    size: 100,
  };

  const mockLatestPrice = {
    id: 'PRC-00000001',
    instrumentId: 'INS-00000001',
    closingPrice: new Decimal(10),
  };

  const mockBalance = {
    id: 'BAL-00000001',
    accountId: 'ACC-00000001',
    currency: 'SGD',
    fAmount: new Decimal(100000),
  };

  const mockHolding = {
    id: 'HLD-00000001',
    accountId: 'ACC-00000001',
    instrumentId: 'INS-00000001',
    quantity: new Decimal(1000),
  };

  const mockCreatedMovement = {
    id: 'MOV-00000001',
    accountId: 'ACC-00000001',
    instrumentId: 'INS-00000001',
    transRefCode: 'ORD-1234567890-ABC123',
    transStatus: OrderStatus.NEW,
    transCode: 'BUY',
    transSubCode: 'LIMIT',
    quantity: new Decimal(100),
    fPrice: new Decimal(10),
    fAmount: new Decimal(1000),
    tradeSource: TradeSource.INTERNAL,
    lastBizDate: new Date(),
    dueDate: new Date(),
  };

  beforeEach(() => {
    accountRepository = {
      findById: jest.fn(),
      isOwnedByUser: jest.fn(),
    } as any;

    instrumentRepository = {
      findById: jest.fn(),
    } as any;

    priceRepository = {
      findLatestByInstrument: jest.fn(),
    } as any;

    holdingRepository = {
      findByAccountAndInstrument: jest.fn(),
    } as any;

    balanceRepository = {
      findByAccountAndCurrency: jest.fn(),
    } as any;

    movementRepository = {
      create: jest.fn(),
      findByAccountAndInstrument: jest.fn(),
    } as any;

    // Use real validation service for integration-like tests
    validationService = new OrderValidationService();

    idGenerator = {
      generate: jest.fn(),
      generateBatch: jest.fn(),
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

  describe('execute', () => {
    describe('successful order placement', () => {
      it('should place a buy order with limit price successfully', async () => {
        // Arrange
        const command = new PlaceOrderCommand(
          'ACC-00000001',
          'USR-00000001',
          'INS-00000001',
          'buy',
          'limit',
          100,
          new Decimal(10),
          'testuser',
          '192.168.1.1',
        );

        accountRepository.findById.mockResolvedValue(mockAccount as any);
        accountRepository.isOwnedByUser.mockResolvedValue(true);
        instrumentRepository.findById.mockResolvedValue(mockInstrument as any);
        balanceRepository.findByAccountAndCurrency.mockResolvedValue(
          mockBalance as any,
        );
        idGenerator.generate.mockResolvedValue('MOV-00000001');
        movementRepository.create.mockResolvedValue(mockCreatedMovement as any);

        // Act
        const result = await handler.execute(command);

        // Assert
        expect(result).toBeDefined();
        expect(result.orderId).toBe('MOV-00000001');
        expect(result.status).toBe(OrderStatus.NEW);
        expect(result.message).toContain('successfully');
      });

      it('should place a buy order with market price successfully', async () => {
        // Arrange
        const command = new PlaceOrderCommand(
          'ACC-00000001',
          'USR-00000001',
          'INS-00000001',
          'buy',
          'market',
          100,
          null,
          'testuser',
        );

        accountRepository.findById.mockResolvedValue(mockAccount as any);
        accountRepository.isOwnedByUser.mockResolvedValue(true);
        instrumentRepository.findById.mockResolvedValue(mockInstrument as any);
        priceRepository.findLatestByInstrument.mockResolvedValue(
          mockLatestPrice as any,
        );
        balanceRepository.findByAccountAndCurrency.mockResolvedValue(
          mockBalance as any,
        );
        idGenerator.generate.mockResolvedValue('MOV-00000001');
        movementRepository.create.mockResolvedValue(mockCreatedMovement as any);

        // Act
        const result = await handler.execute(command);

        // Assert
        expect(result).toBeDefined();
        expect(result.orderId).toBe('MOV-00000001');
        expect(priceRepository.findLatestByInstrument).toHaveBeenCalledWith(
          'INS-00000001',
        );
      });

      it('should place a sell order successfully', async () => {
        // Arrange
        const command = new PlaceOrderCommand(
          'ACC-00000001',
          'USR-00000001',
          'INS-00000001',
          'sell',
          'limit',
          100,
          new Decimal(10),
          'testuser',
        );

        const sellMovement = {
          ...mockCreatedMovement,
          transCode: 'SELL',
        };

        accountRepository.findById.mockResolvedValue(mockAccount as any);
        accountRepository.isOwnedByUser.mockResolvedValue(true);
        instrumentRepository.findById.mockResolvedValue(mockInstrument as any);
        holdingRepository.findByAccountAndInstrument.mockResolvedValue(
          mockHolding as any,
        );
        movementRepository.findByAccountAndInstrument.mockResolvedValue([]);
        idGenerator.generate.mockResolvedValue('MOV-00000001');
        movementRepository.create.mockResolvedValue(sellMovement as any);

        // Act
        const result = await handler.execute(command);

        // Assert
        expect(result).toBeDefined();
        expect(result.orderId).toBe('MOV-00000001');
        expect(result.message).toContain('Sell order placed successfully');
      });

      it('should set status to NEW for new orders', async () => {
        // Arrange
        const command = new PlaceOrderCommand(
          'ACC-00000001',
          'USR-00000001',
          'INS-00000001',
          'buy',
          'limit',
          100,
          new Decimal(10),
          'testuser',
        );

        accountRepository.findById.mockResolvedValue(mockAccount as any);
        accountRepository.isOwnedByUser.mockResolvedValue(true);
        instrumentRepository.findById.mockResolvedValue(mockInstrument as any);
        balanceRepository.findByAccountAndCurrency.mockResolvedValue(
          mockBalance as any,
        );
        idGenerator.generate.mockResolvedValue('MOV-00000001');
        movementRepository.create.mockResolvedValue(mockCreatedMovement as any);

        // Act
        const result = await handler.execute(command);

        // Assert
        expect(result.status).toBe(OrderStatus.NEW);
        expect(movementRepository.create).toHaveBeenCalledWith(
          expect.objectContaining({
            transStatus: OrderStatus.NEW,
          }),
        );
      });

      it('should calculate settlement date (T+2)', async () => {
        // Arrange
        const command = new PlaceOrderCommand(
          'ACC-00000001',
          'USR-00000001',
          'INS-00000001',
          'buy',
          'limit',
          100,
          new Decimal(10),
          'testuser',
        );

        accountRepository.findById.mockResolvedValue(mockAccount as any);
        accountRepository.isOwnedByUser.mockResolvedValue(true);
        instrumentRepository.findById.mockResolvedValue(mockInstrument as any);
        balanceRepository.findByAccountAndCurrency.mockResolvedValue(
          mockBalance as any,
        );
        idGenerator.generate.mockResolvedValue('MOV-00000001');
        movementRepository.create.mockResolvedValue(mockCreatedMovement as any);

        // Act
        const result = await handler.execute(command);

        // Assert
        expect(result.settlementDate).toBeDefined();
        expect(result.settlementDate instanceof Date).toBe(true);
        // Settlement should be after today
        expect(result.settlementDate.getTime()).toBeGreaterThan(
          new Date().getTime(),
        );
      });

      it('should pass correct data to movementRepository.create', async () => {
        // Arrange
        const command = new PlaceOrderCommand(
          'ACC-00000001',
          'USR-00000001',
          'INS-00000001',
          'buy',
          'limit',
          100,
          new Decimal(10),
          'testuser',
          TEST_IPS.DEFAULT,
        );

        accountRepository.findById.mockResolvedValue(mockAccount as any);
        accountRepository.isOwnedByUser.mockResolvedValue(true);
        instrumentRepository.findById.mockResolvedValue(mockInstrument as any);
        balanceRepository.findByAccountAndCurrency.mockResolvedValue(
          mockBalance as any,
        );
        idGenerator.generate.mockResolvedValue('MOV-00000001');
        movementRepository.create.mockResolvedValue(mockCreatedMovement as any);

        // Act
        await handler.execute(command);

        // Assert
        expect(movementRepository.create).toHaveBeenCalledWith(
          expect.objectContaining({
            id: 'MOV-00000001',
            tradeSource: TradeSource.INTERNAL,
            accountId: 'ACC-00000001',
            instrumentId: 'INS-00000001',
            fCurrency: 'SGD',
            bCurrency: 'SGD',
            transCode: 'BUY',
            transSubCode: 'LIMIT',
            quantity: new Decimal(100),
            fPrice: new Decimal(10),
            fAmount: new Decimal(1000),
            transStatus: OrderStatus.NEW,
            createdBy: 'testuser',
            createdIp: TEST_IPS.DEFAULT,
          }),
        );
      });
    });

    describe('account validation', () => {
      it('should throw AccountNotFoundForOrderError when account does not exist', async () => {
        // Arrange
        const command = new PlaceOrderCommand(
          'ACC-NONEXISTENT',
          'USR-00000001',
          'INS-00000001',
          'buy',
          'limit',
          100,
          new Decimal(10),
          'testuser',
        );

        accountRepository.findById.mockResolvedValue(null);
        accountRepository.isOwnedByUser.mockResolvedValue(false);

        // Act & Assert
        await expect(handler.execute(command)).rejects.toThrow(
          AccountNotFoundForOrderError,
        );
        expect(movementRepository.create).not.toHaveBeenCalled();
      });

      it('should throw AccountAccessDeniedForOrderError when user does not own account', async () => {
        // Arrange
        const command = new PlaceOrderCommand(
          'ACC-00000001',
          'USR-00000002',
          'INS-00000001',
          'buy',
          'limit',
          100,
          new Decimal(10),
          'testuser',
        );

        accountRepository.findById.mockResolvedValue(mockAccount as any);
        accountRepository.isOwnedByUser.mockResolvedValue(false);

        // Act & Assert
        await expect(handler.execute(command)).rejects.toThrow(
          AccountAccessDeniedForOrderError,
        );
        expect(movementRepository.create).not.toHaveBeenCalled();
      });

      it('should throw AccountAccessDeniedForOrderError when account is not active', async () => {
        // Arrange
        const command = new PlaceOrderCommand(
          'ACC-00000001',
          'USR-00000001',
          'INS-00000001',
          'buy',
          'limit',
          100,
          new Decimal(10),
          'testuser',
        );

        const inactiveAccount = {
          ...mockAccount,
          status: EntityStatus.INACTIVE,
        };

        accountRepository.findById.mockResolvedValue(inactiveAccount as any);
        accountRepository.isOwnedByUser.mockResolvedValue(true);

        // Act & Assert
        await expect(handler.execute(command)).rejects.toThrow(
          AccountAccessDeniedForOrderError,
        );
        expect(movementRepository.create).not.toHaveBeenCalled();
      });
    });

    describe('instrument validation', () => {
      it('should throw InstrumentNotFoundError when instrument does not exist', async () => {
        // Arrange
        const command = new PlaceOrderCommand(
          'ACC-00000001',
          'USR-00000001',
          'INS-NONEXISTENT',
          'buy',
          'limit',
          100,
          new Decimal(10),
          'testuser',
        );

        accountRepository.findById.mockResolvedValue(mockAccount as any);
        accountRepository.isOwnedByUser.mockResolvedValue(true);
        instrumentRepository.findById.mockResolvedValue(null);

        // Act & Assert
        await expect(handler.execute(command)).rejects.toThrow(
          InstrumentNotFoundError,
        );
        expect(movementRepository.create).not.toHaveBeenCalled();
      });

      it('should throw InstrumentNotTradeableError when instrument is not active', async () => {
        // Arrange
        const command = new PlaceOrderCommand(
          'ACC-00000001',
          'USR-00000001',
          'INS-00000001',
          'buy',
          'limit',
          100,
          new Decimal(10),
          'testuser',
        );

        const inactiveInstrument = {
          ...mockInstrument,
          status: EntityStatus.INACTIVE,
        };

        accountRepository.findById.mockResolvedValue(mockAccount as any);
        accountRepository.isOwnedByUser.mockResolvedValue(true);
        instrumentRepository.findById.mockResolvedValue(
          inactiveInstrument as any,
        );

        // Act & Assert
        await expect(handler.execute(command)).rejects.toThrow(
          InstrumentNotTradeableError,
        );
        expect(movementRepository.create).not.toHaveBeenCalled();
      });
    });

    describe('order parameter validation', () => {
      it('should throw InvalidOrderQuantityError for zero quantity', async () => {
        // Arrange
        const command = new PlaceOrderCommand(
          'ACC-00000001',
          'USR-00000001',
          'INS-00000001',
          'buy',
          'limit',
          0,
          new Decimal(10),
          'testuser',
        );

        accountRepository.findById.mockResolvedValue(mockAccount as any);
        accountRepository.isOwnedByUser.mockResolvedValue(true);
        instrumentRepository.findById.mockResolvedValue(mockInstrument as any);

        // Act & Assert
        await expect(handler.execute(command)).rejects.toThrow(
          InvalidOrderQuantityError,
        );
        expect(movementRepository.create).not.toHaveBeenCalled();
      });

      it('should throw InvalidOrderQuantityError for negative quantity', async () => {
        // Arrange
        const command = new PlaceOrderCommand(
          'ACC-00000001',
          'USR-00000001',
          'INS-00000001',
          'buy',
          'limit',
          -100,
          new Decimal(10),
          'testuser',
        );

        accountRepository.findById.mockResolvedValue(mockAccount as any);
        accountRepository.isOwnedByUser.mockResolvedValue(true);
        instrumentRepository.findById.mockResolvedValue(mockInstrument as any);

        // Act & Assert
        await expect(handler.execute(command)).rejects.toThrow(
          InvalidOrderQuantityError,
        );
      });

      it('should throw InvalidOrderQuantityError for non-integer quantity', async () => {
        // Arrange
        const command = new PlaceOrderCommand(
          'ACC-00000001',
          'USR-00000001',
          'INS-00000001',
          'buy',
          'limit',
          100.5,
          new Decimal(10),
          'testuser',
        );

        accountRepository.findById.mockResolvedValue(mockAccount as any);
        accountRepository.isOwnedByUser.mockResolvedValue(true);
        instrumentRepository.findById.mockResolvedValue(mockInstrument as any);

        // Act & Assert
        await expect(handler.execute(command)).rejects.toThrow(
          InvalidOrderQuantityError,
        );
      });

      it('should throw InvalidOrderPriceError for negative limit price', async () => {
        // Arrange
        const command = new PlaceOrderCommand(
          'ACC-00000001',
          'USR-00000001',
          'INS-00000001',
          'buy',
          'limit',
          100,
          new Decimal(-10),
          'testuser',
        );

        accountRepository.findById.mockResolvedValue(mockAccount as any);
        accountRepository.isOwnedByUser.mockResolvedValue(true);
        instrumentRepository.findById.mockResolvedValue(mockInstrument as any);

        // Act & Assert
        await expect(handler.execute(command)).rejects.toThrow(
          InvalidOrderPriceError,
        );
      });

      it('should throw InvalidOrderPriceError for zero limit price', async () => {
        // Arrange
        const command = new PlaceOrderCommand(
          'ACC-00000001',
          'USR-00000001',
          'INS-00000001',
          'buy',
          'limit',
          100,
          new Decimal(0),
          'testuser',
        );

        accountRepository.findById.mockResolvedValue(mockAccount as any);
        accountRepository.isOwnedByUser.mockResolvedValue(true);
        instrumentRepository.findById.mockResolvedValue(mockInstrument as any);

        // Act & Assert
        await expect(handler.execute(command)).rejects.toThrow(
          InvalidOrderPriceError,
        );
      });
    });

    describe('buy order validation', () => {
      it('should throw InsufficientBalanceForOrderError when balance is insufficient', async () => {
        // Arrange
        const command = new PlaceOrderCommand(
          'ACC-00000001',
          'USR-00000001',
          'INS-00000001',
          'buy',
          'limit',
          10000, // 10000 * 10 = 100000, but balance is only 100
          new Decimal(10),
          'testuser',
        );

        const lowBalance = {
          ...mockBalance,
          fAmount: new Decimal(100),
        };

        accountRepository.findById.mockResolvedValue(mockAccount as any);
        accountRepository.isOwnedByUser.mockResolvedValue(true);
        instrumentRepository.findById.mockResolvedValue(mockInstrument as any);
        balanceRepository.findByAccountAndCurrency.mockResolvedValue(
          lowBalance as any,
        );

        // Act & Assert
        await expect(handler.execute(command)).rejects.toThrow(
          InsufficientBalanceForOrderError,
        );
        expect(movementRepository.create).not.toHaveBeenCalled();
      });

      it('should throw InsufficientBalanceForOrderError when no balance exists', async () => {
        // Arrange
        const command = new PlaceOrderCommand(
          'ACC-00000001',
          'USR-00000001',
          'INS-00000001',
          'buy',
          'limit',
          100,
          new Decimal(10),
          'testuser',
        );

        accountRepository.findById.mockResolvedValue(mockAccount as any);
        accountRepository.isOwnedByUser.mockResolvedValue(true);
        instrumentRepository.findById.mockResolvedValue(mockInstrument as any);
        balanceRepository.findByAccountAndCurrency.mockResolvedValue(null);

        // Act & Assert
        await expect(handler.execute(command)).rejects.toThrow(
          InsufficientBalanceForOrderError,
        );
      });

      it('should throw PriceNotAvailableError for market order without price', async () => {
        // Arrange
        const command = new PlaceOrderCommand(
          'ACC-00000001',
          'USR-00000001',
          'INS-00000001',
          'buy',
          'market',
          100,
          null,
          'testuser',
        );

        accountRepository.findById.mockResolvedValue(mockAccount as any);
        accountRepository.isOwnedByUser.mockResolvedValue(true);
        instrumentRepository.findById.mockResolvedValue(mockInstrument as any);
        priceRepository.findLatestByInstrument.mockResolvedValue(null);

        // Act & Assert
        await expect(handler.execute(command)).rejects.toThrow(
          PriceNotAvailableError,
        );
        expect(movementRepository.create).not.toHaveBeenCalled();
      });
    });

    describe('sell order validation', () => {
      it('should throw InsufficientHoldingsForOrderError when holdings are insufficient', async () => {
        // Arrange
        const command = new PlaceOrderCommand(
          'ACC-00000001',
          'USR-00000001',
          'INS-00000001',
          'sell',
          'limit',
          5000, // More than available holdings
          new Decimal(10),
          'testuser',
        );

        const lowHolding = {
          ...mockHolding,
          quantity: new Decimal(100),
        };

        accountRepository.findById.mockResolvedValue(mockAccount as any);
        accountRepository.isOwnedByUser.mockResolvedValue(true);
        instrumentRepository.findById.mockResolvedValue(mockInstrument as any);
        holdingRepository.findByAccountAndInstrument.mockResolvedValue(
          lowHolding as any,
        );
        movementRepository.findByAccountAndInstrument.mockResolvedValue([]);

        // Act & Assert
        await expect(handler.execute(command)).rejects.toThrow(
          InsufficientHoldingsForOrderError,
        );
        expect(movementRepository.create).not.toHaveBeenCalled();
      });

      it('should throw InsufficientHoldingsForOrderError when no holdings exist', async () => {
        // Arrange
        const command = new PlaceOrderCommand(
          'ACC-00000001',
          'USR-00000001',
          'INS-00000001',
          'sell',
          'limit',
          100,
          new Decimal(10),
          'testuser',
        );

        accountRepository.findById.mockResolvedValue(mockAccount as any);
        accountRepository.isOwnedByUser.mockResolvedValue(true);
        instrumentRepository.findById.mockResolvedValue(mockInstrument as any);
        holdingRepository.findByAccountAndInstrument.mockResolvedValue(null);
        movementRepository.findByAccountAndInstrument.mockResolvedValue([]);

        // Act & Assert
        await expect(handler.execute(command)).rejects.toThrow(
          InsufficientHoldingsForOrderError,
        );
      });

      it('should account for pending sell orders when validating holdings', async () => {
        // Arrange
        const command = new PlaceOrderCommand(
          'ACC-00000001',
          'USR-00000001',
          'INS-00000001',
          'sell',
          'limit',
          600, // 600 requested, but only 1000 - 500 = 500 available
          new Decimal(10),
          'testuser',
        );

        const pendingOrders = [
          {
            id: 'MOV-00000002',
            transCode: 'sell',
            quantity: new Decimal(500),
          },
        ];

        accountRepository.findById.mockResolvedValue(mockAccount as any);
        accountRepository.isOwnedByUser.mockResolvedValue(true);
        instrumentRepository.findById.mockResolvedValue(mockInstrument as any);
        holdingRepository.findByAccountAndInstrument.mockResolvedValue(
          mockHolding as any,
        );
        movementRepository.findByAccountAndInstrument.mockResolvedValue(
          pendingOrders as any,
        );

        // Act & Assert
        await expect(handler.execute(command)).rejects.toThrow(
          InsufficientHoldingsForOrderError,
        );
      });

      it('should successfully sell when quantity is within effective available holdings', async () => {
        // Arrange
        const command = new PlaceOrderCommand(
          'ACC-00000001',
          'USR-00000001',
          'INS-00000001',
          'sell',
          'limit',
          400, // 400 requested, 1000 - 500 = 500 available
          new Decimal(10),
          'testuser',
        );

        const pendingOrders = [
          {
            id: 'MOV-00000002',
            transCode: 'sell',
            quantity: new Decimal(500),
          },
        ];

        const sellMovement = {
          ...mockCreatedMovement,
          transCode: 'SELL',
          quantity: new Decimal(400),
        };

        accountRepository.findById.mockResolvedValue(mockAccount as any);
        accountRepository.isOwnedByUser.mockResolvedValue(true);
        instrumentRepository.findById.mockResolvedValue(mockInstrument as any);
        holdingRepository.findByAccountAndInstrument.mockResolvedValue(
          mockHolding as any,
        );
        movementRepository.findByAccountAndInstrument.mockResolvedValue(
          pendingOrders as any,
        );
        idGenerator.generate.mockResolvedValue('MOV-00000001');
        movementRepository.create.mockResolvedValue(sellMovement as any);

        // Act
        const result = await handler.execute(command);

        // Assert
        expect(result).toBeDefined();
        expect(result.orderId).toBe('MOV-00000001');
      });
    });

    describe('trade source and ID generation', () => {
      it('should use INTERNAL trade source', async () => {
        // Arrange
        const command = new PlaceOrderCommand(
          'ACC-00000001',
          'USR-00000001',
          'INS-00000001',
          'buy',
          'limit',
          100,
          new Decimal(10),
          'testuser',
        );

        accountRepository.findById.mockResolvedValue(mockAccount as any);
        accountRepository.isOwnedByUser.mockResolvedValue(true);
        instrumentRepository.findById.mockResolvedValue(mockInstrument as any);
        balanceRepository.findByAccountAndCurrency.mockResolvedValue(
          mockBalance as any,
        );
        idGenerator.generate.mockResolvedValue('MOV-00000001');
        movementRepository.create.mockResolvedValue(mockCreatedMovement as any);

        // Act
        await handler.execute(command);

        // Assert
        expect(movementRepository.create).toHaveBeenCalledWith(
          expect.objectContaining({
            tradeSource: TradeSource.INTERNAL,
          }),
        );
      });

      it('should call idGenerator with ACCOUNT_MOVEMENT entity type', async () => {
        // Arrange
        const command = new PlaceOrderCommand(
          'ACC-00000001',
          'USR-00000001',
          'INS-00000001',
          'buy',
          'limit',
          100,
          new Decimal(10),
          'testuser',
        );

        accountRepository.findById.mockResolvedValue(mockAccount as any);
        accountRepository.isOwnedByUser.mockResolvedValue(true);
        instrumentRepository.findById.mockResolvedValue(mockInstrument as any);
        balanceRepository.findByAccountAndCurrency.mockResolvedValue(
          mockBalance as any,
        );
        idGenerator.generate.mockResolvedValue('MOV-00000001');
        movementRepository.create.mockResolvedValue(mockCreatedMovement as any);

        // Act
        await handler.execute(command);

        // Assert
        expect(idGenerator.generate).toHaveBeenCalledWith('AccountMovement');
      });
    });

    describe('order types', () => {
      it('should use limit price for limit orders', async () => {
        // Arrange
        const limitPrice = new Decimal(15);
        const command = new PlaceOrderCommand(
          'ACC-00000001',
          'USR-00000001',
          'INS-00000001',
          'buy',
          'limit',
          100,
          limitPrice,
          'testuser',
        );

        accountRepository.findById.mockResolvedValue(mockAccount as any);
        accountRepository.isOwnedByUser.mockResolvedValue(true);
        instrumentRepository.findById.mockResolvedValue(mockInstrument as any);
        balanceRepository.findByAccountAndCurrency.mockResolvedValue(
          mockBalance as any,
        );
        idGenerator.generate.mockResolvedValue('MOV-00000001');
        movementRepository.create.mockResolvedValue(mockCreatedMovement as any);

        // Act
        await handler.execute(command);

        // Assert
        expect(movementRepository.create).toHaveBeenCalledWith(
          expect.objectContaining({
            fPrice: limitPrice,
            fAmount: limitPrice.mul(100),
          }),
        );
        // Should not call price repository for limit orders
        expect(priceRepository.findLatestByInstrument).not.toHaveBeenCalled();
      });

      it('should use closing price for market orders', async () => {
        // Arrange
        const command = new PlaceOrderCommand(
          'ACC-00000001',
          'USR-00000001',
          'INS-00000001',
          'buy',
          'market',
          100,
          null,
          'testuser',
        );

        accountRepository.findById.mockResolvedValue(mockAccount as any);
        accountRepository.isOwnedByUser.mockResolvedValue(true);
        instrumentRepository.findById.mockResolvedValue(mockInstrument as any);
        priceRepository.findLatestByInstrument.mockResolvedValue(
          mockLatestPrice as any,
        );
        balanceRepository.findByAccountAndCurrency.mockResolvedValue(
          mockBalance as any,
        );
        idGenerator.generate.mockResolvedValue('MOV-00000001');
        movementRepository.create.mockResolvedValue(mockCreatedMovement as any);

        // Act
        await handler.execute(command);

        // Assert
        expect(movementRepository.create).toHaveBeenCalledWith(
          expect.objectContaining({
            fPrice: mockLatestPrice.closingPrice,
            fAmount: mockLatestPrice.closingPrice.mul(100),
          }),
        );
      });
    });
  });
});
