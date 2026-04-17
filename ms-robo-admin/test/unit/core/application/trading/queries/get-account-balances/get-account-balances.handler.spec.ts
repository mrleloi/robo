import { GetAccountBalancesHandler } from '@core/application/trading/queries/get-account-balances/get-account-balances.handler';
import { GetAccountBalancesQuery } from '@core/application/trading/queries/get-account-balances/get-account-balances.query';
import { AccountAccessDeniedForOrderError } from '@core/domain/trading/errors';
import {
  createMockAccountRepository,
  createMockAccountBalanceRepository,
} from '@test/helpers';
import { Decimal } from 'decimal.js';

describe('GetAccountBalancesHandler', () => {
  let handler: GetAccountBalancesHandler;
  let accountRepository: ReturnType<typeof createMockAccountRepository>;
  let balanceRepository: ReturnType<typeof createMockAccountBalanceRepository>;

  const mockBalances = [
    {
      id: 'BAL-00000001',
      accountId: 'ACC-00000001',
      fCurrency: 'USD',
      fAmount: new Decimal(10000),
      bAmount: new Decimal(13500), // SGD equivalent
    },
    {
      id: 'BAL-00000002',
      accountId: 'ACC-00000001',
      fCurrency: 'SGD',
      fAmount: new Decimal(5000),
      bAmount: new Decimal(5000),
    },
  ];

  beforeEach(() => {
    accountRepository = createMockAccountRepository();
    balanceRepository = createMockAccountBalanceRepository();

    handler = new GetAccountBalancesHandler(
      accountRepository,
      balanceRepository,
    );
  });

  describe('execute', () => {
    it('should return account balances successfully', async () => {
      // Arrange
      const query = new GetAccountBalancesQuery('ACC-00000001', 'USR-00000001');

      accountRepository.isOwnedByUser.mockResolvedValue(true);
      balanceRepository.findLatestByAccount.mockResolvedValue(
        mockBalances as any,
      );

      // Act
      const result = await handler.execute(query);

      // Assert
      expect(result).toBeDefined();
      expect(result.accountId).toBe('ACC-00000001');
      expect(result.balances).toHaveLength(2);
      expect(result.totalInBaseCurrency).toBe(18500);
      expect(result.baseCurrency).toBe('SGD');
    });

    it('should throw AccountAccessDeniedForOrderError when user does not own account', async () => {
      // Arrange
      const query = new GetAccountBalancesQuery('ACC-00000001', 'USR-00000002');

      accountRepository.isOwnedByUser.mockResolvedValue(false);

      // Act & Assert
      await expect(handler.execute(query)).rejects.toThrow(
        AccountAccessDeniedForOrderError,
      );
    });

    it('should map balance data correctly', async () => {
      // Arrange
      const query = new GetAccountBalancesQuery('ACC-00000001', 'USR-00000001');

      accountRepository.isOwnedByUser.mockResolvedValue(true);
      balanceRepository.findLatestByAccount.mockResolvedValue([
        mockBalances[0],
      ] as any);

      // Act
      const result = await handler.execute(query);

      // Assert
      const balance = result.balances[0];
      expect(balance.currency).toBe('USD');
      expect(balance.amount).toBe(10000);
      expect(balance.amountInBaseCurrency).toBe(13500);
      expect(balance.exchangeRate).toBe(1.35);
    });

    it('should return empty balances for account with no cash', async () => {
      // Arrange
      const query = new GetAccountBalancesQuery('ACC-00000001', 'USR-00000001');

      accountRepository.isOwnedByUser.mockResolvedValue(true);
      balanceRepository.findLatestByAccount.mockResolvedValue([]);

      // Act
      const result = await handler.execute(query);

      // Assert
      expect(result.balances).toHaveLength(0);
      expect(result.totalInBaseCurrency).toBe(0);
    });

    it('should handle balance with null amounts', async () => {
      // Arrange
      const balanceWithNulls = {
        ...mockBalances[0],
        fAmount: null,
        bAmount: null,
      };

      const query = new GetAccountBalancesQuery('ACC-00000001', 'USR-00000001');

      accountRepository.isOwnedByUser.mockResolvedValue(true);
      balanceRepository.findLatestByAccount.mockResolvedValue([
        balanceWithNulls,
      ] as any);

      // Act
      const result = await handler.execute(query);

      // Assert
      expect(result.balances[0].amount).toBe(0);
      expect(result.balances[0].amountInBaseCurrency).toBe(0);
      expect(result.balances[0].exchangeRate).toBe(1); // default
    });

    it('should calculate exchange rate correctly', async () => {
      // Arrange
      const query = new GetAccountBalancesQuery('ACC-00000001', 'USR-00000001');

      accountRepository.isOwnedByUser.mockResolvedValue(true);
      balanceRepository.findLatestByAccount.mockResolvedValue(
        mockBalances as any,
      );

      // Act
      const result = await handler.execute(query);

      // Assert
      // USD: 13500 / 10000 = 1.35
      expect(result.balances[0].exchangeRate).toBe(1.35);
      // SGD: 5000 / 5000 = 1
      expect(result.balances[1].exchangeRate).toBe(1);
    });

    it('should verify account ownership with correct parameters', async () => {
      // Arrange
      const query = new GetAccountBalancesQuery('ACC-00000001', 'USR-00000001');

      accountRepository.isOwnedByUser.mockResolvedValue(true);
      balanceRepository.findLatestByAccount.mockResolvedValue([]);

      // Act
      await handler.execute(query);

      // Assert
      expect(accountRepository.isOwnedByUser).toHaveBeenCalledWith(
        'ACC-00000001',
        'USR-00000001',
      );
    });
  });
});
