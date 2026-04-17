import { GetOpenOrdersHandler } from './get-open-orders.handler';
import { GetOpenOrdersQuery } from './get-open-orders.query';
import { GetOpenOrdersResult } from './get-open-orders.result';
import {
  AccountRepository,
  AccountMovementRepository,
  AccountWithPortfolioData,
} from '@persistence/repositories';
import {
  AccountMovementEntity,
  OrderStatus,
  TradeSource,
  RiskLevel,
  EntityStatus,
} from '@persistence/entities';
import { Decimal } from 'decimal.js';

describe('GetOpenOrdersHandler', () => {
  let handler: GetOpenOrdersHandler;
  let accountRepository: jest.Mocked<AccountRepository>;
  let movementRepository: jest.Mocked<AccountMovementRepository>;

  const mockAccounts: AccountWithPortfolioData[] = [
    {
      id: 'ACC-00000001',
      name: 'Test Account 1',
      status: EntityStatus.ACTIVE,
      portfolio: {
        id: 'PORT-00000001',
        name: 'Growth Portfolio',
        riskLevel: RiskLevel.MEDIUM,
      },
    },
    {
      id: 'ACC-00000002',
      name: 'Test Account 2',
      status: EntityStatus.ACTIVE,
      portfolio: null,
    },
  ];

  const mockOrderDate1 = new Date('2024-01-15T10:00:00Z');
  const mockOrderDate2 = new Date('2024-01-16T10:00:00Z');
  const mockDueDate = new Date('2024-01-20T10:00:00Z');

  const mockMovements: Partial<AccountMovementEntity>[] = [
    {
      id: 'MOV-00000001',
      transRefCode: 'REF001',
      accountId: 'ACC-00000001',
      instrumentId: 'INS-00000001',
      instrument: {
        id: 'INS-00000001',
        name: 'Test Instrument',
        shortName: 'TEST',
      } as any,
      transCode: 'BUY',
      transSubCode: 'MARKET',
      quantity: new Decimal(100),
      fPrice: new Decimal(10.5),
      fAmount: new Decimal(1050),
      fCurrency: 'SGD',
      transStatus: OrderStatus.PENDING,
      lastBizDate: mockOrderDate1,
      dueDate: mockDueDate,
      tradeSource: TradeSource.INTERNAL,
    },
    {
      id: 'MOV-00000002',
      transRefCode: 'REF002',
      accountId: 'ACC-00000001',
      instrumentId: 'INS-00000002',
      instrument: {
        id: 'INS-00000002',
        name: 'Another Instrument',
        shortName: 'ANOT',
      } as any,
      transCode: 'SELL',
      transSubCode: 'LIMIT',
      quantity: new Decimal(50),
      fPrice: new Decimal(20),
      fAmount: new Decimal(1000),
      fCurrency: 'USD',
      transStatus: OrderStatus.NEW,
      lastBizDate: mockOrderDate2,
      dueDate: mockDueDate,
      tradeSource: TradeSource.INTERNAL,
    },
  ];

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

    handler = new GetOpenOrdersHandler(accountRepository, movementRepository);
  });

  describe('execute', () => {
    it('should return open orders for user accounts', async () => {
      // Arrange
      const query = new GetOpenOrdersQuery('USR-00000001');
      accountRepository.findByUserIdWithPortfolios.mockResolvedValue(
        mockAccounts,
      );
      movementRepository.findOpenOrders.mockResolvedValueOnce(
        mockMovements as AccountMovementEntity[],
      );
      movementRepository.findOpenOrders.mockResolvedValueOnce([]);

      // Act
      const result = await handler.execute(query);

      // Assert
      expect(result).toBeInstanceOf(GetOpenOrdersResult);
      expect(result.orders).toHaveLength(2);
      expect(accountRepository.findByUserIdWithPortfolios).toHaveBeenCalledWith(
        'USR-00000001',
      );
      expect(movementRepository.findOpenOrders).toHaveBeenCalledWith(
        'ACC-00000001',
      );
      expect(movementRepository.findOpenOrders).toHaveBeenCalledWith(
        'ACC-00000002',
      );
    });

    it('should return empty array when user has no accounts', async () => {
      // Arrange
      const query = new GetOpenOrdersQuery('USR-00000001');
      accountRepository.findByUserIdWithPortfolios.mockResolvedValue([]);

      // Act
      const result = await handler.execute(query);

      // Assert
      expect(result).toBeInstanceOf(GetOpenOrdersResult);
      expect(result.orders).toEqual([]);
      expect(movementRepository.findOpenOrders).not.toHaveBeenCalled();
    });

    it('should filter by specific account when accountId is provided', async () => {
      // Arrange
      const query = new GetOpenOrdersQuery('USR-00000001', 'ACC-00000001');
      accountRepository.findByUserIdWithPortfolios.mockResolvedValue(
        mockAccounts,
      );
      movementRepository.findOpenOrders.mockResolvedValue([
        mockMovements[0],
      ] as AccountMovementEntity[]);

      // Act
      const result = await handler.execute(query);

      // Assert
      expect(result.orders).toHaveLength(1);
      expect(result.orders[0].accountId).toBe('ACC-00000001');
      expect(movementRepository.findOpenOrders).toHaveBeenCalledTimes(1);
      expect(movementRepository.findOpenOrders).toHaveBeenCalledWith(
        'ACC-00000001',
      );
    });

    it('should return empty array when accountId does not belong to user', async () => {
      // Arrange
      const query = new GetOpenOrdersQuery('USR-00000001', 'ACC-00000999');
      accountRepository.findByUserIdWithPortfolios.mockResolvedValue(
        mockAccounts,
      );

      // Act
      const result = await handler.execute(query);

      // Assert
      expect(result.orders).toEqual([]);
      expect(movementRepository.findOpenOrders).not.toHaveBeenCalled();
    });

    it('should map order fields correctly', async () => {
      // Arrange
      const query = new GetOpenOrdersQuery('USR-00000001', 'ACC-00000001');
      accountRepository.findByUserIdWithPortfolios.mockResolvedValue(
        mockAccounts,
      );
      movementRepository.findOpenOrders.mockResolvedValue([
        mockMovements[0],
      ] as AccountMovementEntity[]);

      // Act
      const result = await handler.execute(query);

      // Assert
      expect(result.orders[0]).toEqual({
        id: 'MOV-00000001',
        transRefCode: 'REF001',
        accountId: 'ACC-00000001',
        accountName: 'Test Account 1',
        instrumentId: 'INS-00000001',
        instrumentName: 'Test Instrument',
        instrumentSymbol: 'TEST',
        side: 'buy',
        orderType: 'market',
        quantity: 100,
        price: 10.5,
        amount: 1050,
        currency: 'SGD',
        status: OrderStatus.PENDING,
        orderDate: mockOrderDate1,
        settlementDate: mockDueDate,
      });
    });

    it('should sort orders by date descending', async () => {
      // Arrange
      const query = new GetOpenOrdersQuery('USR-00000001', 'ACC-00000001');
      accountRepository.findByUserIdWithPortfolios.mockResolvedValue(
        mockAccounts,
      );
      movementRepository.findOpenOrders.mockResolvedValue(
        mockMovements as AccountMovementEntity[],
      );

      // Act
      const result = await handler.execute(query);

      // Assert
      expect(result.orders).toHaveLength(2);
      // Second movement has later date, should be first
      expect(result.orders[0].transRefCode).toBe('REF002');
      expect(result.orders[1].transRefCode).toBe('REF001');
    });

    it('should handle orders with missing instrument data', async () => {
      // Arrange
      const movementWithoutInstrument: Partial<AccountMovementEntity> = {
        id: 'MOV-00000003',
        transRefCode: 'REF003',
        accountId: 'ACC-00000001',
        instrumentId: null,
        instrument: undefined,
        transCode: null,
        transSubCode: null,
        quantity: null,
        fPrice: null,
        fAmount: null,
        fCurrency: null,
        transStatus: OrderStatus.PENDING,
        lastBizDate: mockOrderDate1,
        dueDate: null,
        tradeSource: TradeSource.INTERNAL,
      };

      const query = new GetOpenOrdersQuery('USR-00000001', 'ACC-00000001');
      accountRepository.findByUserIdWithPortfolios.mockResolvedValue(
        mockAccounts,
      );
      movementRepository.findOpenOrders.mockResolvedValue([
        movementWithoutInstrument,
      ] as AccountMovementEntity[]);

      // Act
      const result = await handler.execute(query);

      // Assert
      expect(result.orders[0]).toEqual({
        id: 'MOV-00000003',
        transRefCode: 'REF003',
        accountId: 'ACC-00000001',
        accountName: 'Test Account 1',
        instrumentId: '',
        instrumentName: '',
        instrumentSymbol: '',
        side: '',
        orderType: 'market',
        quantity: 0,
        price: 0,
        amount: 0,
        currency: 'SGD',
        status: OrderStatus.PENDING,
        orderDate: mockOrderDate1,
        settlementDate: expect.any(Date),
      });
    });

    it('should handle orders with missing account name', async () => {
      // Arrange
      const accountsWithNullName: AccountWithPortfolioData[] = [
        {
          id: 'ACC-00000001',
          name: null,
          status: EntityStatus.ACTIVE,
          portfolio: null,
        },
      ];

      const query = new GetOpenOrdersQuery('USR-00000001', 'ACC-00000001');
      accountRepository.findByUserIdWithPortfolios.mockResolvedValue(
        accountsWithNullName,
      );
      movementRepository.findOpenOrders.mockResolvedValue([
        mockMovements[0],
      ] as AccountMovementEntity[]);

      // Act
      const result = await handler.execute(query);

      // Assert
      expect(result.orders[0].accountName).toBe('');
    });

    it('should aggregate orders from multiple accounts', async () => {
      // Arrange
      const movementForAccount2: Partial<AccountMovementEntity> = {
        id: 'MOV-00000003',
        transRefCode: 'REF003',
        accountId: 'ACC-00000002',
        instrumentId: 'INS-00000003',
        instrument: {
          id: 'INS-00000003',
          name: 'Third Instrument',
          shortName: 'THD',
        } as any,
        transCode: 'BUY',
        transSubCode: 'MARKET',
        quantity: new Decimal(200),
        fPrice: new Decimal(5),
        fAmount: new Decimal(1000),
        fCurrency: 'SGD',
        transStatus: OrderStatus.NEW,
        lastBizDate: new Date('2024-01-14T10:00:00Z'),
        dueDate: mockDueDate,
        tradeSource: TradeSource.INTERNAL,
      };

      const query = new GetOpenOrdersQuery('USR-00000001');
      accountRepository.findByUserIdWithPortfolios.mockResolvedValue(
        mockAccounts,
      );
      movementRepository.findOpenOrders.mockResolvedValueOnce([
        mockMovements[0],
      ] as AccountMovementEntity[]);
      movementRepository.findOpenOrders.mockResolvedValueOnce([
        movementForAccount2,
      ] as AccountMovementEntity[]);

      // Act
      const result = await handler.execute(query);

      // Assert
      expect(result.orders).toHaveLength(2);
      expect(movementRepository.findOpenOrders).toHaveBeenCalledTimes(2);
      // Verify orders are sorted by date (most recent first)
      expect(result.orders[0].transRefCode).toBe('REF001');
      expect(result.orders[1].transRefCode).toBe('REF003');
    });

    it('should return empty array when no open orders exist', async () => {
      // Arrange
      const query = new GetOpenOrdersQuery('USR-00000001');
      accountRepository.findByUserIdWithPortfolios.mockResolvedValue(
        mockAccounts,
      );
      movementRepository.findOpenOrders.mockResolvedValue([]);

      // Act
      const result = await handler.execute(query);

      // Assert
      expect(result.orders).toEqual([]);
    });
  });
});
