import { Test, TestingModule } from '@nestjs/testing';
import { CommandBus, QueryBus } from '@nestjs/cqrs';
import { TrAccessService } from '@core/application/shared/services';
import {
  OrdersController,
  AccountTradingController,
} from '@presentation/http/trading/controllers/orders.controller';
import {
  PlaceOrderCommand,
  CancelOrderCommand,
} from '@core/application/trading/commands';
import {
  GetMyOrdersQuery,
  GetOrderByIdQuery,
  GetOpenOrdersQuery,
  GetAccountHoldingsQuery,
  GetAccountBalancesQuery,
  GetAccountSummaryQuery,
} from '@core/application/trading/queries';
import {
  OrderSideDto,
  OrderTypeDto,
} from '@presentation/http/trading/dto/place-order.dto';
import { OrderStatus } from '@persistence/entities';
import { TEST_IP, TEST_IP_LAN } from '../utils/test-builder';

describe('OrdersController', () => {
  let controller: OrdersController;
  let commandBus: jest.Mocked<CommandBus>;
  let queryBus: jest.Mocked<QueryBus>;

  beforeEach(async () => {
    commandBus = {
      execute: jest.fn(),
    } as unknown as jest.Mocked<CommandBus>;

    queryBus = {
      execute: jest.fn(),
    } as unknown as jest.Mocked<QueryBus>;

    const module: TestingModule = await Test.createTestingModule({
      controllers: [OrdersController],
      providers: [
        { provide: CommandBus, useValue: commandBus },
        { provide: QueryBus, useValue: queryBus },
      ],
    }).compile();

    controller = module.get<OrdersController>(OrdersController);
  });

  describe('placeOrder', () => {
    it('should place a market order', async () => {
      const dto = {
        accountId: 'ACC-00000001',
        instrumentId: 'ins-1',
        side: OrderSideDto.BUY,
        orderType: OrderTypeDto.MARKET,
        quantity: 100,
        limitPrice: undefined,
      };
      const mockResult = {
        orderId: 'ord-123',
        transRefCode: 'TRX-001',
        status: 'pending',
        message: 'Order placed',
        settlementDate: new Date(),
      };

      commandBus.execute.mockResolvedValue(mockResult);

      const request = {
        user: { id: 'user-123', username: 'testuser' },
        ip: TEST_IP,
      };
      const result = await controller.placeOrder(request, dto);

      expect(commandBus.execute).toHaveBeenCalledWith(
        expect.any(PlaceOrderCommand),
      );
      expect(result.orderId).toBe(mockResult.orderId);
      expect(result.status).toBe(mockResult.status);
    });

    it('should place a limit order with price', async () => {
      const dto = {
        accountId: 'ACC-00000001',
        instrumentId: 'ins-1',
        side: OrderSideDto.SELL,
        orderType: OrderTypeDto.LIMIT,
        quantity: 50,
        limitPrice: 150.0,
      };
      const mockResult = {
        orderId: 'ord-456',
        transRefCode: 'TRX-002',
        status: 'pending',
        message: 'Limit order placed',
        settlementDate: new Date(),
      };

      commandBus.execute.mockResolvedValue(mockResult);

      const request = {
        user: { id: 'user-123', username: 'trader' },
        ip: TEST_IP_LAN,
      };
      const result = await controller.placeOrder(request, dto);

      expect(commandBus.execute).toHaveBeenCalled();
      expect(result.orderId).toBe(mockResult.orderId);
    });
  });

  describe('getMyOrders', () => {
    it('should return paginated orders for user', async () => {
      const query = {
        page: 1,
        limit: 10,
        sortBy: 'orderDate',
        sortOrder: 'DESC' as const,
      };
      const mockResult = {
        items: [{ id: 'ord-1' }, { id: 'ord-2' }],
        total: 2,
        page: 1,
        limit: 10,
        totalPages: 1,
      };

      queryBus.execute.mockResolvedValue(mockResult);

      const request = { user: { id: 'user-123' } };
      const result = await controller.getMyOrders(request, query);

      expect(queryBus.execute).toHaveBeenCalledWith(
        expect.any(GetMyOrdersQuery),
      );
      expect(result.items).toHaveLength(2);
      expect(result.total).toBe(2);
    });

    it('should filter by account, instrument, status, and side', async () => {
      const query = {
        accountId: 'ACC-00000001',
        instrumentId: 'ins-1',
        status: OrderStatus.FILLED,
        side: 'buy' as const,
        page: 1,
        limit: 10,
      };

      queryBus.execute.mockResolvedValue({
        items: [],
        total: 0,
        page: 1,
        limit: 10,
        totalPages: 0,
      });

      const request = { user: { id: 'user-123' } };
      await controller.getMyOrders(request, query);

      const executedQuery = queryBus.execute.mock
        .calls[0][0] as GetMyOrdersQuery;
      expect(executedQuery.accountId).toBe('ACC-00000001');
      expect(executedQuery.instrumentId).toBe('ins-1');
      expect(executedQuery.status).toBe(OrderStatus.FILLED);
      expect(executedQuery.side).toBe('buy');
    });

    it('should filter by date range', async () => {
      const query = {
        fromDate: '2025-01-01',
        toDate: '2025-12-31',
        page: 1,
        limit: 10,
      };

      queryBus.execute.mockResolvedValue({
        items: [],
        total: 0,
        page: 1,
        limit: 10,
        totalPages: 0,
      });

      const request = { user: { id: 'user-123' } };
      await controller.getMyOrders(request, query);

      const executedQuery = queryBus.execute.mock
        .calls[0][0] as GetMyOrdersQuery;
      expect(executedQuery.fromDate).toBeInstanceOf(Date);
      expect(executedQuery.toDate).toBeInstanceOf(Date);
    });
  });

  describe('getOpenOrders', () => {
    it('should return open orders for user', async () => {
      const mockResult = {
        orders: [
          { id: 'ord-1', status: 'pending' },
          { id: 'ord-2', status: 'pending' },
        ],
      };

      queryBus.execute.mockResolvedValue(mockResult);

      const request = { user: { id: 'user-123' } };
      const result = await controller.getOpenOrders(request);

      expect(queryBus.execute).toHaveBeenCalledWith(
        new GetOpenOrdersQuery('user-123', undefined),
      );
      expect(result.orders).toHaveLength(2);
    });

    it('should filter by account ID', async () => {
      queryBus.execute.mockResolvedValue({ orders: [] });

      const request = { user: { id: 'user-123' } };
      await controller.getOpenOrders(request, 'ACC-00000001');

      expect(queryBus.execute).toHaveBeenCalledWith(
        new GetOpenOrdersQuery('user-123', 'ACC-00000001'),
      );
    });
  });

  describe('getOrderById', () => {
    it('should return order details by ID', async () => {
      const orderId = 'ord-123';
      const mockResult = {
        id: orderId,
        transRefCode: 'TRX-001',
        accountId: 'ACC-00000001',
        accountName: 'Investment Account',
        instrumentId: 'ins-1',
        instrumentName: 'Apple Inc.',
        instrumentSymbol: 'AAPL',
        side: 'buy',
        orderType: 'market',
        quantity: 100,
        price: '150.00',
        amount: '15000.00',
        currency: 'USD',
        status: 'filled',
        orderDate: new Date(),
        settlementDate: new Date(),
        description: 'Buy 100 shares of AAPL',
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      queryBus.execute.mockResolvedValue(mockResult);

      const request = { user: { id: 'user-123' } };
      const result = await controller.getOrderById(orderId, request);

      expect(queryBus.execute).toHaveBeenCalledWith(
        new GetOrderByIdQuery(orderId, 'user-123'),
      );
      expect(result.id).toBe(orderId);
      expect(result.side).toBe('buy');
    });
  });

  describe('cancelOrder', () => {
    it('should cancel an order', async () => {
      const orderId = 'ord-123';
      const mockResult = {
        orderId,
        transRefCode: 'TRX-001',
        previousStatus: 'pending',
        currentStatus: 'cancelled',
        message: 'Order cancelled',
      };

      commandBus.execute.mockResolvedValue(mockResult);

      const request = {
        user: { id: 'user-123', username: 'testuser' },
        ip: TEST_IP,
      };
      const result = await controller.cancelOrder(orderId, request);

      expect(commandBus.execute).toHaveBeenCalledWith(
        new CancelOrderCommand(orderId, 'user-123', 'testuser', TEST_IP),
      );
      expect(result.currentStatus).toBe('cancelled');
    });
  });
});

describe('AccountTradingController', () => {
  let controller: AccountTradingController;
  let queryBus: jest.Mocked<QueryBus>;

  beforeEach(async () => {
    queryBus = {
      execute: jest.fn(),
    } as unknown as jest.Mocked<QueryBus>;

    const mockTrAccessService = {
      resolveUserId: jest.fn().mockImplementation((req) => req.user.id),
      validateTrManagesClient: jest.fn(),
      getManagedAccounts: jest.fn(),
    };

    const module: TestingModule = await Test.createTestingModule({
      controllers: [AccountTradingController],
      providers: [
        { provide: QueryBus, useValue: queryBus },
        { provide: TrAccessService, useValue: mockTrAccessService },
      ],
    }).compile();

    controller = module.get<AccountTradingController>(AccountTradingController);
  });

  describe('getAccountHoldings', () => {
    it('should return account holdings with valuation', async () => {
      const accountId = 'ACC-00000001';
      const mockResult = {
        accountId,
        holdings: [
          {
            instrumentId: 'ins-1',
            instrumentName: 'Apple Inc.',
            quantity: 100,
            marketValue: '15000.00',
          },
        ],
        totalMarketValue: '15000.00',
        totalCostBasis: '12000.00',
        totalUnrealizedPL: '3000.00',
        totalUnrealizedPLPercent: '25.00',
        currency: 'USD',
      };

      queryBus.execute.mockResolvedValue(mockResult);

      const request = { user: { id: 'user-123' } };
      const result = await controller.getAccountHoldings(
        accountId,
        undefined as any,
        request,
      );

      expect(queryBus.execute).toHaveBeenCalledWith(
        new GetAccountHoldingsQuery(accountId, 'user-123'),
      );
      expect(result.holdings).toHaveLength(1);
      expect(result.totalMarketValue).toBe('15000.00');
    });
  });

  describe('getAccountBalances', () => {
    it('should return account balances', async () => {
      const accountId = 'ACC-00000001';
      const mockResult = {
        accountId,
        balances: [
          { currency: 'USD', amount: '10000.00' },
          { currency: 'SGD', amount: '5000.00' },
        ],
        totalInBaseCurrency: '13500.00',
        baseCurrency: 'SGD',
      };

      queryBus.execute.mockResolvedValue(mockResult);

      const request = { user: { id: 'user-123' } };
      const result = await controller.getAccountBalances(
        accountId,
        undefined as any,
        request,
      );

      expect(queryBus.execute).toHaveBeenCalledWith(
        new GetAccountBalancesQuery(accountId, 'user-123'),
      );
      expect(result.balances).toHaveLength(2);
      expect(result.totalInBaseCurrency).toBe('13500.00');
    });
  });

  describe('getAccountSummary', () => {
    it('should return account summary', async () => {
      const accountId = 'ACC-00000001';
      const mockResult = {
        accountId,
        accountName: 'Investment Account',
        totalValue: '25000.00',
        cashBalance: '10000.00',
        holdingsValue: '15000.00',
        totalCostBasis: '12000.00',
        totalUnrealizedPL: '3000.00',
        totalUnrealizedPLPercent: '25.00',
        holdingsCount: 5,
        openOrdersCount: 2,
        currency: 'SGD',
      };

      queryBus.execute.mockResolvedValue(mockResult);

      const request = { user: { id: 'user-123' } };
      const result = await controller.getAccountSummary(
        accountId,
        undefined as any,
        request,
      );

      expect(queryBus.execute).toHaveBeenCalledWith(
        new GetAccountSummaryQuery(accountId, 'user-123'),
      );
      expect(result.totalValue).toBe('25000.00');
      expect(result.holdingsCount).toBe(5);
    });
  });
});
