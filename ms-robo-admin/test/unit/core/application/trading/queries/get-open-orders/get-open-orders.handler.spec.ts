import { GetOpenOrdersHandler } from '@core/application/trading/queries/get-open-orders/get-open-orders.handler';
import { GetOpenOrdersQuery } from '@core/application/trading/queries/get-open-orders/get-open-orders.query';
import { OrderStatus } from '@persistence/entities';
import {
  createMockAccountRepository,
  createMockAccountMovementRepository,
} from '@test/helpers';
import { Decimal } from 'decimal.js';

describe('GetOpenOrdersHandler', () => {
  let handler: GetOpenOrdersHandler;
  let accountRepository: ReturnType<typeof createMockAccountRepository>;
  let movementRepository: ReturnType<
    typeof createMockAccountMovementRepository
  >;

  const mockAccounts = [
    { id: 'ACC-00000001', name: 'Account 1', userId: 'USR-00000001' },
    { id: 'ACC-00000002', name: 'Account 2', userId: 'USR-00000001' },
  ];

  const mockOpenOrders = [
    {
      id: 'ORD-00000001',
      transRefCode: 'TRX-12345',
      accountId: 'ACC-00000001',
      instrumentId: 'INS-00000001',
      instrument: { name: 'Apple Inc.', shortName: 'AAPL' },
      transCode: 'BUY',
      transSubCode: 'LIMIT',
      quantity: new Decimal(100),
      fPrice: new Decimal(150),
      fAmount: new Decimal(15000),
      fCurrency: 'USD',
      transStatus: OrderStatus.PENDING,
      lastBizDate: new Date('2024-01-16'),
      dueDate: new Date('2024-01-18'),
    },
    {
      id: 'ORD-00000002',
      transRefCode: 'TRX-12346',
      accountId: 'ACC-00000001',
      instrumentId: 'INS-00000002',
      instrument: { name: 'Google', shortName: 'GOOGL' },
      transCode: 'SELL',
      transSubCode: 'MARKET',
      quantity: new Decimal(50),
      fPrice: new Decimal(140),
      fAmount: new Decimal(7000),
      fCurrency: 'USD',
      transStatus: OrderStatus.NEW,
      lastBizDate: new Date('2024-01-15'),
      dueDate: new Date('2024-01-17'),
    },
  ];

  beforeEach(() => {
    accountRepository = createMockAccountRepository();
    movementRepository = createMockAccountMovementRepository();

    handler = new GetOpenOrdersHandler(accountRepository, movementRepository);
  });

  describe('execute', () => {
    it('should return open orders for user', async () => {
      // Arrange
      const query = new GetOpenOrdersQuery('USR-00000001');

      accountRepository.findByUserIdWithPortfolios.mockResolvedValue(
        mockAccounts as any,
      );
      movementRepository.findOpenOrders
        .mockResolvedValueOnce(mockOpenOrders as any)
        .mockResolvedValueOnce([]);

      // Act
      const result = await handler.execute(query);

      // Assert
      expect(result.orders).toHaveLength(2);
    });

    it('should return empty result when user has no accounts', async () => {
      // Arrange
      const query = new GetOpenOrdersQuery('USR-99999999');

      accountRepository.findByUserIdWithPortfolios.mockResolvedValue([]);

      // Act
      const result = await handler.execute(query);

      // Assert
      expect(result.orders).toHaveLength(0);
      expect(movementRepository.findOpenOrders).not.toHaveBeenCalled();
    });

    it('should filter by specific account when provided', async () => {
      // Arrange
      const query = new GetOpenOrdersQuery('USR-00000001', 'ACC-00000001');

      accountRepository.findByUserIdWithPortfolios.mockResolvedValue(
        mockAccounts as any,
      );
      movementRepository.findOpenOrders.mockResolvedValue(
        mockOpenOrders as any,
      );

      // Act
      await handler.execute(query);

      // Assert
      expect(movementRepository.findOpenOrders).toHaveBeenCalledTimes(1);
      expect(movementRepository.findOpenOrders).toHaveBeenCalledWith(
        'ACC-00000001',
      );
    });

    it('should return empty when requesting account not owned by user', async () => {
      // Arrange
      const query = new GetOpenOrdersQuery('USR-00000001', 'ACC-99999999');

      accountRepository.findByUserIdWithPortfolios.mockResolvedValue(
        mockAccounts as any,
      );

      // Act
      const result = await handler.execute(query);

      // Assert
      expect(result.orders).toHaveLength(0);
      expect(movementRepository.findOpenOrders).not.toHaveBeenCalled();
    });

    it('should map order data correctly', async () => {
      // Arrange
      const query = new GetOpenOrdersQuery('USR-00000001', 'ACC-00000001');

      accountRepository.findByUserIdWithPortfolios.mockResolvedValue(
        mockAccounts as any,
      );
      movementRepository.findOpenOrders.mockResolvedValue([
        mockOpenOrders[0],
      ] as any);

      // Act
      const result = await handler.execute(query);

      // Assert
      const order = result.orders[0];
      expect(order.id).toBe('ORD-00000001');
      expect(order.transRefCode).toBe('TRX-12345');
      expect(order.accountId).toBe('ACC-00000001');
      expect(order.accountName).toBe('Account 1');
      expect(order.instrumentId).toBe('INS-00000001');
      expect(order.instrumentName).toBe('Apple Inc.');
      expect(order.instrumentSymbol).toBe('AAPL');
      expect(order.side).toBe('buy');
      expect(order.orderType).toBe('limit');
      expect(order.quantity).toBe(100);
      expect(order.price).toBe(150);
      expect(order.status).toBe(OrderStatus.PENDING);
    });

    it('should sort orders by date descending', async () => {
      // Arrange
      const query = new GetOpenOrdersQuery('USR-00000001', 'ACC-00000001');

      accountRepository.findByUserIdWithPortfolios.mockResolvedValue(
        mockAccounts as any,
      );
      movementRepository.findOpenOrders.mockResolvedValue(
        mockOpenOrders as any,
      );

      // Act
      const result = await handler.execute(query);

      // Assert
      expect(result.orders[0].id).toBe('ORD-00000001'); // Jan 16
      expect(result.orders[1].id).toBe('ORD-00000002'); // Jan 15
    });

    it('should fetch orders from all user accounts', async () => {
      // Arrange
      const query = new GetOpenOrdersQuery('USR-00000001');

      accountRepository.findByUserIdWithPortfolios.mockResolvedValue(
        mockAccounts as any,
      );
      movementRepository.findOpenOrders
        .mockResolvedValueOnce([mockOpenOrders[0]] as any)
        .mockResolvedValueOnce([mockOpenOrders[1]] as any);

      // Act
      const result = await handler.execute(query);

      // Assert
      expect(movementRepository.findOpenOrders).toHaveBeenCalledTimes(2);
      expect(result.orders).toHaveLength(2);
    });
  });
});
