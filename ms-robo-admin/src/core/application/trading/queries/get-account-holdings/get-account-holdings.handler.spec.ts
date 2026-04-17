import Decimal from 'decimal.js';
import { GetAccountHoldingsHandler } from './get-account-holdings.handler';
import { GetAccountHoldingsQuery } from './get-account-holdings.query';
import {
  AccountRepository,
  AccountHoldingRepository,
  HoldingWithValuation,
} from '@persistence/repositories';
import { AccountAccessDeniedForOrderError } from '@core/domain/trading/errors';
import { AccountHoldingEntity, TradeSource } from '@persistence/entities';

describe('GetAccountHoldingsHandler', () => {
  let handler: GetAccountHoldingsHandler;
  let accountRepository: jest.Mocked<AccountRepository>;
  let holdingRepository: jest.Mocked<AccountHoldingRepository>;

  const mockAccountId = 'ACC-00000001';
  const mockUserId = 'USR-00000001';

  const createMockHolding = (
    id: string,
    instrumentId: string,
    quantity: number,
    fValue: number,
    instrument?: Partial<{
      name: string;
      shortName: string;
      assetClass: string;
      market: string;
    }>,
    fCurrency = 'SGD',
  ): AccountHoldingEntity => {
    const holding = {
      id,
      instrumentId,
      accountId: mockAccountId,
      tradeSource: TradeSource.INTERNAL,
      lastBizDate: new Date(),
      counterParty: null,
      fCurrency,
      bCurrency: 'SGD',
      fbCurrRate: new Decimal(1),
      quantity: new Decimal(quantity),
      fLastDonePrice: new Decimal(10),
      bLastDonePrice: new Decimal(10),
      fValue: new Decimal(fValue),
      bValue: new Decimal(fValue),
      importCode: null,
      instrument: instrument
        ? {
            id: instrumentId,
            name: instrument.name || '',
            shortName: instrument.shortName || '',
            assetClass: instrument.assetClass || '',
            market: instrument.market || '',
          }
        : undefined,
    } as AccountHoldingEntity;
    return holding;
  };

  const mockHoldingsWithValuation: HoldingWithValuation[] = [
    {
      holding: createMockHolding('HOLD-001', 'INST-001', 100, 1000, {
        name: 'Apple Inc',
        shortName: 'AAPL',
        assetClass: 'EQUITY',
        market: 'US',
      }),
      latestPrice: new Decimal(15),
      marketValue: new Decimal(1500),
      unrealizedPL: new Decimal(500),
      unrealizedPLPercent: 50,
    },
    {
      holding: createMockHolding('HOLD-002', 'INST-002', 50, 500, {
        name: 'Google LLC',
        shortName: 'GOOGL',
        assetClass: 'EQUITY',
        market: 'US',
      }),
      latestPrice: new Decimal(12),
      marketValue: new Decimal(600),
      unrealizedPL: new Decimal(100),
      unrealizedPLPercent: 20,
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

    holdingRepository = {
      findById: jest.fn(),
      findByAccount: jest.fn(),
      findByAccountAndInstrument: jest.fn(),
      findByInstrument: jest.fn(),
      findAll: jest.fn(),
      findByAccountWithValuation: jest.fn(),
      getTotalHoldingsValue: jest.fn(),
      create: jest.fn(),
      createMany: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    } as jest.Mocked<AccountHoldingRepository>;

    handler = new GetAccountHoldingsHandler(
      accountRepository,
      holdingRepository,
    );
  });

  describe('execute', () => {
    it('should return holdings with calculated totals when user has access', async () => {
      // Arrange
      const query = new GetAccountHoldingsQuery(mockAccountId, mockUserId);
      accountRepository.isOwnedByUser.mockResolvedValue(true);
      holdingRepository.findByAccountWithValuation.mockResolvedValue(
        mockHoldingsWithValuation,
      );

      // Act
      const result = await handler.execute(query);

      // Assert
      expect(accountRepository.isOwnedByUser).toHaveBeenCalledWith(
        mockAccountId,
        mockUserId,
      );
      expect(holdingRepository.findByAccountWithValuation).toHaveBeenCalledWith(
        mockAccountId,
      );
      expect(result.accountId).toBe(mockAccountId);
      expect(result.holdings).toHaveLength(2);
      expect(result.totalMarketValue).toBe(2100);
      expect(result.totalCostBasis).toBe(1500);
      expect(result.totalUnrealizedPL).toBe(600);
      expect(result.currency).toBe('SGD');
    });

    it('should throw AccountAccessDeniedForOrderError when user does not have access', async () => {
      // Arrange
      const query = new GetAccountHoldingsQuery(mockAccountId, mockUserId);
      accountRepository.isOwnedByUser.mockResolvedValue(false);

      // Act & Assert
      await expect(handler.execute(query)).rejects.toThrow(
        AccountAccessDeniedForOrderError,
      );
      expect(accountRepository.isOwnedByUser).toHaveBeenCalledWith(
        mockAccountId,
        mockUserId,
      );
      expect(
        holdingRepository.findByAccountWithValuation,
      ).not.toHaveBeenCalled();
    });

    it('should return empty holdings array when account has no holdings', async () => {
      // Arrange
      const query = new GetAccountHoldingsQuery(mockAccountId, mockUserId);
      accountRepository.isOwnedByUser.mockResolvedValue(true);
      holdingRepository.findByAccountWithValuation.mockResolvedValue([]);

      // Act
      const result = await handler.execute(query);

      // Assert
      expect(result.holdings).toEqual([]);
      expect(result.totalMarketValue).toBe(0);
      expect(result.totalCostBasis).toBe(0);
      expect(result.totalUnrealizedPL).toBe(0);
      expect(result.totalUnrealizedPLPercent).toBeNull();
    });

    it('should calculate correct weight percentages based on market value', async () => {
      // Arrange
      const query = new GetAccountHoldingsQuery(mockAccountId, mockUserId);
      accountRepository.isOwnedByUser.mockResolvedValue(true);
      holdingRepository.findByAccountWithValuation.mockResolvedValue(
        mockHoldingsWithValuation,
      );

      // Act
      const result = await handler.execute(query);

      // Assert
      // Total market value: 1500 + 600 = 2100
      // Weight for AAPL: (1500 / 2100) * 100 = ~71.43%
      // Weight for GOOGL: (600 / 2100) * 100 = ~28.57%
      expect(result.holdings[0].weight).toBeCloseTo(71.43, 1);
      expect(result.holdings[1].weight).toBeCloseTo(28.57, 1);
    });

    it('should handle holdings with null market value', async () => {
      // Arrange
      const holdingWithNullMarketValue: HoldingWithValuation[] = [
        {
          holding: createMockHolding('HOLD-003', 'INST-003', 100, 1000, {
            name: 'Test Stock',
            shortName: 'TEST',
            assetClass: 'EQUITY',
            market: 'US',
          }),
          latestPrice: null,
          marketValue: null,
          unrealizedPL: null,
          unrealizedPLPercent: null,
        },
      ];
      const query = new GetAccountHoldingsQuery(mockAccountId, mockUserId);
      accountRepository.isOwnedByUser.mockResolvedValue(true);
      holdingRepository.findByAccountWithValuation.mockResolvedValue(
        holdingWithNullMarketValue,
      );

      // Act
      const result = await handler.execute(query);

      // Assert
      expect(result.holdings[0].marketValue).toBeNull();
      expect(result.holdings[0].latestPrice).toBeNull();
      expect(result.holdings[0].unrealizedPL).toBeNull();
      expect(result.holdings[0].weight).toBeNull();
    });

    it('should calculate average cost correctly from cost basis and quantity', async () => {
      // Arrange
      const query = new GetAccountHoldingsQuery(mockAccountId, mockUserId);
      accountRepository.isOwnedByUser.mockResolvedValue(true);
      holdingRepository.findByAccountWithValuation.mockResolvedValue(
        mockHoldingsWithValuation,
      );

      // Act
      const result = await handler.execute(query);

      // Assert
      // For AAPL: costBasis (1000) / quantity (100) = 10
      // For GOOGL: costBasis (500) / quantity (50) = 10
      expect(result.holdings[0].averageCost).toBe(10);
      expect(result.holdings[1].averageCost).toBe(10);
    });

    it('should handle zero quantity gracefully (average cost = 0)', async () => {
      // Arrange
      const holdingWithZeroQuantity: HoldingWithValuation[] = [
        {
          holding: createMockHolding('HOLD-004', 'INST-004', 0, 0, {
            name: 'Zero Stock',
            shortName: 'ZERO',
            assetClass: 'EQUITY',
            market: 'US',
          }),
          latestPrice: new Decimal(10),
          marketValue: new Decimal(0),
          unrealizedPL: new Decimal(0),
          unrealizedPLPercent: 0,
        },
      ];
      const query = new GetAccountHoldingsQuery(mockAccountId, mockUserId);
      accountRepository.isOwnedByUser.mockResolvedValue(true);
      holdingRepository.findByAccountWithValuation.mockResolvedValue(
        holdingWithZeroQuantity,
      );

      // Act
      const result = await handler.execute(query);

      // Assert
      expect(result.holdings[0].averageCost).toBe(0);
      expect(result.holdings[0].quantity).toBe(0);
    });

    it('should map instrument data correctly to holding items', async () => {
      // Arrange
      const query = new GetAccountHoldingsQuery(mockAccountId, mockUserId);
      accountRepository.isOwnedByUser.mockResolvedValue(true);
      holdingRepository.findByAccountWithValuation.mockResolvedValue(
        mockHoldingsWithValuation,
      );

      // Act
      const result = await handler.execute(query);

      // Assert
      expect(result.holdings[0].instrumentId).toBe('INST-001');
      expect(result.holdings[0].instrumentName).toBe('Apple Inc');
      expect(result.holdings[0].instrumentSymbol).toBe('AAPL');
      expect(result.holdings[0].assetClass).toBe('EQUITY');
      expect(result.holdings[0].market).toBe('US');
    });

    it('should handle holdings without instrument relation', async () => {
      // Arrange
      const holdingWithoutInstrument: HoldingWithValuation[] = [
        {
          holding: createMockHolding('HOLD-005', 'INST-005', 100, 1000),
          latestPrice: new Decimal(15),
          marketValue: new Decimal(1500),
          unrealizedPL: new Decimal(500),
          unrealizedPLPercent: 50,
        },
      ];
      const query = new GetAccountHoldingsQuery(mockAccountId, mockUserId);
      accountRepository.isOwnedByUser.mockResolvedValue(true);
      holdingRepository.findByAccountWithValuation.mockResolvedValue(
        holdingWithoutInstrument,
      );

      // Act
      const result = await handler.execute(query);

      // Assert
      expect(result.holdings[0].instrumentName).toBe('');
      expect(result.holdings[0].instrumentSymbol).toBe('');
      expect(result.holdings[0].assetClass).toBe('');
      expect(result.holdings[0].market).toBe('');
    });

    it('should calculate total unrealized P&L percentage correctly', async () => {
      // Arrange
      const query = new GetAccountHoldingsQuery(mockAccountId, mockUserId);
      accountRepository.isOwnedByUser.mockResolvedValue(true);
      holdingRepository.findByAccountWithValuation.mockResolvedValue(
        mockHoldingsWithValuation,
      );

      // Act
      const result = await handler.execute(query);

      // Assert
      // Total cost basis: 1500, Total unrealized P&L: 600
      // Percentage: (600 / 1500) * 100 = 40%
      expect(result.totalUnrealizedPLPercent).toBe(40);
    });

    it('should return null for totalUnrealizedPLPercent when cost basis is zero', async () => {
      // Arrange
      const holdingWithZeroCostBasis: HoldingWithValuation[] = [
        {
          holding: createMockHolding('HOLD-006', 'INST-006', 100, 0, {
            name: 'Free Stock',
            shortName: 'FREE',
            assetClass: 'EQUITY',
            market: 'US',
          }),
          latestPrice: new Decimal(10),
          marketValue: new Decimal(1000),
          unrealizedPL: new Decimal(1000),
          unrealizedPLPercent: null,
        },
      ];
      const query = new GetAccountHoldingsQuery(mockAccountId, mockUserId);
      accountRepository.isOwnedByUser.mockResolvedValue(true);
      holdingRepository.findByAccountWithValuation.mockResolvedValue(
        holdingWithZeroCostBasis,
      );

      // Act
      const result = await handler.execute(query);

      // Assert
      expect(result.totalUnrealizedPLPercent).toBeNull();
    });

    it('should preserve currency from holding', async () => {
      // Arrange
      const holdingWithUsdCurrency: HoldingWithValuation[] = [
        {
          holding: createMockHolding(
            'HOLD-007',
            'INST-007',
            100,
            1000,
            {
              name: 'USD Stock',
              shortName: 'USD',
              assetClass: 'EQUITY',
              market: 'US',
            },
            'USD',
          ),
          latestPrice: new Decimal(15),
          marketValue: new Decimal(1500),
          unrealizedPL: new Decimal(500),
          unrealizedPLPercent: 50,
        },
      ];
      const query = new GetAccountHoldingsQuery(mockAccountId, mockUserId);
      accountRepository.isOwnedByUser.mockResolvedValue(true);
      holdingRepository.findByAccountWithValuation.mockResolvedValue(
        holdingWithUsdCurrency,
      );

      // Act
      const result = await handler.execute(query);

      // Assert
      expect(result.holdings[0].currency).toBe('USD');
      expect(result.currency).toBe('SGD'); // Result currency is always SGD
    });

    it('should handle holdings with null fValue and quantity', async () => {
      // Arrange
      const holding = {
        id: 'HOLD-008',
        instrumentId: 'INST-008',
        accountId: mockAccountId,
        tradeSource: TradeSource.INTERNAL,
        lastBizDate: new Date(),
        counterParty: null,
        fCurrency: 'SGD',
        bCurrency: 'SGD',
        fbCurrRate: new Decimal(1),
        quantity: null,
        fLastDonePrice: new Decimal(10),
        bLastDonePrice: new Decimal(10),
        fValue: null,
        bValue: null,
        importCode: null,
        instrument: {
          id: 'INST-008',
          name: 'Null Stock',
          shortName: 'NULL',
          assetClass: 'EQUITY',
          market: 'US',
        },
      } as unknown as AccountHoldingEntity;

      const holdingWithNullValues: HoldingWithValuation[] = [
        {
          holding,
          latestPrice: new Decimal(10),
          marketValue: new Decimal(0),
          unrealizedPL: new Decimal(0),
          unrealizedPLPercent: 0,
        },
      ];
      const query = new GetAccountHoldingsQuery(mockAccountId, mockUserId);
      accountRepository.isOwnedByUser.mockResolvedValue(true);
      holdingRepository.findByAccountWithValuation.mockResolvedValue(
        holdingWithNullValues,
      );

      // Act
      const result = await handler.execute(query);

      // Assert
      expect(result.holdings[0].quantity).toBe(0);
      expect(result.holdings[0].costBasis).toBe(0);
      expect(result.holdings[0].averageCost).toBe(0);
    });
  });
});
