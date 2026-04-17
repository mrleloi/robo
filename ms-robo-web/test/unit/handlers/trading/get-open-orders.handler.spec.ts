import { GetOpenOrdersHandler } from '@core/application/trading/queries/get-open-orders/get-open-orders.handler';
import { GetOpenOrdersQuery } from '@core/application/trading/queries/get-open-orders/get-open-orders.query';
import { OrderStatus } from '@persistence/entities';
import Decimal from 'decimal.js';

describe('GetOpenOrdersHandler', () => {
  let handler: GetOpenOrdersHandler;
  let accountRepository: any;
  let movementRepository: any;

  const mockAccounts = [
    { id: 'ACC-00000001', name: 'Test Account 1' },
    { id: 'ACC-00000002', name: 'Test Account 2' },
  ];

  const mockOpenOrders = [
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
      transStatus: OrderStatus.PENDING,
      lastBizDate: new Date('2025-01-14'),
      dueDate: new Date('2025-01-16'),
    },
  ];

  beforeEach(() => {
    accountRepository = {
      findByUserIdWithPortfolios: jest.fn(),
    };

    movementRepository = {
      findOpenOrders: jest.fn(),
    };

    handler = new GetOpenOrdersHandler(accountRepository, movementRepository);
  });

  describe('execute', () => {
    it('should return open orders for user accounts', async () => {
      const query = new GetOpenOrdersQuery('user-123');

      accountRepository.findByUserIdWithPortfolios.mockResolvedValue(
        mockAccounts,
      );
      movementRepository.findOpenOrders.mockResolvedValue(mockOpenOrders);

      const result = await handler.execute(query);

      expect(result.orders).toBeDefined();
      expect(result.orders.length).toBeGreaterThan(0);
    });

    it('should return empty when user has no accounts', async () => {
      const query = new GetOpenOrdersQuery('user-123');

      accountRepository.findByUserIdWithPortfolios.mockResolvedValue([]);

      const result = await handler.execute(query);

      expect(result.orders).toHaveLength(0);
      expect(movementRepository.findOpenOrders).not.toHaveBeenCalled();
    });

    it('should filter by specific account', async () => {
      const query = new GetOpenOrdersQuery('user-123', 'ACC-00000001');

      accountRepository.findByUserIdWithPortfolios.mockResolvedValue(
        mockAccounts,
      );
      movementRepository.findOpenOrders.mockResolvedValue(mockOpenOrders);

      await handler.execute(query);

      expect(movementRepository.findOpenOrders).toHaveBeenCalledWith(
        'ACC-00000001',
      );
      expect(movementRepository.findOpenOrders).toHaveBeenCalledTimes(1);
    });

    it('should return empty when account not owned', async () => {
      const query = new GetOpenOrdersQuery('user-123', 'ACC-99999999');

      accountRepository.findByUserIdWithPortfolios.mockResolvedValue(
        mockAccounts,
      );

      const result = await handler.execute(query);

      expect(result.orders).toHaveLength(0);
      expect(movementRepository.findOpenOrders).not.toHaveBeenCalled();
    });

    it('should map order fields correctly', async () => {
      const query = new GetOpenOrdersQuery('user-123');

      accountRepository.findByUserIdWithPortfolios.mockResolvedValue([
        mockAccounts[0],
      ]);
      movementRepository.findOpenOrders.mockResolvedValue([mockOpenOrders[0]]);

      const result = await handler.execute(query);

      const order = result.orders[0];
      expect(order.id).toBe('MOV-00000001');
      expect(order.transRefCode).toBe('ORD-001');
      expect(order.instrumentSymbol).toBe('AAPL');
      expect(order.side).toBe('buy');
      expect(order.orderType).toBe('limit');
      expect(order.quantity).toBe(100);
      expect(order.price).toBe(150);
      expect(order.accountName).toBe('Test Account 1');
    });

    it('should query all user accounts when no specific account', async () => {
      const query = new GetOpenOrdersQuery('user-123');

      accountRepository.findByUserIdWithPortfolios.mockResolvedValue(
        mockAccounts,
      );
      movementRepository.findOpenOrders.mockResolvedValue([]);

      await handler.execute(query);

      expect(movementRepository.findOpenOrders).toHaveBeenCalledTimes(2);
      expect(movementRepository.findOpenOrders).toHaveBeenCalledWith(
        'ACC-00000001',
      );
      expect(movementRepository.findOpenOrders).toHaveBeenCalledWith(
        'ACC-00000002',
      );
    });

    it('should sort orders by date descending', async () => {
      const query = new GetOpenOrdersQuery('user-123');

      accountRepository.findByUserIdWithPortfolios.mockResolvedValue([
        mockAccounts[0],
      ]);
      movementRepository.findOpenOrders.mockResolvedValue(mockOpenOrders);

      const result = await handler.execute(query);

      // First order should be more recent (2025-01-15 > 2025-01-14)
      expect(result.orders[0].transRefCode).toBe('ORD-001');
      expect(result.orders[1].transRefCode).toBe('ORD-002');
    });

    it('should handle orders with null values', async () => {
      const query = new GetOpenOrdersQuery('user-123');

      const orderWithNulls = {
        id: 'MOV-001',
        transRefCode: 'ORD-001',
        accountId: 'ACC-00000001',
        instrumentId: null,
        instrument: null,
        transCode: null,
        transSubCode: null,
        quantity: null,
        fPrice: null,
        fAmount: null,
        fCurrency: null,
        transStatus: OrderStatus.NEW,
        lastBizDate: new Date(),
        dueDate: null,
      };

      accountRepository.findByUserIdWithPortfolios.mockResolvedValue([
        mockAccounts[0],
      ]);
      movementRepository.findOpenOrders.mockResolvedValue([orderWithNulls]);

      const result = await handler.execute(query);

      const order = result.orders[0];
      expect(order.instrumentId).toBe('');
      expect(order.instrumentName).toBe('');
      expect(order.side).toBe('');
      expect(order.orderType).toBe('market');
      expect(order.quantity).toBe(0);
    });
  });
});
