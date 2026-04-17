import { GetAccountSummaryHandler } from './get-account-summary.handler';
import { GetAccountSummaryQuery } from './get-account-summary.query';
import {
  AccountRepository,
  AccountHoldingRepository,
  AccountBalanceRepository,
  AccountMovementRepository,
  HoldingWithValuation,
} from '@persistence/repositories';
import {
  AccountNotFoundForOrderError,
  AccountAccessDeniedForOrderError,
} from '@core/domain/trading/errors';
import {
  AccountEntity,
  EntityStatus,
  TradeSource,
} from '@persistence/entities';
import { AccountHoldingEntity } from '@persistence/entities';
import Decimal from 'decimal.js';

describe('GetAccountSummaryHandler', () => {
  let handler: GetAccountSummaryHandler;
  let accountRepository: jest.Mocked<AccountRepository>;
  let holdingRepository: jest.Mocked<AccountHoldingRepository>;
  let balanceRepository: jest.Mocked<AccountBalanceRepository>;
  let movementRepository: jest.Mocked<AccountMovementRepository>;

  const mockAccountId = 'ACC-00000001';
  const mockUserId = 'USR-00000001';

  const mockAccount: Partial<AccountEntity> = {
    id: mockAccountId,
    name: 'Test Account',
    status: EntityStatus.ACTIVE,
    agentId: 'AGT-00000001',
    accountGroupId: 'GRP-00000001',
  };

  const createMockHolding = (
    id: string,
    marketValue: number | null,
    fValue: number | null,
  ): HoldingWithValuation => ({
    holding: {
      id,
      accountId: mockAccountId,
      instrumentId: 'INS-00000001',
      tradeSource: TradeSource.INTERNAL,
      lastBizDate: new Date(),
      fCurrency: 'SGD',
      bCurrency: 'SGD',
      fbCurrRate: new Decimal(1),
      quantity: new Decimal(100),
      fLastDonePrice: new Decimal(10),
      bLastDonePrice: new Decimal(10),
      fValue: fValue !== null ? new Decimal(fValue) : null,
      bValue: fValue !== null ? new Decimal(fValue) : null,
      importCode: null,
      counterParty: null,
    } as AccountHoldingEntity,
    latestPrice: marketValue !== null ? new Decimal(marketValue / 100) : null,
    marketValue: marketValue !== null ? new Decimal(marketValue) : null,
    unrealizedPL:
      marketValue !== null && fValue !== null
        ? new Decimal(marketValue - fValue)
        : null,
    unrealizedPLPercent:
      marketValue !== null && fValue !== null && fValue > 0
        ? ((marketValue - fValue) / fValue) * 100
        : null,
  });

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

    balanceRepository = {
      findById: jest.fn(),
      findByAccount: jest.fn(),
      findByAccountAndCurrency: jest.fn(),
      findLatestByAccount: jest.fn(),
      getTotalBalanceInBaseCurrency: jest.fn(),
    } as jest.Mocked<AccountBalanceRepository>;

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

    handler = new GetAccountSummaryHandler(
      accountRepository,
      holdingRepository,
      balanceRepository,
      movementRepository,
    );
  });

  describe('execute', () => {
    it('should return account summary with correct calculations', async () => {
      // Arrange
      const query = new GetAccountSummaryQuery(mockAccountId, mockUserId);
      const mockHoldings: HoldingWithValuation[] = [
        createMockHolding('HLD-001', 1200, 1000),
        createMockHolding('HLD-002', 800, 700),
      ];

      accountRepository.findById.mockResolvedValue(
        mockAccount as AccountEntity,
      );
      accountRepository.isOwnedByUser.mockResolvedValue(true);
      holdingRepository.findByAccountWithValuation.mockResolvedValue(
        mockHoldings,
      );
      balanceRepository.getTotalBalanceInBaseCurrency.mockResolvedValue({
        total: '5000',
        currency: 'SGD',
      });
      movementRepository.findOpenOrders.mockResolvedValue([
        {} as any,
        {} as any,
      ]);

      // Act
      const result = await handler.execute(query);

      // Assert
      expect(result).toBeDefined();
      expect(result.accountId).toBe(mockAccountId);
      expect(result.accountName).toBe('Test Account');
      expect(result.holdingsValue).toBe(2000); // 1200 + 800
      expect(result.totalCostBasis).toBe(1700); // 1000 + 700
      expect(result.cashBalance).toBe(5000);
      expect(result.totalValue).toBe(7000); // 2000 + 5000
      expect(result.totalUnrealizedPL).toBe(300); // 2000 - 1700
      expect(result.totalUnrealizedPLPercent).toBeCloseTo(17.647, 2); // (300/1700)*100
      expect(result.holdingsCount).toBe(2);
      expect(result.openOrdersCount).toBe(2);
      expect(result.currency).toBe('SGD');

      expect(accountRepository.findById).toHaveBeenCalledWith(mockAccountId);
      expect(accountRepository.isOwnedByUser).toHaveBeenCalledWith(
        mockAccountId,
        mockUserId,
      );
      expect(holdingRepository.findByAccountWithValuation).toHaveBeenCalledWith(
        mockAccountId,
      );
      expect(
        balanceRepository.getTotalBalanceInBaseCurrency,
      ).toHaveBeenCalledWith(mockAccountId);
      expect(movementRepository.findOpenOrders).toHaveBeenCalledWith(
        mockAccountId,
      );
    });

    it('should throw AccountNotFoundForOrderError when account is not found', async () => {
      // Arrange
      const query = new GetAccountSummaryQuery('ACC-99999999', mockUserId);
      accountRepository.findById.mockResolvedValue(null);

      // Act & Assert
      await expect(handler.execute(query)).rejects.toThrow(
        AccountNotFoundForOrderError,
      );
      expect(accountRepository.findById).toHaveBeenCalledWith('ACC-99999999');
      expect(accountRepository.isOwnedByUser).not.toHaveBeenCalled();
    });

    it('should throw AccountAccessDeniedForOrderError when user does not have access', async () => {
      // Arrange
      const query = new GetAccountSummaryQuery(mockAccountId, 'USR-99999999');
      accountRepository.findById.mockResolvedValue(
        mockAccount as AccountEntity,
      );
      accountRepository.isOwnedByUser.mockResolvedValue(false);

      // Act & Assert
      await expect(handler.execute(query)).rejects.toThrow(
        AccountAccessDeniedForOrderError,
      );
      expect(accountRepository.findById).toHaveBeenCalledWith(mockAccountId);
      expect(accountRepository.isOwnedByUser).toHaveBeenCalledWith(
        mockAccountId,
        'USR-99999999',
      );
      expect(
        holdingRepository.findByAccountWithValuation,
      ).not.toHaveBeenCalled();
    });

    it('should return summary with zero holdings when no holdings exist', async () => {
      // Arrange
      const query = new GetAccountSummaryQuery(mockAccountId, mockUserId);

      accountRepository.findById.mockResolvedValue(
        mockAccount as AccountEntity,
      );
      accountRepository.isOwnedByUser.mockResolvedValue(true);
      holdingRepository.findByAccountWithValuation.mockResolvedValue([]);
      balanceRepository.getTotalBalanceInBaseCurrency.mockResolvedValue({
        total: '10000',
        currency: 'SGD',
      });
      movementRepository.findOpenOrders.mockResolvedValue([]);

      // Act
      const result = await handler.execute(query);

      // Assert
      expect(result.holdingsValue).toBe(0);
      expect(result.totalCostBasis).toBe(0);
      expect(result.cashBalance).toBe(10000);
      expect(result.totalValue).toBe(10000);
      expect(result.totalUnrealizedPL).toBe(0);
      expect(result.totalUnrealizedPLPercent).toBeNull();
      expect(result.holdingsCount).toBe(0);
      expect(result.openOrdersCount).toBe(0);
    });

    it('should handle holdings with null market values', async () => {
      // Arrange
      const query = new GetAccountSummaryQuery(mockAccountId, mockUserId);
      const mockHoldings: HoldingWithValuation[] = [
        createMockHolding('HLD-001', null, 1000),
        createMockHolding('HLD-002', 800, 700),
      ];

      accountRepository.findById.mockResolvedValue(
        mockAccount as AccountEntity,
      );
      accountRepository.isOwnedByUser.mockResolvedValue(true);
      holdingRepository.findByAccountWithValuation.mockResolvedValue(
        mockHoldings,
      );
      balanceRepository.getTotalBalanceInBaseCurrency.mockResolvedValue({
        total: '5000',
        currency: 'SGD',
      });
      movementRepository.findOpenOrders.mockResolvedValue([]);

      // Act
      const result = await handler.execute(query);

      // Assert
      expect(result.holdingsValue).toBe(800); // Only the one with market value
      expect(result.totalCostBasis).toBe(1700); // 1000 + 700
      expect(result.holdingsCount).toBe(2);
    });

    it('should handle holdings with null fValue (cost basis)', async () => {
      // Arrange
      const query = new GetAccountSummaryQuery(mockAccountId, mockUserId);
      const mockHoldings: HoldingWithValuation[] = [
        createMockHolding('HLD-001', 1200, null),
        createMockHolding('HLD-002', 800, 700),
      ];

      accountRepository.findById.mockResolvedValue(
        mockAccount as AccountEntity,
      );
      accountRepository.isOwnedByUser.mockResolvedValue(true);
      holdingRepository.findByAccountWithValuation.mockResolvedValue(
        mockHoldings,
      );
      balanceRepository.getTotalBalanceInBaseCurrency.mockResolvedValue({
        total: '5000',
        currency: 'SGD',
      });
      movementRepository.findOpenOrders.mockResolvedValue([]);

      // Act
      const result = await handler.execute(query);

      // Assert
      expect(result.holdingsValue).toBe(2000); // 1200 + 800
      expect(result.totalCostBasis).toBe(700); // Only the one with fValue
    });

    it('should return null for unrealized PL percent when total cost basis is zero', async () => {
      // Arrange
      const query = new GetAccountSummaryQuery(mockAccountId, mockUserId);
      const mockHoldings: HoldingWithValuation[] = [
        createMockHolding('HLD-001', 1000, null), // null fValue
      ];

      accountRepository.findById.mockResolvedValue(
        mockAccount as AccountEntity,
      );
      accountRepository.isOwnedByUser.mockResolvedValue(true);
      holdingRepository.findByAccountWithValuation.mockResolvedValue(
        mockHoldings,
      );
      balanceRepository.getTotalBalanceInBaseCurrency.mockResolvedValue({
        total: '5000',
        currency: 'SGD',
      });
      movementRepository.findOpenOrders.mockResolvedValue([]);

      // Act
      const result = await handler.execute(query);

      // Assert
      expect(result.totalUnrealizedPLPercent).toBeNull();
    });

    it('should use empty string for account name when name is null', async () => {
      // Arrange
      const query = new GetAccountSummaryQuery(mockAccountId, mockUserId);
      const accountWithNullName: Partial<AccountEntity> = {
        ...mockAccount,
        name: null,
      };

      accountRepository.findById.mockResolvedValue(
        accountWithNullName as AccountEntity,
      );
      accountRepository.isOwnedByUser.mockResolvedValue(true);
      holdingRepository.findByAccountWithValuation.mockResolvedValue([]);
      balanceRepository.getTotalBalanceInBaseCurrency.mockResolvedValue({
        total: '0',
        currency: 'SGD',
      });
      movementRepository.findOpenOrders.mockResolvedValue([]);

      // Act
      const result = await handler.execute(query);

      // Assert
      expect(result.accountName).toBe('');
    });
  });
});
