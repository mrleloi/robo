import { GetMyOrdersHandler } from '@core/application/trading/queries/get-my-orders/get-my-orders.handler';
import { GetMyOrdersQuery } from '@core/application/trading/queries/get-my-orders/get-my-orders.query';
import { OrderStatus } from '@persistence/entities';
import {
  createMockAccountRepository,
  createMockAccountMovementRepository,
} from '@test/helpers';
import { Decimal } from 'decimal.js';

describe('GetMyOrdersHandler', () => {
  let handler: GetMyOrdersHandler;
  let accountRepository: ReturnType<typeof createMockAccountRepository>;
  let movementRepository: ReturnType<
    typeof createMockAccountMovementRepository
  >;

  const mockAccounts = [
    { id: 'ACC-00000001', name: 'Account 1', userId: 'USR-00000001' },
    { id: 'ACC-00000002', name: 'Account 2', userId: 'USR-00000001' },
  ];

  const mockMovements = [
    {
      id: 'ORD-00000001',
      transRefCode: 'TRX-12345',
      accountId: 'ACC-00000001',
      instrumentId: 'INS-00000001',
      instrument: { name: 'Apple Inc.', shortName: 'AAPL' },
      transCode: 'BUY',
      transSubCode: 'MARKET',
      quantity: new Decimal(100),
      fPrice: new Decimal(150),
      fAmount: new Decimal(15000),
      fCurrency: 'USD',
      transStatus: OrderStatus.FILLED,
      lastBizDate: new Date('2024-01-15'),
      dueDate: new Date('2024-01-17'),
      createdAt: new Date('2024-01-15'),
    },
    {
      id: 'ORD-00000002',
      transRefCode: 'TRX-12346',
      accountId: 'ACC-00000001',
      instrumentId: 'INS-00000002',
      instrument: { name: 'Google', shortName: 'GOOGL' },
      transCode: 'SELL',
      transSubCode: 'LIMIT',
      quantity: new Decimal(50),
      fPrice: new Decimal(140),
      fAmount: new Decimal(7000),
      fCurrency: 'USD',
      transStatus: OrderStatus.PENDING,
      lastBizDate: new Date('2024-01-16'),
      dueDate: new Date('2024-01-18'),
      createdAt: new Date('2024-01-16'),
    },
  ];

  beforeEach(() => {
    accountRepository = createMockAccountRepository();
    movementRepository = createMockAccountMovementRepository();

    handler = new GetMyOrdersHandler(accountRepository, movementRepository);
  });

  describe('execute', () => {
    it('should return paginated orders for user', async () => {
      // Arrange
      const query = new GetMyOrdersQuery('USR-00000001');

      accountRepository.findByUserIdWithPortfolios.mockResolvedValue(
        mockAccounts as any,
      );
      movementRepository.findByAccountWithFilters.mockResolvedValue({
        data: mockMovements,
        total: 2,
        page: 1,
        limit: 20,
        totalPages: 1,
      } as any);

      // Act
      const result = await handler.execute(query);

      // Assert
      expect(result.items).toHaveLength(2);
      expect(result.total).toBe(2);
      expect(result.page).toBe(1);
      expect(result.limit).toBe(20);
    });

    it('should return empty result when user has no accounts', async () => {
      // Arrange
      const query = new GetMyOrdersQuery('USR-99999999');

      accountRepository.findByUserIdWithPortfolios.mockResolvedValue([]);

      // Act
      const result = await handler.execute(query);

      // Assert
      expect(result.items).toHaveLength(0);
      expect(result.total).toBe(0);
      expect(
        movementRepository.findByAccountWithFilters,
      ).not.toHaveBeenCalled();
    });

    it('should filter by specific account when provided', async () => {
      // Arrange
      const query = new GetMyOrdersQuery(
        'USR-00000001',
        'ACC-00000001', // specific account
      );

      accountRepository.findByUserIdWithPortfolios.mockResolvedValue(
        mockAccounts as any,
      );
      movementRepository.findByAccountWithFilters.mockResolvedValue({
        data: [mockMovements[0]],
        total: 1,
        page: 1,
        limit: 20,
        totalPages: 1,
      } as any);

      // Act
      await handler.execute(query);

      // Assert
      expect(movementRepository.findByAccountWithFilters).toHaveBeenCalledWith(
        expect.objectContaining({
          accountIds: ['ACC-00000001'],
        }),
        expect.anything(),
      );
    });

    it('should return empty result when requesting account not owned by user', async () => {
      // Arrange
      const query = new GetMyOrdersQuery(
        'USR-00000001',
        'ACC-99999999', // non-owned account
      );

      accountRepository.findByUserIdWithPortfolios.mockResolvedValue(
        mockAccounts as any,
      );

      // Act
      const result = await handler.execute(query);

      // Assert
      expect(result.items).toHaveLength(0);
      expect(
        movementRepository.findByAccountWithFilters,
      ).not.toHaveBeenCalled();
    });

    it('should filter by status', async () => {
      // Arrange
      const query = new GetMyOrdersQuery(
        'USR-00000001',
        undefined,
        undefined,
        OrderStatus.PENDING,
      );

      accountRepository.findByUserIdWithPortfolios.mockResolvedValue(
        mockAccounts as any,
      );
      movementRepository.findByAccountWithFilters.mockResolvedValue({
        data: [mockMovements[1]],
        total: 1,
        page: 1,
        limit: 20,
        totalPages: 1,
      } as any);

      // Act
      await handler.execute(query);

      // Assert
      expect(movementRepository.findByAccountWithFilters).toHaveBeenCalledWith(
        expect.objectContaining({
          transStatus: OrderStatus.PENDING,
        }),
        expect.anything(),
      );
    });

    it('should filter by side (buy/sell)', async () => {
      // Arrange
      const query = new GetMyOrdersQuery(
        'USR-00000001',
        undefined,
        undefined,
        undefined,
        'buy',
      );

      accountRepository.findByUserIdWithPortfolios.mockResolvedValue(
        mockAccounts as any,
      );
      movementRepository.findByAccountWithFilters.mockResolvedValue({
        data: [mockMovements[0]],
        total: 1,
        page: 1,
        limit: 20,
        totalPages: 1,
      } as any);

      // Act
      await handler.execute(query);

      // Assert
      expect(movementRepository.findByAccountWithFilters).toHaveBeenCalledWith(
        expect.objectContaining({
          transCode: 'BUY',
        }),
        expect.anything(),
      );
    });

    it('should filter by date range', async () => {
      // Arrange
      const fromDate = new Date('2024-01-01');
      const toDate = new Date('2024-01-31');
      const query = new GetMyOrdersQuery(
        'USR-00000001',
        undefined,
        undefined,
        undefined,
        undefined,
        fromDate,
        toDate,
      );

      accountRepository.findByUserIdWithPortfolios.mockResolvedValue(
        mockAccounts as any,
      );
      movementRepository.findByAccountWithFilters.mockResolvedValue({
        data: mockMovements,
        total: 2,
        page: 1,
        limit: 20,
        totalPages: 1,
      } as any);

      // Act
      await handler.execute(query);

      // Assert
      expect(movementRepository.findByAccountWithFilters).toHaveBeenCalledWith(
        expect.objectContaining({
          fromDate,
          toDate,
        }),
        expect.anything(),
      );
    });

    it('should map order data correctly', async () => {
      // Arrange
      const query = new GetMyOrdersQuery('USR-00000001');

      accountRepository.findByUserIdWithPortfolios.mockResolvedValue(
        mockAccounts as any,
      );
      movementRepository.findByAccountWithFilters.mockResolvedValue({
        data: [mockMovements[0]],
        total: 1,
        page: 1,
        limit: 20,
        totalPages: 1,
      } as any);

      // Act
      const result = await handler.execute(query);

      // Assert
      const order = result.items[0];
      expect(order.id).toBe('ORD-00000001');
      expect(order.transRefCode).toBe('TRX-12345');
      expect(order.accountId).toBe('ACC-00000001');
      expect(order.instrumentId).toBe('INS-00000001');
      expect(order.instrumentName).toBe('Apple Inc.');
      expect(order.instrumentSymbol).toBe('AAPL');
      expect(order.side).toBe('buy');
      expect(order.orderType).toBe('market');
      expect(order.quantity).toBe(100);
      expect(order.price).toBe(150);
      expect(order.amount).toBe(15000);
      expect(order.currency).toBe('USD');
      expect(order.status).toBe(OrderStatus.FILLED);
    });

    it('should handle pagination parameters', async () => {
      // Arrange
      const query = new GetMyOrdersQuery(
        'USR-00000001',
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        2, // page
        10, // limit
        'createdAt',
        'ASC',
      );

      accountRepository.findByUserIdWithPortfolios.mockResolvedValue(
        mockAccounts as any,
      );
      movementRepository.findByAccountWithFilters.mockResolvedValue({
        data: [],
        total: 2,
        page: 2,
        limit: 10,
        totalPages: 1,
      } as any);

      // Act
      await handler.execute(query);

      // Assert
      expect(movementRepository.findByAccountWithFilters).toHaveBeenCalledWith(
        expect.anything(),
        expect.objectContaining({
          page: 2,
          limit: 10,
          sortBy: 'createdAt',
          sortOrder: 'ASC',
        }),
      );
    });

    it('should handle orders with null optional fields', async () => {
      // Arrange
      const orderWithNulls = {
        ...mockMovements[0],
        instrumentId: null,
        instrument: null,
        transCode: null,
        transSubCode: null,
        quantity: null,
        fPrice: null,
        fAmount: null,
        fCurrency: null,
        dueDate: null,
      };

      const query = new GetMyOrdersQuery('USR-00000001');

      accountRepository.findByUserIdWithPortfolios.mockResolvedValue(
        mockAccounts as any,
      );
      movementRepository.findByAccountWithFilters.mockResolvedValue({
        data: [orderWithNulls],
        total: 1,
        page: 1,
        limit: 20,
        totalPages: 1,
      } as any);

      // Act
      const result = await handler.execute(query);

      // Assert
      const order = result.items[0];
      expect(order.instrumentId).toBe('');
      expect(order.instrumentName).toBe('');
      expect(order.side).toBe('');
      expect(order.quantity).toBe(0);
      expect(order.price).toBe(0);
      expect(order.currency).toBe('SGD'); // default
    });
  });
});
