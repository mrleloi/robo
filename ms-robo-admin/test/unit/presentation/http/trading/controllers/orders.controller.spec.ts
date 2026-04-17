import { CommandBus, QueryBus } from '@nestjs/cqrs';
import {
  OrdersController,
  AccountTradingController,
} from '@presentation/http/trading/controllers/orders.controller';
import { setupControllerTest } from '@test/helpers';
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
  PlaceOrderDto,
  QueryOrdersDto,
  OrderSideDto,
  OrderTypeDto,
} from '@presentation/http/trading/dto';
import { OrderStatus } from '@persistence/entities';

describe('OrdersController', () => {
  let controller: OrdersController;
  let commandBus: jest.Mocked<CommandBus>;
  let queryBus: jest.Mocked<QueryBus>;

  const mockUser = {
    id: 'USR-00000001',
    username: 'testuser',
  };

  const mockRequest = {
    user: mockUser,
    ip: '127.0.0.1',
  };

  const mockOrder = {
    id: 'ORD-00000001',
    transRefCode: 'TXN-00000001',
    accountId: 'ACC-00000001',
    accountName: 'Test Account',
    instrumentId: 'INS-00000001',
    instrumentName: 'Test Stock',
    instrumentSymbol: 'TST',
    side: 'BUY',
    orderType: 'MARKET',
    quantity: 100,
    price: '10.00',
    amount: '1000.00',
    currency: 'SGD',
    status: 'FILLED',
    orderDate: new Date(),
    settlementDate: new Date(),
    description: 'Test order',
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const mockPaginatedOrders = {
    items: [mockOrder],
    total: 1,
    page: 1,
    limit: 10,
    totalPages: 1,
  };

  beforeEach(async () => {
    const setup = await setupControllerTest(OrdersController);
    controller = setup.controller;
    commandBus = setup.commandBus;
    queryBus = setup.queryBus;
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('placeOrder', () => {
    it('should place market order successfully', async () => {
      const dto: PlaceOrderDto = {
        accountId: 'ACC-00000001',
        instrumentId: 'INS-00000001',
        side: OrderSideDto.BUY,
        orderType: OrderTypeDto.MARKET,
        quantity: 100,
      };

      const mockResult = {
        orderId: 'ORD-00000001',
        transRefCode: 'TXN-00000001',
        status: 'PENDING',
        message: 'Order placed successfully',
        settlementDate: new Date(),
      };

      commandBus.execute.mockResolvedValue(mockResult);

      const result = await controller.placeOrder(mockRequest, dto);

      expect(result.orderId).toBe('ORD-00000001');
      expect(commandBus.execute).toHaveBeenCalledWith(
        expect.any(PlaceOrderCommand),
      );
    });

    it('should place limit order with price', async () => {
      const dto: PlaceOrderDto = {
        accountId: 'ACC-00000001',
        instrumentId: 'INS-00000001',
        side: OrderSideDto.BUY,
        orderType: OrderTypeDto.LIMIT,
        quantity: 100,
        limitPrice: 10.5,
      };

      const mockResult = {
        orderId: 'ORD-00000001',
        transRefCode: 'TXN-00000001',
        status: 'PENDING',
        message: 'Order placed successfully',
        settlementDate: new Date(),
      };

      commandBus.execute.mockResolvedValue(mockResult);

      await controller.placeOrder(mockRequest, dto);

      expect(commandBus.execute).toHaveBeenCalled();
    });

    it('should propagate order errors', async () => {
      const dto: PlaceOrderDto = {
        accountId: 'ACC-00000001',
        instrumentId: 'INS-00000001',
        side: OrderSideDto.BUY,
        orderType: OrderTypeDto.MARKET,
        quantity: 100,
      };

      commandBus.execute.mockRejectedValue(new Error('Insufficient funds'));

      await expect(controller.placeOrder(mockRequest, dto)).rejects.toThrow(
        'Insufficient funds',
      );
    });
  });

  describe('getMyOrders', () => {
    it('should return paginated orders', async () => {
      const query: QueryOrdersDto = {};

      queryBus.execute.mockResolvedValue(mockPaginatedOrders);

      const result = await controller.getMyOrders(mockRequest, query);

      expect(result.items).toHaveLength(1);
      expect(result.total).toBe(1);
      expect(queryBus.execute).toHaveBeenCalledWith(
        expect.any(GetMyOrdersQuery),
      );
    });

    it('should support filtering', async () => {
      const query: QueryOrdersDto = {
        accountId: 'ACC-00000001',
        instrumentId: 'INS-00000001',
        status: OrderStatus.FILLED,
        side: 'buy',
      };

      queryBus.execute.mockResolvedValue(mockPaginatedOrders);

      await controller.getMyOrders(mockRequest, query);

      expect(queryBus.execute).toHaveBeenCalledWith(
        new GetMyOrdersQuery(
          mockUser.id,
          'ACC-00000001',
          'INS-00000001',
          OrderStatus.FILLED,
          'buy',
          undefined,
          undefined,
          undefined,
          undefined,
          undefined,
          undefined,
        ),
      );
    });

    it('should support date range filtering', async () => {
      const query: QueryOrdersDto = {
        fromDate: '2024-01-01',
        toDate: '2024-01-31',
      };

      queryBus.execute.mockResolvedValue(mockPaginatedOrders);

      await controller.getMyOrders(mockRequest, query);

      expect(queryBus.execute).toHaveBeenCalled();
    });
  });

  describe('getOpenOrders', () => {
    it('should return open orders', async () => {
      queryBus.execute.mockResolvedValue({ orders: [mockOrder] });

      const result = await controller.getOpenOrders(mockRequest);

      expect(result.orders).toHaveLength(1);
      expect(queryBus.execute).toHaveBeenCalledWith(
        new GetOpenOrdersQuery(mockUser.id, undefined),
      );
    });

    it('should filter by account id', async () => {
      queryBus.execute.mockResolvedValue({ orders: [] });

      await controller.getOpenOrders(mockRequest, 'ACC-00000001');

      expect(queryBus.execute).toHaveBeenCalledWith(
        new GetOpenOrdersQuery(mockUser.id, 'ACC-00000001'),
      );
    });
  });

  describe('getOrderById', () => {
    it('should return order by id', async () => {
      queryBus.execute.mockResolvedValue(mockOrder);

      const result = await controller.getOrderById('ORD-00000001', mockRequest);

      expect(result.id).toBe('ORD-00000001');
      expect(queryBus.execute).toHaveBeenCalledWith(
        new GetOrderByIdQuery('ORD-00000001', mockUser.id),
      );
    });

    it('should propagate not found errors', async () => {
      queryBus.execute.mockRejectedValue(new Error('Order not found'));

      await expect(
        controller.getOrderById('ORD-99999999', mockRequest),
      ).rejects.toThrow('Order not found');
    });
  });

  describe('cancelOrder', () => {
    it('should cancel order successfully', async () => {
      const mockResult = {
        orderId: 'ORD-00000001',
        transRefCode: 'TXN-00000001',
        previousStatus: 'PENDING',
        currentStatus: 'CANCELLED',
        message: 'Order cancelled successfully',
      };

      commandBus.execute.mockResolvedValue(mockResult);

      const result = await controller.cancelOrder('ORD-00000001', mockRequest);

      expect(result.currentStatus).toBe('CANCELLED');
      expect(commandBus.execute).toHaveBeenCalledWith(
        new CancelOrderCommand(
          'ORD-00000001',
          mockUser.id,
          mockUser.username,
          mockRequest.ip,
        ),
      );
    });

    it('should propagate cancel errors', async () => {
      commandBus.execute.mockRejectedValue(
        new Error('Order cannot be cancelled'),
      );

      await expect(
        controller.cancelOrder('ORD-00000001', mockRequest),
      ).rejects.toThrow('Order cannot be cancelled');
    });
  });
});

describe('AccountTradingController', () => {
  let controller: AccountTradingController;
  let queryBus: jest.Mocked<QueryBus>;

  const mockUser = {
    id: 'USR-00000001',
    username: 'testuser',
  };

  const mockRequest = {
    user: mockUser,
  };

  beforeEach(async () => {
    const setup = await setupControllerTest(AccountTradingController);
    controller = setup.controller;
    queryBus = setup.queryBus;
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('getAccountHoldings', () => {
    it('should return account holdings', async () => {
      const mockHoldings = {
        accountId: 'ACC-00000001',
        holdings: [],
        totalMarketValue: '10000.00',
        totalCostBasis: '9000.00',
        totalUnrealizedPL: '1000.00',
        totalUnrealizedPLPercent: '11.11',
        currency: 'SGD',
      };

      queryBus.execute.mockResolvedValue(mockHoldings);

      const result = await controller.getAccountHoldings(
        'ACC-00000001',
        mockRequest,
      );

      expect(result.accountId).toBe('ACC-00000001');
      expect(queryBus.execute).toHaveBeenCalledWith(
        new GetAccountHoldingsQuery('ACC-00000001', mockUser.id),
      );
    });
  });

  describe('getAccountBalances', () => {
    it('should return account balances', async () => {
      const mockBalances = {
        accountId: 'ACC-00000001',
        balances: [],
        totalInBaseCurrency: '5000.00',
        baseCurrency: 'SGD',
      };

      queryBus.execute.mockResolvedValue(mockBalances);

      const result = await controller.getAccountBalances(
        'ACC-00000001',
        mockRequest,
      );

      expect(result.accountId).toBe('ACC-00000001');
      expect(queryBus.execute).toHaveBeenCalledWith(
        new GetAccountBalancesQuery('ACC-00000001', mockUser.id),
      );
    });
  });

  describe('getAccountSummary', () => {
    it('should return account summary', async () => {
      const mockSummary = {
        accountId: 'ACC-00000001',
        accountName: 'Test Account',
        totalValue: '15000.00',
        cashBalance: '5000.00',
        holdingsValue: '10000.00',
        totalCostBasis: '9000.00',
        totalUnrealizedPL: '1000.00',
        totalUnrealizedPLPercent: '11.11',
        holdingsCount: 5,
        openOrdersCount: 2,
        currency: 'SGD',
      };

      queryBus.execute.mockResolvedValue(mockSummary);

      const result = await controller.getAccountSummary(
        'ACC-00000001',
        mockRequest,
      );

      expect(result.accountId).toBe('ACC-00000001');
      expect(result.totalValue).toBe('15000.00');
      expect(queryBus.execute).toHaveBeenCalledWith(
        new GetAccountSummaryQuery('ACC-00000001', mockUser.id),
      );
    });
  });
});
