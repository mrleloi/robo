import { GetAccountHoldingsHandler } from '@core/application/trading/queries/get-account-holdings/get-account-holdings.handler';
import { GetAccountHoldingsQuery } from '@core/application/trading/queries/get-account-holdings/get-account-holdings.query';
import { AccountAccessDeniedForOrderError } from '@core/domain/trading/errors';
import {
  createMockAccountRepository,
  createMockAccountHoldingRepository,
} from '@test/helpers';
import { Decimal } from 'decimal.js';

describe('GetAccountHoldingsHandler', () => {
  let handler: GetAccountHoldingsHandler;
  let accountRepository: ReturnType<typeof createMockAccountRepository>;
  let holdingRepository: ReturnType<typeof createMockAccountHoldingRepository>;

  const mockHoldingsWithValuation = [
    {
      holding: {
        id: 'HLD-00000001',
        accountId: 'ACC-00000001',
        instrumentId: 'INS-00000001',
        instrument: {
          name: 'Apple Inc.',
          shortName: 'AAPL',
          assetClass: 'EQUITY',
          market: 'US',
        },
        quantity: new Decimal(100),
        fValue: new Decimal(14000), // cost basis
        fCurrency: 'USD',
      },
      latestPrice: new Decimal(160),
      marketValue: new Decimal(16000),
      unrealizedPL: new Decimal(2000),
      unrealizedPLPercent: 14.29,
    },
    {
      holding: {
        id: 'HLD-00000002',
        accountId: 'ACC-00000001',
        instrumentId: 'INS-00000002',
        instrument: {
          name: 'Google',
          shortName: 'GOOGL',
          assetClass: 'EQUITY',
          market: 'US',
        },
        quantity: new Decimal(50),
        fValue: new Decimal(7000),
        fCurrency: 'USD',
      },
      latestPrice: new Decimal(145),
      marketValue: new Decimal(7250),
      unrealizedPL: new Decimal(250),
      unrealizedPLPercent: 3.57,
    },
  ];

  beforeEach(() => {
    accountRepository = createMockAccountRepository();
    holdingRepository = createMockAccountHoldingRepository();

    handler = new GetAccountHoldingsHandler(
      accountRepository,
      holdingRepository,
    );
  });

  describe('execute', () => {
    it('should return account holdings successfully', async () => {
      // Arrange
      const query = new GetAccountHoldingsQuery('ACC-00000001', 'USR-00000001');

      accountRepository.isOwnedByUser.mockResolvedValue(true);
      holdingRepository.findByAccountWithValuation.mockResolvedValue(
        mockHoldingsWithValuation as any,
      );

      // Act
      const result = await handler.execute(query);

      // Assert
      expect(result).toBeDefined();
      expect(result.accountId).toBe('ACC-00000001');
      expect(result.holdings).toHaveLength(2);
      expect(result.totalMarketValue).toBe(23250);
      expect(result.totalCostBasis).toBe(21000);
      expect(result.totalUnrealizedPL).toBe(2250);
    });

    it('should throw AccountAccessDeniedForOrderError when user does not own account', async () => {
      // Arrange
      const query = new GetAccountHoldingsQuery('ACC-00000001', 'USR-00000002');

      accountRepository.isOwnedByUser.mockResolvedValue(false);

      // Act & Assert
      await expect(handler.execute(query)).rejects.toThrow(
        AccountAccessDeniedForOrderError,
      );
    });

    it('should map holding data correctly', async () => {
      // Arrange
      const query = new GetAccountHoldingsQuery('ACC-00000001', 'USR-00000001');

      accountRepository.isOwnedByUser.mockResolvedValue(true);
      holdingRepository.findByAccountWithValuation.mockResolvedValue([
        mockHoldingsWithValuation[0],
      ] as any);

      // Act
      const result = await handler.execute(query);

      // Assert
      const holding = result.holdings[0];
      expect(holding.instrumentId).toBe('INS-00000001');
      expect(holding.instrumentName).toBe('Apple Inc.');
      expect(holding.instrumentSymbol).toBe('AAPL');
      expect(holding.assetClass).toBe('EQUITY');
      expect(holding.market).toBe('US');
      expect(holding.quantity).toBe(100);
      expect(holding.costBasis).toBe(14000);
      expect(holding.averageCost).toBe(140);
      expect(holding.latestPrice).toBe(160);
      expect(holding.marketValue).toBe(16000);
      expect(holding.unrealizedPL).toBe(2000);
      expect(holding.unrealizedPLPercent).toBe(14.29);
      expect(holding.currency).toBe('USD');
    });

    it('should calculate weights based on market value', async () => {
      // Arrange
      const query = new GetAccountHoldingsQuery('ACC-00000001', 'USR-00000001');

      accountRepository.isOwnedByUser.mockResolvedValue(true);
      holdingRepository.findByAccountWithValuation.mockResolvedValue(
        mockHoldingsWithValuation as any,
      );

      // Act
      const result = await handler.execute(query);

      // Assert
      // First holding: 16000 / 23250 * 100 = 68.82%
      // Second holding: 7250 / 23250 * 100 = 31.18%
      expect(result.holdings[0].weight).toBeCloseTo(68.82, 1);
      expect(result.holdings[1].weight).toBeCloseTo(31.18, 1);
    });

    it('should return empty holdings for account with no positions', async () => {
      // Arrange
      const query = new GetAccountHoldingsQuery('ACC-00000001', 'USR-00000001');

      accountRepository.isOwnedByUser.mockResolvedValue(true);
      holdingRepository.findByAccountWithValuation.mockResolvedValue([]);

      // Act
      const result = await handler.execute(query);

      // Assert
      expect(result.holdings).toHaveLength(0);
      expect(result.totalMarketValue).toBe(0);
      expect(result.totalCostBasis).toBe(0);
    });

    it('should handle holdings with null market value', async () => {
      // Arrange
      const holdingWithNullValue = {
        holding: {
          ...mockHoldingsWithValuation[0].holding,
        },
        latestPrice: null,
        marketValue: null,
        unrealizedPL: null,
        unrealizedPLPercent: null,
      };

      const query = new GetAccountHoldingsQuery('ACC-00000001', 'USR-00000001');

      accountRepository.isOwnedByUser.mockResolvedValue(true);
      holdingRepository.findByAccountWithValuation.mockResolvedValue([
        holdingWithNullValue,
      ] as any);

      // Act
      const result = await handler.execute(query);

      // Assert
      expect(result.holdings[0].latestPrice).toBeNull();
      expect(result.holdings[0].marketValue).toBeNull();
      expect(result.holdings[0].weight).toBeNull();
    });

    it('should calculate unrealized P&L percentage correctly', async () => {
      // Arrange
      const query = new GetAccountHoldingsQuery('ACC-00000001', 'USR-00000001');

      accountRepository.isOwnedByUser.mockResolvedValue(true);
      holdingRepository.findByAccountWithValuation.mockResolvedValue(
        mockHoldingsWithValuation as any,
      );

      // Act
      const result = await handler.execute(query);

      // Assert
      // Total unrealized P&L: 2250
      // Total cost basis: 21000
      // Percentage: 2250 / 21000 * 100 = 10.71%
      expect(result.totalUnrealizedPLPercent).toBeCloseTo(10.71, 1);
    });
  });
});
