import { GetMyOrdersHandler } from '@core/application/trading/queries/get-my-orders/get-my-orders.handler';
import { GetMyOrdersQuery } from '@core/application/trading/queries/get-my-orders/get-my-orders.query';
import { OrderStatus } from '@persistence/entities';
import Decimal from 'decimal.js';

describe('GetMyOrdersHandler', () => {
  let handler: GetMyOrdersHandler;
  let accountRepository: any;
  let movementRepository: any;

  const mockAccounts = [
    { id: 'ACC-00000001', name: 'Test Account 1' },
    { id: 'ACC-00000002', name: 'Test Account 2' },
  ];

  const mockOrders = [
    {
      id: 'MOV-00000001',
      transRefCode: 'ORD-001',
      accountId: 'ACC-00000001',
      instrumentId: 'INS-001',
      instrument: { name: 'Apple Inc.', shortName: 'AAPL' },
      transCode: 'BUY',
      transSubCode: 'LIMIT',
      quantity: new Decimal(100),
      fPrice: new Decimal(150),
      fAmount: new Decimal(15000),
      fCurrency: 'USD',
      transStatus: OrderStatus.NEW,
      lastBizDate: new Date('2025-01-15'),
      dueDate: new Date('2025-01-17'),
      createdAt: new Date('2025-01-15T10:00:00Z'),
    },
    {
      id: 'MOV-00000002',
      transRefCode: 'ORD-002',
      accountId: 'ACC-00000001',
      instrumentId: 'INS-002',
      instrument: { name: 'Microsoft Corp.', shortName: 'MSFT' },
      transCode: 'SELL',
      transSubCode: 'MARKET',
      quantity: new Decimal(50),
      fPrice: new Decimal(400),
      fAmount: new Decimal(20000),
      fCurrency: 'USD',
      transStatus: OrderStatus.FILLED,
      lastBizDate: new Date('2025-01-14'),
      dueDate: new Date('2025-01-16'),
      createdAt: new Date('2025-01-14T09:00:00Z'),
    },
  ];

  beforeEach(() => {
    accountRepository = {
      findByUserIdWithPortfolios: jest.fn(),
    };

    movementRepository = {
      findByAccountWithFilters: jest.fn(),
    };

    handler = new GetMyOrdersHandler(accountRepository, movementRepository);
  });

  describe('execute', () => {
    it('should return user orders successfully', async () => {
      const query = new GetMyOrdersQuery('user-123');

      accountRepository.findByUserIdWithPortfolios.mockResolvedValue(
        mockAccounts,
      );
      movementRepository.findByAccountWithFilters.mockResolvedValue({
        data: mockOrders,
        total: 2,
        page: 1,
        limit: 20,
        totalPages: 1,
      });

      const result = await handler.execute(query);

      expect(result.items).toHaveLength(2);
      expect(result.total).toBe(2);
      expect(result.page).toBe(1);
      expect(result.items[0].instrumentSymbol).toBe('AAPL');
      expect(result.items[0].side).toBe('buy');
    });

    it('should return empty result when user has no accounts', async () => {
      const query = new GetMyOrdersQuery('user-123');

      accountRepository.findByUserIdWithPortfolios.mockResolvedValue([]);

      const result = await handler.execute(query);

      expect(result.items).toHaveLength(0);
      expect(result.total).toBe(0);
      expect(
        movementRepository.findByAccountWithFilters,
      ).not.toHaveBeenCalled();
    });

    it('should filter by specific account', async () => {
      const query = new GetMyOrdersQuery('user-123', 'ACC-00000001');

      accountRepository.findByUserIdWithPortfolios.mockResolvedValue(
        mockAccounts,
      );
      movementRepository.findByAccountWithFilters.mockResolvedValue({
        data: [mockOrders[0]],
        total: 1,
        page: 1,
        limit: 20,
        totalPages: 1,
      });

      const result = await handler.execute(query);

      expect(result.items).toHaveLength(1);
      expect(movementRepository.findByAccountWithFilters).toHaveBeenCalledWith(
        expect.objectContaining({ accountIds: ['ACC-00000001'] }),
        expect.anything(),
      );
    });

    it('should return empty when account not owned', async () => {
      const query = new GetMyOrdersQuery('user-123', 'ACC-99999999');

      accountRepository.findByUserIdWithPortfolios.mockResolvedValue(
        mockAccounts,
      );

      const result = await handler.execute(query);

      expect(result.items).toHaveLength(0);
      expect(result.total).toBe(0);
      expect(
        movementRepository.findByAccountWithFilters,
      ).not.toHaveBeenCalled();
    });

    it('should filter by status', async () => {
      const query = new GetMyOrdersQuery(
        'user-123',
        undefined,
        undefined,
        OrderStatus.NEW,
      );

      accountRepository.findByUserIdWithPortfolios.mockResolvedValue(
        mockAccounts,
      );
      movementRepository.findByAccountWithFilters.mockResolvedValue({
        data: [mockOrders[0]],
        total: 1,
        page: 1,
        limit: 20,
        totalPages: 1,
      });

      await handler.execute(query);

      expect(movementRepository.findByAccountWithFilters).toHaveBeenCalledWith(
        expect.objectContaining({ transStatus: OrderStatus.NEW }),
        expect.anything(),
      );
    });

    it('should filter by side', async () => {
      const query = new GetMyOrdersQuery(
        'user-123',
        undefined,
        undefined,
        undefined,
        'buy',
      );

      accountRepository.findByUserIdWithPortfolios.mockResolvedValue(
        mockAccounts,
      );
      movementRepository.findByAccountWithFilters.mockResolvedValue({
        data: [mockOrders[0]],
        total: 1,
        page: 1,
        limit: 20,
        totalPages: 1,
      });

      await handler.execute(query);

      expect(movementRepository.findByAccountWithFilters).toHaveBeenCalledWith(
        expect.objectContaining({ transCode: 'BUY' }),
        expect.anything(),
      );
    });

    it('should map order data correctly', async () => {
      const query = new GetMyOrdersQuery('user-123');

      accountRepository.findByUserIdWithPortfolios.mockResolvedValue(
        mockAccounts,
      );
      movementRepository.findByAccountWithFilters.mockResolvedValue({
        data: [mockOrders[0]],
        total: 1,
        page: 1,
        limit: 20,
        totalPages: 1,
      });

      const result = await handler.execute(query);

      const order = result.items[0];
      expect(order.id).toBe('MOV-00000001');
      expect(order.transRefCode).toBe('ORD-001');
      expect(order.accountId).toBe('ACC-00000001');
      expect(order.instrumentId).toBe('INS-001');
      expect(order.instrumentName).toBe('Apple Inc.');
      expect(order.instrumentSymbol).toBe('AAPL');
      expect(order.side).toBe('buy');
      expect(order.orderType).toBe('limit');
      expect(order.quantity).toBe(100);
      expect(order.price).toBe(150);
      expect(order.amount).toBe(15000);
      expect(order.currency).toBe('USD');
      expect(order.status).toBe(OrderStatus.NEW);
    });

    it('should handle null instrument', async () => {
      const query = new GetMyOrdersQuery('user-123');

      const orderWithoutInstrument = {
        ...mockOrders[0],
        instrumentId: null,
        instrument: null,
      };

      accountRepository.findByUserIdWithPortfolios.mockResolvedValue(
        mockAccounts,
      );
      movementRepository.findByAccountWithFilters.mockResolvedValue({
        data: [orderWithoutInstrument],
        total: 1,
        page: 1,
        limit: 20,
        totalPages: 1,
      });

      const result = await handler.execute(query);

      expect(result.items[0].instrumentId).toBe('');
      expect(result.items[0].instrumentName).toBe('');
      expect(result.items[0].instrumentSymbol).toBe('');
    });

    it('should handle pagination', async () => {
      const query = new GetMyOrdersQuery(
        'user-123',
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        2,
        10,
        'createdAt',
        'DESC',
      );

      accountRepository.findByUserIdWithPortfolios.mockResolvedValue(
        mockAccounts,
      );
      movementRepository.findByAccountWithFilters.mockResolvedValue({
        data: mockOrders,
        total: 25,
        page: 2,
        limit: 10,
        totalPages: 3,
      });

      await handler.execute(query);

      expect(movementRepository.findByAccountWithFilters).toHaveBeenCalledWith(
        expect.anything(),
        expect.objectContaining({
          page: 2,
          limit: 10,
          sortBy: 'createdAt',
          sortOrder: 'DESC',
        }),
      );
    });
  });
});
