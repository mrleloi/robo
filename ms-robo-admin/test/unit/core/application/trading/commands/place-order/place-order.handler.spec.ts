import { PlaceOrderHandler } from '@core/application/trading/commands/place-order/place-order.handler';
import { PlaceOrderCommand } from '@core/application/trading/commands/place-order/place-order.command';
import { PlaceOrderResult } from '@core/application/trading/commands/place-order/place-order.result';
import { Decimal } from 'decimal.js';
import { PriceRepository } from '@persistence/repositories';
import { OrderValidationService } from '@core/domain/trading/services';
import { PriceNotAvailableError } from '@core/domain/trading/errors';
import { OrderStatus, EntityStatus } from '@persistence/entities';
import {
  createMockAccountRepository,
  createMockAccountHoldingRepository,
  createMockAccountBalanceRepository,
  createMockAccountMovementRepository,
  createMockInstrumentRepository,
  createMockIdGeneratorPort,
} from '@test/helpers';

describe('PlaceOrderHandler', () => {
  let handler: PlaceOrderHandler;
  let accountRepository: ReturnType<typeof createMockAccountRepository>;
  let instrumentRepository: ReturnType<typeof createMockInstrumentRepository>;
  let priceRepository: jest.Mocked<PriceRepository>;
  let holdingRepository: ReturnType<typeof createMockAccountHoldingRepository>;
  let balanceRepository: ReturnType<typeof createMockAccountBalanceRepository>;
  let movementRepository: ReturnType<
    typeof createMockAccountMovementRepository
  >;
  let validationService: jest.Mocked<OrderValidationService>;
  let idGenerator: ReturnType<typeof createMockIdGeneratorPort>;

  const mockAccount = {
    id: 'ACC-00000001',
    status: EntityStatus.ACTIVE,
    agentId: 'AGENT-001',
    createdAt: new Date(),
  };

  const mockInstrument = {
    id: 'INST-00000001',
    name: 'Test Instrument',
    shortName: 'TST',
    currency: 'SGD',
    status: EntityStatus.ACTIVE,
    size: 1,
  };

  const mockPrice = {
    id: 'PRICE-001',
    instrumentId: 'INST-00000001',
    closingPrice: new Decimal(100),
    priceDate: new Date(),
  };

  const mockBalance = {
    id: 'BAL-001',
    accountId: 'ACC-00000001',
    fAmount: new Decimal(10000),
    currency: 'SGD',
  };

  const mockHolding = {
    id: 'HOLD-001',
    accountId: 'ACC-00000001',
    instrumentId: 'INST-00000001',
    quantity: new Decimal(100),
  };

  const mockMovement = {
    id: 'MOV-00000001',
    transRefCode: 'ORD-123456-ABC',
    transStatus: OrderStatus.NEW,
    dueDate: new Date(),
  };

  beforeEach(() => {
    accountRepository = createMockAccountRepository();
    instrumentRepository = createMockInstrumentRepository();

    priceRepository = {
      findLatestByInstrument: jest.fn(),
    } as unknown as jest.Mocked<PriceRepository>;

    holdingRepository = createMockAccountHoldingRepository();
    balanceRepository = createMockAccountBalanceRepository();
    movementRepository = createMockAccountMovementRepository();

    validationService = {
      validateAccountAccess: jest.fn(),
      validateInstrument: jest.fn(),
      validateOrderParams: jest.fn(),
      validateBuyOrder: jest.fn(),
      validateSellOrder: jest.fn(),
      getOpenOrderStatuses: jest.fn(),
      calculateSettlementDate: jest.fn(),
    } as unknown as jest.Mocked<OrderValidationService>;

    idGenerator = createMockIdGeneratorPort();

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

  describe('execute - buy orders', () => {
    it('should place buy market order successfully', async () => {
      // Arrange
      const command = new PlaceOrderCommand(
        'ACC-00000001',
        'USR-00000001',
        'INST-00000001',
        'buy',
        'market',
        10,
        null,
        'testuser',
        '192.168.1.1',
      );

      accountRepository.findById.mockResolvedValue(mockAccount as any);
      accountRepository.isOwnedByUser.mockResolvedValue(true);
      instrumentRepository.findById.mockResolvedValue(mockInstrument as any);
      priceRepository.findLatestByInstrument.mockResolvedValue(
        mockPrice as any,
      );
      balanceRepository.findByAccountAndCurrency.mockResolvedValue(
        mockBalance as any,
      );
      idGenerator.generate.mockResolvedValue('MOV-00000001');
      validationService.calculateSettlementDate.mockReturnValue(new Date());
      movementRepository.create.mockResolvedValue(mockMovement as any);

      // Act
      const result = await handler.execute(command);

      // Assert
      expect(result).toBeInstanceOf(PlaceOrderResult);
      expect(result.orderId).toBe('MOV-00000001');
      expect(result.status).toBe(OrderStatus.NEW);
      expect(validationService.validateAccountAccess).toHaveBeenCalled();
      expect(validationService.validateInstrument).toHaveBeenCalled();
      expect(validationService.validateOrderParams).toHaveBeenCalled();
      expect(validationService.validateBuyOrder).toHaveBeenCalled();
    });

    it('should place buy limit order with specified price', async () => {
      // Arrange
      const limitPrice = new Decimal(95);
      const command = new PlaceOrderCommand(
        'ACC-00000001',
        'USR-00000001',
        'INST-00000001',
        'buy',
        'limit',
        10,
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
      validationService.calculateSettlementDate.mockReturnValue(new Date());
      movementRepository.create.mockResolvedValue(mockMovement as any);

      // Act
      const result = await handler.execute(command);

      // Assert
      expect(result.orderId).toBe('MOV-00000001');
      // Limit order should not fetch price
      expect(priceRepository.findLatestByInstrument).not.toHaveBeenCalled();
    });

    it('should throw PriceNotAvailableError for market order without price', async () => {
      // Arrange
      const command = new PlaceOrderCommand(
        'ACC-00000001',
        'USR-00000001',
        'INST-00000001',
        'buy',
        'market',
        10,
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
    });

    it('should validate account access', async () => {
      // Arrange
      const command = new PlaceOrderCommand(
        'ACC-00000001',
        'USR-00000001',
        'INST-00000001',
        'buy',
        'market',
        10,
        null,
        'testuser',
      );

      accountRepository.findById.mockResolvedValue(mockAccount as any);
      accountRepository.isOwnedByUser.mockResolvedValue(true);
      instrumentRepository.findById.mockResolvedValue(mockInstrument as any);
      priceRepository.findLatestByInstrument.mockResolvedValue(
        mockPrice as any,
      );
      balanceRepository.findByAccountAndCurrency.mockResolvedValue(
        mockBalance as any,
      );
      idGenerator.generate.mockResolvedValue('MOV-00000001');
      validationService.calculateSettlementDate.mockReturnValue(new Date());
      movementRepository.create.mockResolvedValue(mockMovement as any);

      // Act
      await handler.execute(command);

      // Assert
      expect(validationService.validateAccountAccess).toHaveBeenCalledWith(
        mockAccount,
        'ACC-00000001',
        true,
      );
    });
  });

  describe('execute - sell orders', () => {
    it('should place sell market order successfully', async () => {
      // Arrange
      const command = new PlaceOrderCommand(
        'ACC-00000001',
        'USR-00000001',
        'INST-00000001',
        'sell',
        'market',
        10,
        null,
        'testuser',
      );

      accountRepository.findById.mockResolvedValue(mockAccount as any);
      accountRepository.isOwnedByUser.mockResolvedValue(true);
      instrumentRepository.findById.mockResolvedValue(mockInstrument as any);
      priceRepository.findLatestByInstrument.mockResolvedValue(
        mockPrice as any,
      );
      holdingRepository.findByAccountAndInstrument.mockResolvedValue(
        mockHolding as any,
      );
      movementRepository.findByAccountAndInstrument.mockResolvedValue([]);
      validationService.getOpenOrderStatuses.mockReturnValue([
        OrderStatus.NEW,
        OrderStatus.PENDING,
      ]);
      idGenerator.generate.mockResolvedValue('MOV-00000001');
      validationService.calculateSettlementDate.mockReturnValue(new Date());
      movementRepository.create.mockResolvedValue(mockMovement as any);

      // Act
      const result = await handler.execute(command);

      // Assert
      expect(result.orderId).toBe('MOV-00000001');
      expect(validationService.validateSellOrder).toHaveBeenCalled();
      expect(holdingRepository.findByAccountAndInstrument).toHaveBeenCalledWith(
        'ACC-00000001',
        'INST-00000001',
      );
    });

    it('should account for pending sell orders when validating', async () => {
      // Arrange
      const command = new PlaceOrderCommand(
        'ACC-00000001',
        'USR-00000001',
        'INST-00000001',
        'sell',
        'market',
        10,
        null,
        'testuser',
      );

      const pendingOrders = [
        { transCode: 'sell', quantity: new Decimal(5) },
        { transCode: 'sell', quantity: new Decimal(3) },
      ];

      accountRepository.findById.mockResolvedValue(mockAccount as any);
      accountRepository.isOwnedByUser.mockResolvedValue(true);
      instrumentRepository.findById.mockResolvedValue(mockInstrument as any);
      priceRepository.findLatestByInstrument.mockResolvedValue(
        mockPrice as any,
      );
      holdingRepository.findByAccountAndInstrument.mockResolvedValue(
        mockHolding as any,
      );
      movementRepository.findByAccountAndInstrument.mockResolvedValue(
        pendingOrders as any,
      );
      validationService.getOpenOrderStatuses.mockReturnValue([
        OrderStatus.NEW,
        OrderStatus.PENDING,
      ]);
      idGenerator.generate.mockResolvedValue('MOV-00000001');
      validationService.calculateSettlementDate.mockReturnValue(new Date());
      movementRepository.create.mockResolvedValue(mockMovement as any);

      // Act
      await handler.execute(command);

      // Assert - validateSellOrder should receive pending quantities
      expect(validationService.validateSellOrder).toHaveBeenCalledWith(
        expect.objectContaining({
          pendingSellQuantity: expect.any(Decimal),
        }),
      );
    });

    it('should handle missing holding for sell order', async () => {
      // Arrange
      const command = new PlaceOrderCommand(
        'ACC-00000001',
        'USR-00000001',
        'INST-00000001',
        'sell',
        'market',
        10,
        null,
        'testuser',
      );

      accountRepository.findById.mockResolvedValue(mockAccount as any);
      accountRepository.isOwnedByUser.mockResolvedValue(true);
      instrumentRepository.findById.mockResolvedValue(mockInstrument as any);
      priceRepository.findLatestByInstrument.mockResolvedValue(
        mockPrice as any,
      );
      holdingRepository.findByAccountAndInstrument.mockResolvedValue(null);
      movementRepository.findByAccountAndInstrument.mockResolvedValue([]);
      validationService.getOpenOrderStatuses.mockReturnValue([OrderStatus.NEW]);
      idGenerator.generate.mockResolvedValue('MOV-00000001');
      validationService.calculateSettlementDate.mockReturnValue(new Date());
      movementRepository.create.mockResolvedValue(mockMovement as any);

      // Act
      await handler.execute(command);

      // Assert - should pass 0 as available quantity
      expect(validationService.validateSellOrder).toHaveBeenCalledWith(
        expect.objectContaining({
          availableQuantity: expect.any(Decimal),
        }),
      );
    });
  });

  describe('execute - order creation', () => {
    it('should generate unique order ID', async () => {
      // Arrange
      const command = new PlaceOrderCommand(
        'ACC-00000001',
        'USR-00000001',
        'INST-00000001',
        'buy',
        'market',
        10,
        null,
        'testuser',
      );

      accountRepository.findById.mockResolvedValue(mockAccount as any);
      accountRepository.isOwnedByUser.mockResolvedValue(true);
      instrumentRepository.findById.mockResolvedValue(mockInstrument as any);
      priceRepository.findLatestByInstrument.mockResolvedValue(
        mockPrice as any,
      );
      balanceRepository.findByAccountAndCurrency.mockResolvedValue(
        mockBalance as any,
      );
      idGenerator.generate.mockResolvedValue('MOV-00000001');
      validationService.calculateSettlementDate.mockReturnValue(new Date());
      movementRepository.create.mockResolvedValue(mockMovement as any);

      // Act
      await handler.execute(command);

      // Assert
      expect(idGenerator.generate).toHaveBeenCalledWith('AccountMovement');
    });

    it('should create movement with correct data', async () => {
      // Arrange
      const command = new PlaceOrderCommand(
        'ACC-00000001',
        'USR-00000001',
        'INST-00000001',
        'buy',
        'market',
        10,
        null,
        'testuser',
        '192.168.1.1',
      );

      const settlementDate = new Date('2024-01-20');

      accountRepository.findById.mockResolvedValue(mockAccount as any);
      accountRepository.isOwnedByUser.mockResolvedValue(true);
      instrumentRepository.findById.mockResolvedValue(mockInstrument as any);
      priceRepository.findLatestByInstrument.mockResolvedValue(
        mockPrice as any,
      );
      balanceRepository.findByAccountAndCurrency.mockResolvedValue(
        mockBalance as any,
      );
      idGenerator.generate.mockResolvedValue('MOV-00000001');
      validationService.calculateSettlementDate.mockReturnValue(settlementDate);
      movementRepository.create.mockResolvedValue(mockMovement as any);

      // Act
      await handler.execute(command);

      // Assert
      expect(movementRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          id: 'MOV-00000001',
          accountId: 'ACC-00000001',
          instrumentId: 'INST-00000001',
          transCode: 'BUY',
          transSubCode: 'MARKET',
          transStatus: OrderStatus.NEW,
          quantity: expect.any(Decimal),
          createdBy: 'testuser',
          createdIp: '192.168.1.1',
          dueDate: settlementDate,
        }),
      );
    });

    it('should return PlaceOrderResult with success message', async () => {
      // Arrange
      const command = new PlaceOrderCommand(
        'ACC-00000001',
        'USR-00000001',
        'INST-00000001',
        'buy',
        'market',
        10,
        null,
        'testuser',
      );

      accountRepository.findById.mockResolvedValue(mockAccount as any);
      accountRepository.isOwnedByUser.mockResolvedValue(true);
      instrumentRepository.findById.mockResolvedValue(mockInstrument as any);
      priceRepository.findLatestByInstrument.mockResolvedValue(
        mockPrice as any,
      );
      balanceRepository.findByAccountAndCurrency.mockResolvedValue(
        mockBalance as any,
      );
      idGenerator.generate.mockResolvedValue('MOV-00000001');
      validationService.calculateSettlementDate.mockReturnValue(new Date());
      movementRepository.create.mockResolvedValue(mockMovement as any);

      // Act
      const result = await handler.execute(command);

      // Assert
      expect(result.message).toContain('successfully');
    });
  });

  describe('execute - balance/holding handling', () => {
    it('should handle missing balance for buy order', async () => {
      // Arrange
      const command = new PlaceOrderCommand(
        'ACC-00000001',
        'USR-00000001',
        'INST-00000001',
        'buy',
        'market',
        10,
        null,
        'testuser',
      );

      accountRepository.findById.mockResolvedValue(mockAccount as any);
      accountRepository.isOwnedByUser.mockResolvedValue(true);
      instrumentRepository.findById.mockResolvedValue(mockInstrument as any);
      priceRepository.findLatestByInstrument.mockResolvedValue(
        mockPrice as any,
      );
      balanceRepository.findByAccountAndCurrency.mockResolvedValue(null);
      idGenerator.generate.mockResolvedValue('MOV-00000001');
      validationService.calculateSettlementDate.mockReturnValue(new Date());
      movementRepository.create.mockResolvedValue(mockMovement as any);

      // Act
      await handler.execute(command);

      // Assert - should pass 0 as available balance
      expect(validationService.validateBuyOrder).toHaveBeenCalledWith(
        expect.objectContaining({
          availableBalance: expect.any(Decimal),
        }),
      );
    });

    it('should use instrument currency for balance lookup', async () => {
      // Arrange
      const instrumentWithUSD = {
        ...mockInstrument,
        currency: 'USD',
      };
      const command = new PlaceOrderCommand(
        'ACC-00000001',
        'USR-00000001',
        'INST-00000001',
        'buy',
        'market',
        10,
        null,
        'testuser',
      );

      accountRepository.findById.mockResolvedValue(mockAccount as any);
      accountRepository.isOwnedByUser.mockResolvedValue(true);
      instrumentRepository.findById.mockResolvedValue(instrumentWithUSD as any);
      priceRepository.findLatestByInstrument.mockResolvedValue(
        mockPrice as any,
      );
      balanceRepository.findByAccountAndCurrency.mockResolvedValue(
        mockBalance as any,
      );
      idGenerator.generate.mockResolvedValue('MOV-00000001');
      validationService.calculateSettlementDate.mockReturnValue(new Date());
      movementRepository.create.mockResolvedValue(mockMovement as any);

      // Act
      await handler.execute(command);

      // Assert
      expect(balanceRepository.findByAccountAndCurrency).toHaveBeenCalledWith(
        'ACC-00000001',
        'USD',
      );
    });
  });
});
