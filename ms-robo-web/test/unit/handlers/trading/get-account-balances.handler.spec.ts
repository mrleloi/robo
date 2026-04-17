import { GetAccountBalancesHandler } from '@core/application/trading/queries/get-account-balances/get-account-balances.handler';
import { GetAccountBalancesQuery } from '@core/application/trading/queries/get-account-balances/get-account-balances.query';
import { AccountAccessDeniedForOrderError } from '@core/domain/trading/errors';
import Decimal from 'decimal.js';

describe('GetAccountBalancesHandler', () => {
  let handler: GetAccountBalancesHandler;
  let accountRepository: any;
  let balanceRepository: any;

  const mockBalances = [
    {
      id: 'bal-001',
      accountId: 'ACC-00000001',
      fCurrency: 'SGD',
      fAmount: new Decimal(10000),
      bAmount: new Decimal(10000),
    },
    {
      id: 'bal-002',
      accountId: 'ACC-00000001',
      fCurrency: 'USD',
      fAmount: new Decimal(5000),
      bAmount: new Decimal(6750), // 1.35 exchange rate
    },
  ];

  beforeEach(() => {
    accountRepository = {
      isOwnedByUser: jest.fn(),
    };

    balanceRepository = {
      findLatestByAccount: jest.fn(),
    };

    handler = new GetAccountBalancesHandler(
      accountRepository,
      balanceRepository,
    );
  });

  describe('execute', () => {
    it('should return account balances successfully', async () => {
      const query = new GetAccountBalancesQuery('ACC-00000001', 'user-123');

      accountRepository.isOwnedByUser.mockResolvedValue(true);
      balanceRepository.findLatestByAccount.mockResolvedValue(mockBalances);

      const result = await handler.execute(query);

      expect(result.accountId).toBe('ACC-00000001');
      expect(result.balances).toHaveLength(2);
      expect(result.baseCurrency).toBe('SGD');
      expect(result.totalInBaseCurrency).toBe(16750); // 10000 + 6750
    });

    it('should throw error when user does not have access', async () => {
      const query = new GetAccountBalancesQuery('ACC-00000001', 'other-user');

      accountRepository.isOwnedByUser.mockResolvedValue(false);

      await expect(handler.execute(query)).rejects.toThrow(
        AccountAccessDeniedForOrderError,
      );
      expect(balanceRepository.findLatestByAccount).not.toHaveBeenCalled();
    });

    it('should calculate exchange rate correctly', async () => {
      const query = new GetAccountBalancesQuery('ACC-00000001', 'user-123');

      accountRepository.isOwnedByUser.mockResolvedValue(true);
      balanceRepository.findLatestByAccount.mockResolvedValue(mockBalances);

      const result = await handler.execute(query);

      // USD balance: fAmount=5000, bAmount=6750, rate should be 1.35
      const usdBalance = result.balances.find((b) => b.currency === 'USD');
      expect(usdBalance?.exchangeRate).toBe(1.35);

      // SGD balance: fAmount=10000, bAmount=10000, rate should be 1
      const sgdBalance = result.balances.find((b) => b.currency === 'SGD');
      expect(sgdBalance?.exchangeRate).toBe(1);
    });

    it('should handle empty balances', async () => {
      const query = new GetAccountBalancesQuery('ACC-00000001', 'user-123');

      accountRepository.isOwnedByUser.mockResolvedValue(true);
      balanceRepository.findLatestByAccount.mockResolvedValue([]);

      const result = await handler.execute(query);

      expect(result.balances).toHaveLength(0);
      expect(result.totalInBaseCurrency).toBe(0);
    });

    it('should handle null amounts', async () => {
      const query = new GetAccountBalancesQuery('ACC-00000001', 'user-123');

      const balanceWithNulls = [
        {
          id: 'bal-001',
          accountId: 'ACC-00000001',
          fCurrency: 'SGD',
          fAmount: null,
          bAmount: null,
        },
      ];

      accountRepository.isOwnedByUser.mockResolvedValue(true);
      balanceRepository.findLatestByAccount.mockResolvedValue(balanceWithNulls);

      const result = await handler.execute(query);

      expect(result.balances[0].amount).toBe(0);
      expect(result.balances[0].amountInBaseCurrency).toBe(0);
      expect(result.balances[0].exchangeRate).toBe(1);
    });

    it('should handle zero fAmount for exchange rate', async () => {
      const query = new GetAccountBalancesQuery('ACC-00000001', 'user-123');

      const balanceWithZero = [
        {
          id: 'bal-001',
          accountId: 'ACC-00000001',
          fCurrency: 'EUR',
          fAmount: new Decimal(0),
          bAmount: new Decimal(100),
        },
      ];

      accountRepository.isOwnedByUser.mockResolvedValue(true);
      balanceRepository.findLatestByAccount.mockResolvedValue(balanceWithZero);

      const result = await handler.execute(query);

      // When fAmount is zero, exchange rate defaults to 1
      expect(result.balances[0].exchangeRate).toBe(1);
    });
  });
});
