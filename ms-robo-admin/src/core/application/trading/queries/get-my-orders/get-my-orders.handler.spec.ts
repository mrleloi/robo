import { GetMyOrdersHandler } from './get-my-orders.handler';
import { GetMyOrdersQuery } from './get-my-orders.query';
import { GetMyOrdersResult } from './get-my-orders.result';
import {
  AccountRepository,
  AccountWithPortfolioData,
} from '@persistence/repositories/abstracts/account.repository';
import {
  AccountMovementRepository,
  PaginatedResult,
} from '@persistence/repositories/abstracts/account-movement.repository';
import {
  AccountMovementEntity,
  OrderStatus,
  TradeSource,
  RiskLevel,
  EntityStatus,
} from '@persistence/entities';
import { Decimal } from 'decimal.js';

describe('GetMyOrdersHandler', () => {
  let handler: GetMyOrdersHandler;
  let accountRepository: jest.Mocked<AccountRepository>;
  let movementRepository: jest.Mocked<AccountMovementRepository>;

  const mockDate = new Date('2024-01-15T10:00:00Z');
  const mockDueDate = new Date('2024-01-17T10:00:00Z');

  const mockAccountsWithPortfolios: AccountWithPortfolioData[] = [
    {
      id: 'ACC-00000001',
      name: 'Main Account',
      status: EntityStatus.ACTIVE,
      portfolio: {
        id: 'PRT-00000001',
        name: 'Growth Portfolio',
        riskLevel: RiskLevel.MEDIUM,
      },
    },
    {
      id: 'ACC-00000002',
      name: 'Secondary Account',
      status: EntityStatus.ACTIVE,
      portfolio: null,
    },
  ];

  const createMockMovement = (
    overrides: Partial<AccountMovementEntity> = {},
  ): AccountMovementEntity => {
    const movement = new AccountMovementEntity();
    Object.assign(movement, {
      id: 'MOV-00000001',
      transRefCode: 'TRX-001',
      accountId: 'ACC-00000001',
      instrumentId: 'INS-00000001',
      transCode: 'BUY',
      transSubCode: 'MARKET',
      quantity: new Decimal(100),
      fPrice: new Decimal(50.25),
      fAmount: new Decimal(5025),
      fCurrency: 'SGD',
      transStatus: OrderStatus.PENDING,
      lastBizDate: mockDate,
      dueDate: mockDueDate,
      createdAt: mockDate,
      updatedAt: mockDate,
      tradeSource: TradeSource.INTERNAL,
      instrument: {
        id: 'INS-00000001',
        name: 'Apple Inc',
        shortName: 'AAPL',
      } as any,
      ...overrides,
    });
    return movement;
  };

  const mockMovements: AccountMovementEntity[] = [
    createMockMovement({
      id: 'MOV-00000001',
      transRefCode: 'TRX-001',
      transCode: 'BUY',
      transStatus: OrderStatus.PENDING,
    }),
    createMockMovement({
      id: 'MOV-00000002',
      transRefCode: 'TRX-002',
      accountId: 'ACC-00000001',
      instrumentId: 'INS-00000002',
      transCode: 'SELL',
      transSubCode: 'LIMIT',
      quantity: new Decimal(50),
      fPrice: new Decimal(75.5),
      fAmount: new Decimal(3775),
      transStatus: OrderStatus.FILLED,
      instrument: {
        id: 'INS-00000002',
        name: 'Google LLC',
        shortName: 'GOOGL',
      } as any,
    }),
  ];

  const mockPaginatedResult: PaginatedResult<AccountMovementEntity> = {
    data: mockMovements,
    total: 2,
    page: 1,
    limit: 20,
    totalPages: 1,
  };

  beforeEach(() => {
    accountRepository = {
      findById: jest.fn(),
      findByName: jest.fn(),
      findByAgent: jest.fn(),
      findByStatus: jest.fn(),
      findDefaultByUserId: jest.fn(),
      isOwnedByUser: jest.fn(),
      findByUserIdWithPortfolios: jest.fn(),
      findAll: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      softDelete: jest.fn(),
    } as jest.Mocked<AccountRepository>;

    movementRepository = {
      findById: jest.fn(),
      findByTransRefCode: jest.fn(),
      findByAccount: jest.fn(),
      findByAccountWithFilters: jest.fn(),
      findOpenOrders: jest.fn(),
      findByAccountAndInstrument: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      updateStatus: jest.fn(),
    } as jest.Mocked<AccountMovementRepository>;

    handler = new GetMyOrdersHandler(accountRepository, movementRepository);
  });

  describe('execute', () => {
    it('should return orders with pagination for user with accounts', async () => {
      // Arrange
      const query = new GetMyOrdersQuery('USR-00000001');
      accountRepository.findByUserIdWithPortfolios.mockResolvedValue(
        mockAccountsWithPortfolios,
      );
      movementRepository.findByAccountWithFilters.mockResolvedValue(
        mockPaginatedResult,
      );

      // Act
      const result = await handler.execute(query);

      // Assert
      expect(result).toBeInstanceOf(GetMyOrdersResult);
      expect(result.items).toHaveLength(2);
      expect(result.total).toBe(2);
      expect(result.page).toBe(1);
      expect(result.limit).toBe(20);
      expect(result.totalPages).toBe(1);
      expect(accountRepository.findByUserIdWithPortfolios).toHaveBeenCalledWith(
        'USR-00000001',
      );
      expect(movementRepository.findByAccountWithFilters).toHaveBeenCalledWith(
        {
          accountIds: ['ACC-00000001', 'ACC-00000002'],
          instrumentId: undefined,
          transStatus: undefined,
          transCode: undefined,
          fromDate: undefined,
          toDate: undefined,
        },
        {
          page: 1,
          limit: 20,
          sortBy: 'createdAt',
          sortOrder: 'DESC',
        },
      );
    });

    it('should return empty result when user has no accounts', async () => {
      // Arrange
      const query = new GetMyOrdersQuery('USR-00000001');
      accountRepository.findByUserIdWithPortfolios.mockResolvedValue([]);

      // Act
      const result = await handler.execute(query);

      // Assert
      expect(result).toBeInstanceOf(GetMyOrdersResult);
      expect(result.items).toEqual([]);
      expect(result.total).toBe(0);
      expect(result.page).toBe(1);
      expect(result.limit).toBe(20);
      expect(result.totalPages).toBe(0);
      expect(
        movementRepository.findByAccountWithFilters,
      ).not.toHaveBeenCalled();
    });

    it('should filter by specific account when accountId is provided', async () => {
      // Arrange
      const query = new GetMyOrdersQuery('USR-00000001', 'ACC-00000001');
      accountRepository.findByUserIdWithPortfolios.mockResolvedValue(
        mockAccountsWithPortfolios,
      );
      movementRepository.findByAccountWithFilters.mockResolvedValue({
        ...mockPaginatedResult,
        data: [mockMovements[0]],
        total: 1,
      });

      // Act
      const result = await handler.execute(query);

      // Assert
      expect(result.items).toHaveLength(1);
      expect(movementRepository.findByAccountWithFilters).toHaveBeenCalledWith(
        expect.objectContaining({
          accountIds: ['ACC-00000001'],
        }),
        expect.any(Object),
      );
    });

    it('should return empty result when requested account is not owned by user', async () => {
      // Arrange
      const query = new GetMyOrdersQuery('USR-00000001', 'ACC-99999999');
      accountRepository.findByUserIdWithPortfolios.mockResolvedValue(
        mockAccountsWithPortfolios,
      );

      // Act
      const result = await handler.execute(query);

      // Assert
      expect(result.items).toEqual([]);
      expect(result.total).toBe(0);
      expect(
        movementRepository.findByAccountWithFilters,
      ).not.toHaveBeenCalled();
    });

    it('should filter by instrumentId', async () => {
      // Arrange
      const query = new GetMyOrdersQuery(
        'USR-00000001',
        undefined,
        'INS-00000001',
      );
      accountRepository.findByUserIdWithPortfolios.mockResolvedValue(
        mockAccountsWithPortfolios,
      );
      movementRepository.findByAccountWithFilters.mockResolvedValue({
        ...mockPaginatedResult,
        data: [mockMovements[0]],
        total: 1,
      });

      // Act
      await handler.execute(query);

      // Assert
      expect(movementRepository.findByAccountWithFilters).toHaveBeenCalledWith(
        expect.objectContaining({
          instrumentId: 'INS-00000001',
        }),
        expect.any(Object),
      );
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
        mockAccountsWithPortfolios,
      );
      movementRepository.findByAccountWithFilters.mockResolvedValue({
        ...mockPaginatedResult,
        data: [mockMovements[0]],
        total: 1,
      });

      // Act
      await handler.execute(query);

      // Assert
      expect(movementRepository.findByAccountWithFilters).toHaveBeenCalledWith(
        expect.objectContaining({
          transStatus: OrderStatus.PENDING,
        }),
        expect.any(Object),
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
        mockAccountsWithPortfolios,
      );
      movementRepository.findByAccountWithFilters.mockResolvedValue({
        ...mockPaginatedResult,
        data: [mockMovements[0]],
        total: 1,
      });

      // Act
      await handler.execute(query);

      // Assert
      expect(movementRepository.findByAccountWithFilters).toHaveBeenCalledWith(
        expect.objectContaining({
          transCode: 'BUY',
        }),
        expect.any(Object),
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
        mockAccountsWithPortfolios,
      );
      movementRepository.findByAccountWithFilters.mockResolvedValue(
        mockPaginatedResult,
      );

      // Act
      await handler.execute(query);

      // Assert
      expect(movementRepository.findByAccountWithFilters).toHaveBeenCalledWith(
        expect.objectContaining({
          fromDate,
          toDate,
        }),
        expect.any(Object),
      );
    });

    it('should handle custom pagination options', async () => {
      // Arrange
      const query = new GetMyOrdersQuery(
        'USR-00000001',
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        2,
        50,
        'lastBizDate',
        'ASC',
      );
      accountRepository.findByUserIdWithPortfolios.mockResolvedValue(
        mockAccountsWithPortfolios,
      );
      movementRepository.findByAccountWithFilters.mockResolvedValue({
        data: [],
        total: 0,
        page: 2,
        limit: 50,
        totalPages: 0,
      });

      // Act
      const result = await handler.execute(query);

      // Assert
      expect(movementRepository.findByAccountWithFilters).toHaveBeenCalledWith(
        expect.any(Object),
        {
          page: 2,
          limit: 50,
          sortBy: 'lastBizDate',
          sortOrder: 'ASC',
        },
      );
      expect(result.page).toBe(2);
      expect(result.limit).toBe(50);
    });

    it('should map movement entity to order item correctly', async () => {
      // Arrange
      const query = new GetMyOrdersQuery('USR-00000001');
      accountRepository.findByUserIdWithPortfolios.mockResolvedValue(
        mockAccountsWithPortfolios,
      );
      movementRepository.findByAccountWithFilters.mockResolvedValue({
        data: [mockMovements[0]],
        total: 1,
        page: 1,
        limit: 20,
        totalPages: 1,
      });

      // Act
      const result = await handler.execute(query);

      // Assert
      expect(result.items).toHaveLength(1);
      const item = result.items[0];
      expect(item.id).toBe('MOV-00000001');
      expect(item.transRefCode).toBe('TRX-001');
      expect(item.accountId).toBe('ACC-00000001');
      expect(item.instrumentId).toBe('INS-00000001');
      expect(item.instrumentName).toBe('Apple Inc');
      expect(item.instrumentSymbol).toBe('AAPL');
      expect(item.side).toBe('buy');
      expect(item.orderType).toBe('market');
      expect(item.quantity).toBe(100);
      expect(item.price).toBe(50.25);
      expect(item.amount).toBe(5025);
      expect(item.currency).toBe('SGD');
      expect(item.status).toBe(OrderStatus.PENDING);
    });

    it('should handle movement with null instrument gracefully', async () => {
      // Arrange
      const movementWithoutInstrument = createMockMovement({
        id: 'MOV-00000003',
        instrumentId: null,
        instrument: undefined,
      });
      const query = new GetMyOrdersQuery('USR-00000001');
      accountRepository.findByUserIdWithPortfolios.mockResolvedValue(
        mockAccountsWithPortfolios,
      );
      movementRepository.findByAccountWithFilters.mockResolvedValue({
        data: [movementWithoutInstrument],
        total: 1,
        page: 1,
        limit: 20,
        totalPages: 1,
      });

      // Act
      const result = await handler.execute(query);

      // Assert
      expect(result.items).toHaveLength(1);
      expect(result.items[0].instrumentId).toBe('');
      expect(result.items[0].instrumentName).toBe('');
      expect(result.items[0].instrumentSymbol).toBe('');
    });

    it('should handle movement with null numeric values gracefully', async () => {
      // Arrange
      const movementWithNullValues = createMockMovement({
        id: 'MOV-00000004',
        quantity: null,
        fPrice: null,
        fAmount: null,
        transCode: null,
        transSubCode: null,
      });
      const query = new GetMyOrdersQuery('USR-00000001');
      accountRepository.findByUserIdWithPortfolios.mockResolvedValue(
        mockAccountsWithPortfolios,
      );
      movementRepository.findByAccountWithFilters.mockResolvedValue({
        data: [movementWithNullValues],
        total: 1,
        page: 1,
        limit: 20,
        totalPages: 1,
      });

      // Act
      const result = await handler.execute(query);

      // Assert
      expect(result.items).toHaveLength(1);
      expect(result.items[0].quantity).toBe(0);
      expect(result.items[0].price).toBe(0);
      expect(result.items[0].amount).toBe(0);
      expect(result.items[0].side).toBe('');
      expect(result.items[0].orderType).toBe('market');
    });

    it('should return empty array when no orders found', async () => {
      // Arrange
      const query = new GetMyOrdersQuery('USR-00000001');
      accountRepository.findByUserIdWithPortfolios.mockResolvedValue(
        mockAccountsWithPortfolios,
      );
      movementRepository.findByAccountWithFilters.mockResolvedValue({
        data: [],
        total: 0,
        page: 1,
        limit: 20,
        totalPages: 0,
      });

      // Act
      const result = await handler.execute(query);

      // Assert
      expect(result.items).toEqual([]);
      expect(result.total).toBe(0);
      expect(result.totalPages).toBe(0);
    });

    it('should apply all filters together', async () => {
      // Arrange
      const fromDate = new Date('2024-01-01');
      const toDate = new Date('2024-01-31');
      const query = new GetMyOrdersQuery(
        'USR-00000001',
        'ACC-00000001',
        'INS-00000001',
        OrderStatus.FILLED,
        'sell',
        fromDate,
        toDate,
        1,
        10,
        'amount',
        'DESC',
      );
      accountRepository.findByUserIdWithPortfolios.mockResolvedValue(
        mockAccountsWithPortfolios,
      );
      movementRepository.findByAccountWithFilters.mockResolvedValue({
        data: [],
        total: 0,
        page: 1,
        limit: 10,
        totalPages: 0,
      });

      // Act
      await handler.execute(query);

      // Assert
      expect(movementRepository.findByAccountWithFilters).toHaveBeenCalledWith(
        {
          accountIds: ['ACC-00000001'],
          instrumentId: 'INS-00000001',
          transStatus: OrderStatus.FILLED,
          transCode: 'SELL',
          fromDate,
          toDate,
        },
        {
          page: 1,
          limit: 10,
          sortBy: 'amount',
          sortOrder: 'DESC',
        },
      );
    });
  });
});
