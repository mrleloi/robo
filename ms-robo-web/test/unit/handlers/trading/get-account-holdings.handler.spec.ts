import { GetAccountHoldingsHandler } from '@core/application/trading/queries/get-account-holdings/get-account-holdings.handler';
import { GetAccountHoldingsQuery } from '@core/application/trading/queries/get-account-holdings/get-account-holdings.query';
import { AccountAccessDeniedForOrderError } from '@core/domain/trading/errors';
import Decimal from 'decimal.js';

describe('GetAccountHoldingsHandler', () => {
  let handler: GetAccountHoldingsHandler;
  let accountRepository: any;
  let holdingRepository: any;

  const mockHoldingsWithValuation = [
    {
      holding: {
        instrumentId: 'INS-001',
        instrument: {
          name: 'Apple Inc.',
          shortName: 'AAPL',
          assetClass: 'EQUITY',
          market: 'NASDAQ',
        },
        quantity: new Decimal(100),
        fValue: new Decimal(15000),
        fCurrency: 'USD',
      },
      latestPrice: new Decimal(175),
      marketValue: new Decimal(17500),
      unrealizedPL: new Decimal(2500),
      unrealizedPLPercent: 16.67,
    },
    {
      holding: {
        instrumentId: 'INS-002',
        instrument: {
          name: 'Microsoft Corp.',
          shortName: 'MSFT',
          assetClass: 'EQUITY',
          market: 'NASDAQ',
        },
        quantity: new Decimal(50),
        fValue: new Decimal(18000),
        fCurrency: 'USD',
      },
      latestPrice: new Decimal(400),
      marketValue: new Decimal(20000),
      unrealizedPL: new Decimal(2000),
      unrealizedPLPercent: 11.11,
    },
  ];

  beforeEach(() => {
    accountRepository = {
      isOwnedByUser: jest.fn(),
    };

    holdingRepository = {
      findByAccountWithValuation: jest.fn(),
    };

    handler = new GetAccountHoldingsHandler(
      accountRepository,
      holdingRepository,
    );
  });

  describe('execute', () => {
    it('should return account holdings with valuation', async () => {
      const query = new GetAccountHoldingsQuery('ACC-00000001', 'user-123');

      accountRepository.isOwnedByUser.mockResolvedValue(true);
      holdingRepository.findByAccountWithValuation.mockResolvedValue(
        mockHoldingsWithValuation,
      );

      const result = await handler.execute(query);

      expect(result.accountId).toBe('ACC-00000001');
      expect(result.holdings).toHaveLength(2);
      expect(result.totalMarketValue).toBe(37500);
      expect(result.totalCostBasis).toBe(33000);
      expect(result.totalUnrealizedPL).toBe(4500);
    });

    it('should throw error when user has no access', async () => {
      const query = new GetAccountHoldingsQuery('ACC-00000001', 'other-user');

      accountRepository.isOwnedByUser.mockResolvedValue(false);

      await expect(handler.execute(query)).rejects.toThrow(
        AccountAccessDeniedForOrderError,
      );
      expect(
        holdingRepository.findByAccountWithValuation,
      ).not.toHaveBeenCalled();
    });

    it('should calculate weight percentage correctly', async () => {
      const query = new GetAccountHoldingsQuery('ACC-00000001', 'user-123');

      accountRepository.isOwnedByUser.mockResolvedValue(true);
      holdingRepository.findByAccountWithValuation.mockResolvedValue(
        mockHoldingsWithValuation,
      );

      const result = await handler.execute(query);

      // AAPL: 17500 / 37500 * 100 = 46.67%
      const appl = result.holdings.find((h) => h.instrumentSymbol === 'AAPL');
      expect(appl?.weight).toBeCloseTo(46.67, 1);

      // MSFT: 20000 / 37500 * 100 = 53.33%
      const msft = result.holdings.find((h) => h.instrumentSymbol === 'MSFT');
      expect(msft?.weight).toBeCloseTo(53.33, 1);
    });

    it('should handle empty holdings', async () => {
      const query = new GetAccountHoldingsQuery('ACC-00000001', 'user-123');

      accountRepository.isOwnedByUser.mockResolvedValue(true);
      holdingRepository.findByAccountWithValuation.mockResolvedValue([]);

      const result = await handler.execute(query);

      expect(result.holdings).toHaveLength(0);
      expect(result.totalMarketValue).toBe(0);
      expect(result.totalCostBasis).toBe(0);
      expect(result.totalUnrealizedPL).toBe(0);
    });

    it('should handle holdings with null values', async () => {
      const query = new GetAccountHoldingsQuery('ACC-00000001', 'user-123');

      const holdingWithNulls = [
        {
          holding: {
            instrumentId: 'INS-001',
            instrument: null,
            quantity: null,
            fValue: null,
            fCurrency: null,
          },
          latestPrice: null,
          marketValue: null,
          unrealizedPL: null,
          unrealizedPLPercent: null,
        },
      ];

      accountRepository.isOwnedByUser.mockResolvedValue(true);
      holdingRepository.findByAccountWithValuation.mockResolvedValue(
        holdingWithNulls,
      );

      const result = await handler.execute(query);

      expect(result.holdings[0].quantity).toBe(0);
      expect(result.holdings[0].costBasis).toBe(0);
      expect(result.holdings[0].instrumentName).toBe('');
      expect(result.holdings[0].instrumentSymbol).toBe('');
    });

    it('should calculate average cost correctly', async () => {
      const query = new GetAccountHoldingsQuery('ACC-00000001', 'user-123');

      accountRepository.isOwnedByUser.mockResolvedValue(true);
      holdingRepository.findByAccountWithValuation.mockResolvedValue(
        mockHoldingsWithValuation,
      );

      const result = await handler.execute(query);

      // AAPL: 15000 / 100 = 150
      const appl = result.holdings.find((h) => h.instrumentSymbol === 'AAPL');
      expect(appl?.averageCost).toBe(150);

      // MSFT: 18000 / 50 = 360
      const msft = result.holdings.find((h) => h.instrumentSymbol === 'MSFT');
      expect(msft?.averageCost).toBe(360);
    });

    it('should calculate unrealized PL percentage correctly', async () => {
      const query = new GetAccountHoldingsQuery('ACC-00000001', 'user-123');

      accountRepository.isOwnedByUser.mockResolvedValue(true);
      holdingRepository.findByAccountWithValuation.mockResolvedValue(
        mockHoldingsWithValuation,
      );

      const result = await handler.execute(query);

      // Total: (37500 - 33000) / 33000 * 100 = 13.64%
      expect(result.totalUnrealizedPLPercent).toBeCloseTo(13.64, 1);
    });
  });
});
