import { GetAccountBalancesHandler } from './get-account-balances.handler';
import { GetAccountBalancesQuery } from './get-account-balances.query';
import { GetAccountBalancesResult } from './get-account-balances.result';
import {
  AccountRepository,
  AccountBalanceRepository,
} from '@persistence/repositories';
import { AccountBalanceEntity } from '@persistence/entities';
import { AccountAccessDeniedForOrderError } from '@core/domain/trading/errors';
import Decimal from 'decimal.js';

describe('GetAccountBalancesHandler', () => {
  let handler: GetAccountBalancesHandler;
  let accountRepository: jest.Mocked<AccountRepository>;
  let balanceRepository: jest.Mocked<AccountBalanceRepository>;

  const mockAccountId = 'ACC-00000001';
  const mockUserId = 'USR-00000001';

  const createMockBalance = (
    overrides: Partial<AccountBalanceEntity> = {},
  ): AccountBalanceEntity => {
    return {
      id: 'BAL-00000001',
      importCode: null,
      tradeSource: 'UOB' as any,
      accountId: mockAccountId,
      lastBizDate: new Date(),
      fCurrency: 'USD',
      bCurrency: 'SGD',
      fbCurrRate: new Decimal(1.35),
      fAmount: new Decimal(1000),
      bAmount: new Decimal(1350),
      createdAt: new Date(),
      updatedAt: new Date(),
      createdBy: null,
      updatedBy: null,
      ...overrides,
    } as AccountBalanceEntity;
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

    balanceRepository = {
      findById: jest.fn(),
      findByAccount: jest.fn(),
      findByAccountAndCurrency: jest.fn(),
      findLatestByAccount: jest.fn(),
      getTotalBalanceInBaseCurrency: jest.fn(),
    } as jest.Mocked<AccountBalanceRepository>;

    handler = new GetAccountBalancesHandler(
      accountRepository,
      balanceRepository,
    );
  });

  describe('execute', () => {
    it('should return account balances when user has access', async () => {
      // Arrange
      const query = new GetAccountBalancesQuery(mockAccountId, mockUserId);
      const mockBalances = [
        createMockBalance({
          id: 'BAL-00000001',
          fCurrency: 'USD',
          fAmount: new Decimal(1000),
          bAmount: new Decimal(1350),
        }),
        createMockBalance({
          id: 'BAL-00000002',
          fCurrency: 'EUR',
          fAmount: new Decimal(500),
          bAmount: new Decimal(725),
        }),
      ];

      accountRepository.isOwnedByUser.mockResolvedValue(true);
      balanceRepository.findLatestByAccount.mockResolvedValue(mockBalances);

      // Act
      const result = await handler.execute(query);

      // Assert
      expect(result).toBeInstanceOf(GetAccountBalancesResult);
      expect(result.accountId).toBe(mockAccountId);
      expect(result.balances).toHaveLength(2);
      expect(result.baseCurrency).toBe('SGD');
      expect(accountRepository.isOwnedByUser).toHaveBeenCalledWith(
        mockAccountId,
        mockUserId,
      );
      expect(balanceRepository.findLatestByAccount).toHaveBeenCalledWith(
        mockAccountId,
      );
    });

    it('should throw AccountAccessDeniedForOrderError when user does not have access', async () => {
      // Arrange
      const query = new GetAccountBalancesQuery(mockAccountId, mockUserId);
      accountRepository.isOwnedByUser.mockResolvedValue(false);

      // Act & Assert
      await expect(handler.execute(query)).rejects.toThrow(
        AccountAccessDeniedForOrderError,
      );
      expect(accountRepository.isOwnedByUser).toHaveBeenCalledWith(
        mockAccountId,
        mockUserId,
      );
      expect(balanceRepository.findLatestByAccount).not.toHaveBeenCalled();
    });

    it('should return empty balances array when no balances found', async () => {
      // Arrange
      const query = new GetAccountBalancesQuery(mockAccountId, mockUserId);
      accountRepository.isOwnedByUser.mockResolvedValue(true);
      balanceRepository.findLatestByAccount.mockResolvedValue([]);

      // Act
      const result = await handler.execute(query);

      // Assert
      expect(result.balances).toEqual([]);
      expect(result.totalInBaseCurrency).toBe(0);
    });

    it('should calculate total in base currency correctly', async () => {
      // Arrange
      const query = new GetAccountBalancesQuery(mockAccountId, mockUserId);
      const mockBalances = [
        createMockBalance({
          fCurrency: 'USD',
          fAmount: new Decimal(1000),
          bAmount: new Decimal(1350),
        }),
        createMockBalance({
          fCurrency: 'EUR',
          fAmount: new Decimal(500),
          bAmount: new Decimal(750),
        }),
        createMockBalance({
          fCurrency: 'SGD',
          fAmount: new Decimal(200),
          bAmount: new Decimal(200),
        }),
      ];

      accountRepository.isOwnedByUser.mockResolvedValue(true);
      balanceRepository.findLatestByAccount.mockResolvedValue(mockBalances);

      // Act
      const result = await handler.execute(query);

      // Assert
      expect(result.totalInBaseCurrency).toBe(2300); // 1350 + 750 + 200
    });

    it('should map balance items correctly with exchange rate', async () => {
      // Arrange
      const query = new GetAccountBalancesQuery(mockAccountId, mockUserId);
      const mockBalances = [
        createMockBalance({
          fCurrency: 'USD',
          fAmount: new Decimal(1000),
          bAmount: new Decimal(1350),
        }),
      ];

      accountRepository.isOwnedByUser.mockResolvedValue(true);
      balanceRepository.findLatestByAccount.mockResolvedValue(mockBalances);

      // Act
      const result = await handler.execute(query);

      // Assert
      expect(result.balances[0]).toEqual({
        currency: 'USD',
        amount: 1000,
        amountInBaseCurrency: 1350,
        exchangeRate: 1.35,
      });
    });

    it('should handle zero fAmount with exchange rate of 1', async () => {
      // Arrange
      const query = new GetAccountBalancesQuery(mockAccountId, mockUserId);
      const mockBalances = [
        createMockBalance({
          fCurrency: 'USD',
          fAmount: new Decimal(0),
          bAmount: new Decimal(0),
        }),
      ];

      accountRepository.isOwnedByUser.mockResolvedValue(true);
      balanceRepository.findLatestByAccount.mockResolvedValue(mockBalances);

      // Act
      const result = await handler.execute(query);

      // Assert
      expect(result.balances[0].exchangeRate).toBe(1);
    });

    it('should handle null fAmount and bAmount gracefully', async () => {
      // Arrange
      const query = new GetAccountBalancesQuery(mockAccountId, mockUserId);
      const mockBalances = [
        createMockBalance({
          fCurrency: 'USD',
          fAmount: null as any,
          bAmount: null as any,
        }),
      ];

      accountRepository.isOwnedByUser.mockResolvedValue(true);
      balanceRepository.findLatestByAccount.mockResolvedValue(mockBalances);

      // Act
      const result = await handler.execute(query);

      // Assert
      expect(result.balances[0].amount).toBe(0);
      expect(result.balances[0].amountInBaseCurrency).toBe(0);
      expect(result.balances[0].exchangeRate).toBe(1);
    });

    it('should handle different account and user combinations', async () => {
      // Arrange
      const differentAccountId = 'ACC-00000002';
      const differentUserId = 'USR-00000002';
      const query = new GetAccountBalancesQuery(
        differentAccountId,
        differentUserId,
      );
      accountRepository.isOwnedByUser.mockResolvedValue(true);
      balanceRepository.findLatestByAccount.mockResolvedValue([]);

      // Act
      await handler.execute(query);

      // Assert
      expect(accountRepository.isOwnedByUser).toHaveBeenCalledWith(
        differentAccountId,
        differentUserId,
      );
      expect(balanceRepository.findLatestByAccount).toHaveBeenCalledWith(
        differentAccountId,
      );
    });

    it('should return correct structure for multiple currencies', async () => {
      // Arrange
      const query = new GetAccountBalancesQuery(mockAccountId, mockUserId);
      const mockBalances = [
        createMockBalance({
          id: 'BAL-00000001',
          fCurrency: 'USD',
          fAmount: new Decimal(1000),
          bAmount: new Decimal(1350),
        }),
        createMockBalance({
          id: 'BAL-00000002',
          fCurrency: 'EUR',
          fAmount: new Decimal(2000),
          bAmount: new Decimal(2900),
        }),
        createMockBalance({
          id: 'BAL-00000003',
          fCurrency: 'GBP',
          fAmount: new Decimal(500),
          bAmount: new Decimal(850),
        }),
      ];

      accountRepository.isOwnedByUser.mockResolvedValue(true);
      balanceRepository.findLatestByAccount.mockResolvedValue(mockBalances);

      // Act
      const result = await handler.execute(query);

      // Assert
      expect(result.balances).toHaveLength(3);
      expect(result.balances.map((b) => b.currency)).toEqual([
        'USD',
        'EUR',
        'GBP',
      ]);
      expect(result.totalInBaseCurrency).toBe(5100); // 1350 + 2900 + 850
    });
  });
});
