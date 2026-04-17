import { GetAccountSummaryHandler } from '@core/application/trading/queries/get-account-summary/get-account-summary.handler';
import { GetAccountSummaryQuery } from '@core/application/trading/queries/get-account-summary/get-account-summary.query';
import {
  AccountAccessDeniedForOrderError,
  AccountNotFoundForOrderError,
} from '@core/domain/trading/errors';
import Decimal from 'decimal.js';

describe('GetAccountSummaryHandler', () => {
  let handler: GetAccountSummaryHandler;
  let accountRepository: any;
  let holdingRepository: any;
  let balanceRepository: any;
  let movementRepository: any;

  const mockAccount = {
    id: 'ACC-00000001',
    name: 'Test Account',
  };

  const mockHoldingsWithValuation = [
    {
      holding: {
        fValue: new Decimal(15000),
      },
      marketValue: new Decimal(17500),
    },
    {
      holding: {
        fValue: new Decimal(18000),
      },
      marketValue: new Decimal(20000),
    },
  ];

  const mockOpenOrders = [{ id: 'ORD-001' }, { id: 'ORD-002' }];

  beforeEach(() => {
    accountRepository = {
      findById: jest.fn(),
      isOwnedByUser: jest.fn(),
    };

    holdingRepository = {
      findByAccountWithValuation: jest.fn(),
    };

    balanceRepository = {
      getTotalBalanceInBaseCurrency: jest.fn(),
    };

    movementRepository = {
      findOpenOrders: jest.fn(),
    };

    handler = new GetAccountSummaryHandler(
      accountRepository,
      holdingRepository,
      balanceRepository,
      movementRepository,
    );
  });

  describe('execute', () => {
    it('should return account summary successfully', async () => {
      const query = new GetAccountSummaryQuery('ACC-00000001', 'user-123');

      accountRepository.findById.mockResolvedValue(mockAccount);
      accountRepository.isOwnedByUser.mockResolvedValue(true);
      holdingRepository.findByAccountWithValuation.mockResolvedValue(
        mockHoldingsWithValuation,
      );
      balanceRepository.getTotalBalanceInBaseCurrency.mockResolvedValue({
        total: 5000,
      });
      movementRepository.findOpenOrders.mockResolvedValue(mockOpenOrders);

      const result = await handler.execute(query);

      expect(result.accountId).toBe('ACC-00000001');
      expect(result.accountName).toBe('Test Account');
      expect(result.holdingsValue).toBe(37500);
      expect(result.cashBalance).toBe(5000);
      expect(result.totalValue).toBe(42500);
      expect(result.totalCostBasis).toBe(33000);
      expect(result.totalUnrealizedPL).toBe(4500);
      expect(result.holdingsCount).toBe(2);
      expect(result.openOrdersCount).toBe(2);
    });

    it('should throw error when account not found', async () => {
      const query = new GetAccountSummaryQuery('ACC-99999999', 'user-123');

      accountRepository.findById.mockResolvedValue(null);

      await expect(handler.execute(query)).rejects.toThrow(
        AccountNotFoundForOrderError,
      );
    });

    it('should throw error when user has no access', async () => {
      const query = new GetAccountSummaryQuery('ACC-00000001', 'other-user');

      accountRepository.findById.mockResolvedValue(mockAccount);
      accountRepository.isOwnedByUser.mockResolvedValue(false);

      await expect(handler.execute(query)).rejects.toThrow(
        AccountAccessDeniedForOrderError,
      );
    });

    it('should calculate unrealized PL percentage correctly', async () => {
      const query = new GetAccountSummaryQuery('ACC-00000001', 'user-123');

      accountRepository.findById.mockResolvedValue(mockAccount);
      accountRepository.isOwnedByUser.mockResolvedValue(true);
      holdingRepository.findByAccountWithValuation.mockResolvedValue(
        mockHoldingsWithValuation,
      );
      balanceRepository.getTotalBalanceInBaseCurrency.mockResolvedValue({
        total: 0,
      });
      movementRepository.findOpenOrders.mockResolvedValue([]);

      const result = await handler.execute(query);

      // (37500 - 33000) / 33000 * 100 = 13.64%
      expect(result.totalUnrealizedPLPercent).toBeCloseTo(13.64, 1);
    });

    it('should handle empty holdings', async () => {
      const query = new GetAccountSummaryQuery('ACC-00000001', 'user-123');

      accountRepository.findById.mockResolvedValue(mockAccount);
      accountRepository.isOwnedByUser.mockResolvedValue(true);
      holdingRepository.findByAccountWithValuation.mockResolvedValue([]);
      balanceRepository.getTotalBalanceInBaseCurrency.mockResolvedValue({
        total: 10000,
      });
      movementRepository.findOpenOrders.mockResolvedValue([]);

      const result = await handler.execute(query);

      expect(result.holdingsValue).toBe(0);
      expect(result.cashBalance).toBe(10000);
      expect(result.totalValue).toBe(10000);
      expect(result.holdingsCount).toBe(0);
      expect(result.openOrdersCount).toBe(0);
    });

    it('should return null PL percent when cost basis is zero', async () => {
      const query = new GetAccountSummaryQuery('ACC-00000001', 'user-123');

      accountRepository.findById.mockResolvedValue(mockAccount);
      accountRepository.isOwnedByUser.mockResolvedValue(true);
      holdingRepository.findByAccountWithValuation.mockResolvedValue([
        {
          holding: { fValue: new Decimal(0) },
          marketValue: new Decimal(0),
        },
      ]);
      balanceRepository.getTotalBalanceInBaseCurrency.mockResolvedValue({
        total: 5000,
      });
      movementRepository.findOpenOrders.mockResolvedValue([]);

      const result = await handler.execute(query);

      expect(result.totalUnrealizedPLPercent).toBeNull();
    });

    it('should handle account with null name', async () => {
      const query = new GetAccountSummaryQuery('ACC-00000001', 'user-123');

      accountRepository.findById.mockResolvedValue({
        id: 'ACC-00000001',
        name: null,
      });
      accountRepository.isOwnedByUser.mockResolvedValue(true);
      holdingRepository.findByAccountWithValuation.mockResolvedValue([]);
      balanceRepository.getTotalBalanceInBaseCurrency.mockResolvedValue({
        total: 0,
      });
      movementRepository.findOpenOrders.mockResolvedValue([]);

      const result = await handler.execute(query);

      expect(result.accountName).toBe('');
    });
  });
});
