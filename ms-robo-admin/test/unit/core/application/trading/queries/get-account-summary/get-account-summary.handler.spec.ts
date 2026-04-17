import { GetAccountSummaryHandler } from '@core/application/trading/queries/get-account-summary/get-account-summary.handler';
import { GetAccountSummaryQuery } from '@core/application/trading/queries/get-account-summary/get-account-summary.query';
import {
  AccountAccessDeniedForOrderError,
  AccountNotFoundForOrderError,
} from '@core/domain/trading/errors';
import {
  createMockAccountRepository,
  createMockAccountHoldingRepository,
  createMockAccountBalanceRepository,
  createMockAccountMovementRepository,
} from '@test/helpers';
import { Decimal } from 'decimal.js';
import { OrderStatus } from '@persistence/entities';

describe('GetAccountSummaryHandler', () => {
  let handler: GetAccountSummaryHandler;
  let accountRepository: ReturnType<typeof createMockAccountRepository>;
  let holdingRepository: ReturnType<typeof createMockAccountHoldingRepository>;
  let balanceRepository: ReturnType<typeof createMockAccountBalanceRepository>;
  let movementRepository: ReturnType<
    typeof createMockAccountMovementRepository
  >;

  const mockAccount = {
    id: 'ACC-00000001',
    name: 'My Trading Account',
    userId: 'USR-00000001',
    status: 'ACTIVE',
  };

  const mockHoldingsWithValuation = [
    {
      holding: {
        id: 'HLD-00000001',
        instrumentId: 'INS-00000001',
        quantity: new Decimal(100),
        fValue: new Decimal(14000),
      },
      marketValue: new Decimal(16000),
    },
    {
      holding: {
        id: 'HLD-00000002',
        instrumentId: 'INS-00000002',
        quantity: new Decimal(50),
        fValue: new Decimal(7000),
      },
      marketValue: new Decimal(7500),
    },
  ];

  const mockOpenOrders = [
    { id: 'ORD-00000001', transStatus: OrderStatus.PENDING },
    { id: 'ORD-00000002', transStatus: OrderStatus.NEW },
  ];

  beforeEach(() => {
    accountRepository = createMockAccountRepository();
    holdingRepository = createMockAccountHoldingRepository();
    balanceRepository = createMockAccountBalanceRepository();
    movementRepository = createMockAccountMovementRepository();

    handler = new GetAccountSummaryHandler(
      accountRepository,
      holdingRepository,
      balanceRepository,
      movementRepository,
    );
  });

  describe('execute', () => {
    it('should return account summary successfully', async () => {
      // Arrange
      const query = new GetAccountSummaryQuery('ACC-00000001', 'USR-00000001');

      accountRepository.findById.mockResolvedValue(mockAccount as any);
      accountRepository.isOwnedByUser.mockResolvedValue(true);
      holdingRepository.findByAccountWithValuation.mockResolvedValue(
        mockHoldingsWithValuation as any,
      );
      balanceRepository.getTotalBalanceInBaseCurrency.mockResolvedValue({
        total: 5000,
      } as any);
      movementRepository.findOpenOrders.mockResolvedValue(
        mockOpenOrders as any,
      );

      // Act
      const result = await handler.execute(query);

      // Assert
      expect(result).toBeDefined();
      expect(result.accountId).toBe('ACC-00000001');
      expect(result.accountName).toBe('My Trading Account');
      expect(result.cashBalance).toBe(5000);
      expect(result.holdingsValue).toBe(23500); // 16000 + 7500
      expect(result.totalValue).toBe(28500); // 5000 + 23500
      expect(result.holdingsCount).toBe(2);
      expect(result.openOrdersCount).toBe(2);
    });

    it('should throw AccountNotFoundForOrderError when account does not exist', async () => {
      // Arrange
      const query = new GetAccountSummaryQuery('ACC-99999999', 'USR-00000001');

      accountRepository.findById.mockResolvedValue(null);

      // Act & Assert
      await expect(handler.execute(query)).rejects.toThrow(
        AccountNotFoundForOrderError,
      );
    });

    it('should throw AccountAccessDeniedForOrderError when user does not own account', async () => {
      // Arrange
      const query = new GetAccountSummaryQuery('ACC-00000001', 'USR-00000002');

      accountRepository.findById.mockResolvedValue(mockAccount as any);
      accountRepository.isOwnedByUser.mockResolvedValue(false);

      // Act & Assert
      await expect(handler.execute(query)).rejects.toThrow(
        AccountAccessDeniedForOrderError,
      );
    });

    it('should calculate unrealized P&L correctly', async () => {
      // Arrange
      const query = new GetAccountSummaryQuery('ACC-00000001', 'USR-00000001');

      accountRepository.findById.mockResolvedValue(mockAccount as any);
      accountRepository.isOwnedByUser.mockResolvedValue(true);
      holdingRepository.findByAccountWithValuation.mockResolvedValue(
        mockHoldingsWithValuation as any,
      );
      balanceRepository.getTotalBalanceInBaseCurrency.mockResolvedValue({
        total: 0,
      } as any);
      movementRepository.findOpenOrders.mockResolvedValue([]);

      // Act
      const result = await handler.execute(query);

      // Assert
      // Holdings value: 23500
      // Cost basis: 21000 (14000 + 7000)
      // Unrealized P&L: 2500
      expect(result.totalCostBasis).toBe(21000);
      expect(result.totalUnrealizedPL).toBe(2500);
      // Percentage: 2500 / 21000 * 100 = 11.90%
      expect(result.totalUnrealizedPLPercent).toBeCloseTo(11.9, 1);
    });

    it('should handle account with no holdings', async () => {
      // Arrange
      const query = new GetAccountSummaryQuery('ACC-00000001', 'USR-00000001');

      accountRepository.findById.mockResolvedValue(mockAccount as any);
      accountRepository.isOwnedByUser.mockResolvedValue(true);
      holdingRepository.findByAccountWithValuation.mockResolvedValue([]);
      balanceRepository.getTotalBalanceInBaseCurrency.mockResolvedValue({
        total: 10000,
      } as any);
      movementRepository.findOpenOrders.mockResolvedValue([]);

      // Act
      const result = await handler.execute(query);

      // Assert
      expect(result.holdingsValue).toBe(0);
      expect(result.holdingsCount).toBe(0);
      expect(result.totalValue).toBe(10000);
      expect(result.cashBalance).toBe(10000);
    });

    it('should handle account with no cash balance', async () => {
      // Arrange
      const query = new GetAccountSummaryQuery('ACC-00000001', 'USR-00000001');

      accountRepository.findById.mockResolvedValue(mockAccount as any);
      accountRepository.isOwnedByUser.mockResolvedValue(true);
      holdingRepository.findByAccountWithValuation.mockResolvedValue(
        mockHoldingsWithValuation as any,
      );
      balanceRepository.getTotalBalanceInBaseCurrency.mockResolvedValue({
        total: 0,
      } as any);
      movementRepository.findOpenOrders.mockResolvedValue([]);

      // Act
      const result = await handler.execute(query);

      // Assert
      expect(result.cashBalance).toBe(0);
      expect(result.totalValue).toBe(23500);
    });

    it('should handle account with no open orders', async () => {
      // Arrange
      const query = new GetAccountSummaryQuery('ACC-00000001', 'USR-00000001');

      accountRepository.findById.mockResolvedValue(mockAccount as any);
      accountRepository.isOwnedByUser.mockResolvedValue(true);
      holdingRepository.findByAccountWithValuation.mockResolvedValue([]);
      balanceRepository.getTotalBalanceInBaseCurrency.mockResolvedValue({
        total: 0,
      } as any);
      movementRepository.findOpenOrders.mockResolvedValue([]);

      // Act
      const result = await handler.execute(query);

      // Assert
      expect(result.openOrdersCount).toBe(0);
    });

    it('should return null for P&L percentage when cost basis is zero', async () => {
      // Arrange
      const holdingsWithZeroCost = [
        {
          holding: {
            id: 'HLD-00000001',
            instrumentId: 'INS-00000001',
            quantity: new Decimal(100),
            fValue: null, // No cost basis
          },
          marketValue: new Decimal(10000),
        },
      ];

      const query = new GetAccountSummaryQuery('ACC-00000001', 'USR-00000001');

      accountRepository.findById.mockResolvedValue(mockAccount as any);
      accountRepository.isOwnedByUser.mockResolvedValue(true);
      holdingRepository.findByAccountWithValuation.mockResolvedValue(
        holdingsWithZeroCost as any,
      );
      balanceRepository.getTotalBalanceInBaseCurrency.mockResolvedValue({
        total: 0,
      } as any);
      movementRepository.findOpenOrders.mockResolvedValue([]);

      // Act
      const result = await handler.execute(query);

      // Assert
      expect(result.totalUnrealizedPLPercent).toBeNull();
    });

    it('should handle account with null name', async () => {
      // Arrange
      const accountWithNullName = { ...mockAccount, name: null };

      const query = new GetAccountSummaryQuery('ACC-00000001', 'USR-00000001');

      accountRepository.findById.mockResolvedValue(accountWithNullName as any);
      accountRepository.isOwnedByUser.mockResolvedValue(true);
      holdingRepository.findByAccountWithValuation.mockResolvedValue([]);
      balanceRepository.getTotalBalanceInBaseCurrency.mockResolvedValue({
        total: 0,
      } as any);
      movementRepository.findOpenOrders.mockResolvedValue([]);

      // Act
      const result = await handler.execute(query);

      // Assert
      expect(result.accountName).toBe('');
    });
  });
});
