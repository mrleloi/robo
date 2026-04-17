import { MonthEndValuationService } from '@core/application/trading/services/month-end-valuation.service';
import { AccountHoldingRepository } from '@persistence/repositories/abstracts/account-holding.repository';
import { AccountBalanceRepository } from '@persistence/repositories/abstracts/account-balance.repository';
import { AccountRepository } from '@persistence/repositories/abstracts/account.repository';
import { PublicHolidayRepository } from '@persistence/repositories/abstracts/public-holiday.repository';
import { IdGeneratorPort } from '@core/application/shared/ports/id-generator.port';
import { ConfigService } from '@nestjs/config';
import { EntityStatus, TradeSource } from '@persistence/entities';
import { Decimal } from 'decimal.js';
import type { HoldingWithValuation } from '@persistence/repositories/abstracts/account-holding.repository';

describe('MonthEndValuationService', () => {
  let service: MonthEndValuationService;
  let holdingRepo: jest.Mocked<AccountHoldingRepository>;
  let balanceRepo: jest.Mocked<AccountBalanceRepository>;
  let accountRepo: jest.Mocked<AccountRepository>;
  let holidayRepo: jest.Mocked<PublicHolidayRepository>;
  let idGenerator: jest.Mocked<IdGeneratorPort>;
  let configService: jest.Mocked<ConfigService>;

  const mockAccount1 = {
    id: 'ACC-00000001',
    status: EntityStatus.ACTIVE,
    name: 'Account 1',
  };

  const mockAccount2 = {
    id: 'ACC-00000002',
    status: EntityStatus.ACTIVE,
    name: 'Account 2',
  };

  const mockHolding = {
    id: 'HLD-00000001',
    tradeSource: TradeSource.BLOOMBERG,
    accountId: 'ACC-00000001',
    lastBizDate: new Date('2025-01-30'),
    instrumentId: 'INS-00000001',
    importCode: null,
    counterParty: null,
    fCurrency: 'USD',
    bCurrency: 'SGD',
    fbCurrRate: new Decimal('1.35'),
    quantity: new Decimal('100'),
    fLastDonePrice: new Decimal('50'),
    bLastDonePrice: new Decimal('67.5'),
    fValue: new Decimal('5000'),
    bValue: new Decimal('6750'),
  };

  const mockBalance = {
    id: 'BAL-00000001',
    tradeSource: TradeSource.BLOOMBERG,
    accountId: 'ACC-00000001',
    lastBizDate: new Date('2025-01-30'),
    importCode: null,
    fCurrency: 'USD',
    bCurrency: 'SGD',
    fbCurrRate: new Decimal('1.35'),
    fAmount: new Decimal('10000'),
    bAmount: new Decimal('13500'),
  };

  beforeEach(() => {
    holdingRepo = {
      findByAccountWithValuation: jest.fn(),
      upsertSnapshot: jest.fn(),
    } as unknown as jest.Mocked<AccountHoldingRepository>;

    balanceRepo = {
      findLatestByAccount: jest.fn(),
      upsertSnapshot: jest.fn(),
    } as unknown as jest.Mocked<AccountBalanceRepository>;

    accountRepo = {
      findByStatus: jest.fn(),
    } as unknown as jest.Mocked<AccountRepository>;

    holidayRepo = {
      findByYear: jest.fn(),
    } as unknown as jest.Mocked<PublicHolidayRepository>;

    idGenerator = {
      generate: jest.fn(),
      generateBatch: jest.fn(),
    } as jest.Mocked<IdGeneratorPort>;

    configService = {
      get: jest.fn(),
    } as unknown as jest.Mocked<ConfigService>;

    service = new MonthEndValuationService(
      holdingRepo,
      balanceRepo,
      accountRepo,
      holidayRepo,
      idGenerator,
      configService,
    );
  });

  describe('handleMonthEndValuation', () => {
    it('should skip when MONTH_END_CRON_ENABLED is not true', async () => {
      configService.get.mockReturnValue(undefined);

      await service.handleMonthEndValuation();

      expect(accountRepo.findByStatus).not.toHaveBeenCalled();
    });

    it('should skip when MONTH_END_CRON_ENABLED is false', async () => {
      configService.get.mockReturnValue('false');

      await service.handleMonthEndValuation();

      expect(accountRepo.findByStatus).not.toHaveBeenCalled();
    });

    it('should skip if today is not the last business day', async () => {
      configService.get.mockReturnValue('true');
      holidayRepo.findByYear.mockResolvedValue([]);
      // Mock today to be a mid-month date (Jan 15 2025 is a Wednesday)
      jest
        .spyOn(service, 'isTodayLastBusinessDayOfMonth')
        .mockResolvedValue(false);

      await service.handleMonthEndValuation();

      expect(accountRepo.findByStatus).not.toHaveBeenCalled();
    });

    it('should trigger snapshot when enabled and is last business day', async () => {
      configService.get.mockReturnValue('true');
      jest
        .spyOn(service, 'isTodayLastBusinessDayOfMonth')
        .mockResolvedValue(true);
      jest
        .spyOn(service, 'createMonthEndSnapshot')
        .mockResolvedValue(undefined);

      await service.handleMonthEndValuation();

      expect(service.createMonthEndSnapshot).toHaveBeenCalledWith(
        expect.any(Date),
      );
    });
  });

  describe('isTodayLastBusinessDayOfMonth', () => {
    it('should return true when date is the last business day', async () => {
      // Jan 31 2025 is a Friday (last biz day)
      holidayRepo.findByYear.mockResolvedValue([]);

      const result = await service.isTodayLastBusinessDayOfMonth(
        new Date(2025, 0, 31),
      );

      expect(result).toBe(true);
    });

    it('should return false when date is not the last business day', async () => {
      holidayRepo.findByYear.mockResolvedValue([]);

      const result = await service.isTodayLastBusinessDayOfMonth(
        new Date(2025, 0, 15),
      );

      expect(result).toBe(false);
    });

    it('should account for holidays when determining last biz day', async () => {
      // If Jan 31 2025 (Friday) is a holiday, last biz day = Jan 30 (Thursday)
      holidayRepo.findByYear.mockResolvedValue([
        {
          id: '1',
          date: new Date(2025, 0, 31),
          name: 'Test Holiday',
          country: 'SG',
        } as any,
      ]);

      const resultFalse = await service.isTodayLastBusinessDayOfMonth(
        new Date(2025, 0, 31),
      );
      expect(resultFalse).toBe(false);

      const resultTrue = await service.isTodayLastBusinessDayOfMonth(
        new Date(2025, 0, 30),
      );
      expect(resultTrue).toBe(true);
    });
  });

  describe('getLastBusinessDayOfMonth', () => {
    it('should return the last business day for a given month', async () => {
      holidayRepo.findByYear.mockResolvedValue([]);

      // Feb 2025: last day is 28th (Friday) — it IS a business day
      const result = await service.getLastBusinessDayOfMonth(2025, 1);

      expect(result.getDate()).toBe(28);
      expect(result.getMonth()).toBe(1);
    });
  });

  describe('createMonthEndSnapshot', () => {
    const snapshotDate = new Date(2025, 0, 31);

    it('should snapshot holdings and balances for all active accounts', async () => {
      accountRepo.findByStatus.mockResolvedValue([mockAccount1] as any);

      const holdingWithValuation: HoldingWithValuation = {
        holding: mockHolding as any,
        latestPrice: new Decimal('55'),
        marketValue: new Decimal('5500'),
        unrealizedPL: new Decimal('500'),
        unrealizedPLPercent: 10,
      };

      holdingRepo.findByAccountWithValuation.mockResolvedValue([
        holdingWithValuation,
      ]);
      balanceRepo.findLatestByAccount.mockResolvedValue([mockBalance] as any);
      idGenerator.generateBatch.mockResolvedValue(['HLD-SNAP-001']);
      // Second call for balances
      idGenerator.generateBatch
        .mockResolvedValueOnce(['HLD-SNAP-001'])
        .mockResolvedValueOnce(['BAL-SNAP-001']);

      await service.createMonthEndSnapshot(snapshotDate);

      expect(accountRepo.findByStatus).toHaveBeenCalledWith(
        EntityStatus.ACTIVE,
      );

      // Holdings upsert
      expect(holdingRepo.upsertSnapshot).toHaveBeenCalledWith(
        expect.objectContaining({
          id: 'HLD-SNAP-001',
          tradeSource: TradeSource.INTERNAL,
          accountId: 'ACC-00000001',
          lastBizDate: snapshotDate,
          instrumentId: 'INS-00000001',
          fCurrency: 'USD',
          bCurrency: 'SGD',
        }),
      );

      // Balance upsert
      expect(balanceRepo.upsertSnapshot).toHaveBeenCalledWith(
        expect.objectContaining({
          id: 'BAL-SNAP-001',
          tradeSource: TradeSource.INTERNAL,
          accountId: 'ACC-00000001',
          lastBizDate: snapshotDate,
          fCurrency: 'USD',
          bCurrency: 'SGD',
        }),
      );
    });

    it('should use market value for fValue when available', async () => {
      accountRepo.findByStatus.mockResolvedValue([mockAccount1] as any);

      const holdingWithValuation: HoldingWithValuation = {
        holding: mockHolding as any,
        latestPrice: new Decimal('55'),
        marketValue: new Decimal('5500'),
        unrealizedPL: new Decimal('500'),
        unrealizedPLPercent: 10,
      };

      holdingRepo.findByAccountWithValuation.mockResolvedValue([
        holdingWithValuation,
      ]);
      balanceRepo.findLatestByAccount.mockResolvedValue([]);
      idGenerator.generateBatch.mockResolvedValue(['HLD-SNAP-001']);

      await service.createMonthEndSnapshot(snapshotDate);

      expect(holdingRepo.upsertSnapshot).toHaveBeenCalledWith(
        expect.objectContaining({
          fValue: new Decimal('5500'),
          // bValue = marketValue * fbCurrRate = 5500 * 1.35 = 7425
          bValue: expect.any(Decimal),
        }),
      );

      const call = holdingRepo.upsertSnapshot.mock.calls[0][0];
      expect((call.bValue as Decimal).toFixed(2)).toBe('7425.00');
    });

    it('should fallback to holding fValue/bValue when marketValue is null', async () => {
      accountRepo.findByStatus.mockResolvedValue([mockAccount1] as any);

      const holdingWithValuation: HoldingWithValuation = {
        holding: mockHolding as any,
        latestPrice: null,
        marketValue: null,
        unrealizedPL: null,
        unrealizedPLPercent: null,
      };

      holdingRepo.findByAccountWithValuation.mockResolvedValue([
        holdingWithValuation,
      ]);
      balanceRepo.findLatestByAccount.mockResolvedValue([]);
      idGenerator.generateBatch.mockResolvedValue(['HLD-SNAP-001']);

      await service.createMonthEndSnapshot(snapshotDate);

      expect(holdingRepo.upsertSnapshot).toHaveBeenCalledWith(
        expect.objectContaining({
          fValue: new Decimal('5000'),
          bValue: new Decimal('6750'),
        }),
      );
    });

    it('should skip accounts with no holdings and no balances', async () => {
      accountRepo.findByStatus.mockResolvedValue([mockAccount1] as any);
      holdingRepo.findByAccountWithValuation.mockResolvedValue([]);
      balanceRepo.findLatestByAccount.mockResolvedValue([]);

      await service.createMonthEndSnapshot(snapshotDate);

      expect(holdingRepo.upsertSnapshot).not.toHaveBeenCalled();
      expect(balanceRepo.upsertSnapshot).not.toHaveBeenCalled();
      expect(idGenerator.generateBatch).not.toHaveBeenCalled();
    });

    it('should continue processing other accounts when one fails', async () => {
      accountRepo.findByStatus.mockResolvedValue([
        mockAccount1,
        mockAccount2,
      ] as any);

      // Account 1 fails on holdings fetch
      holdingRepo.findByAccountWithValuation
        .mockRejectedValueOnce(new Error('DB error'))
        .mockResolvedValueOnce([]);

      // Account 2 has a balance
      const account2Balance = {
        ...mockBalance,
        id: 'BAL-00000002',
        accountId: 'ACC-00000002',
      };
      balanceRepo.findLatestByAccount.mockResolvedValue([
        account2Balance,
      ] as any);

      idGenerator.generateBatch.mockResolvedValue(['BAL-SNAP-002']);

      await service.createMonthEndSnapshot(snapshotDate);

      // Account 2 balance should still be processed
      expect(balanceRepo.findLatestByAccount).toHaveBeenCalledWith(
        'ACC-00000002',
      );
      expect(balanceRepo.upsertSnapshot).toHaveBeenCalledWith(
        expect.objectContaining({
          accountId: 'ACC-00000002',
        }),
      );
    });

    it('should handle multiple holdings for one account', async () => {
      accountRepo.findByStatus.mockResolvedValue([mockAccount1] as any);

      const holding2 = {
        ...mockHolding,
        id: 'HLD-00000002',
        instrumentId: 'INS-00000002',
        fCurrency: 'SGD',
        bCurrency: 'SGD',
        fbCurrRate: new Decimal('1'),
      };

      holdingRepo.findByAccountWithValuation.mockResolvedValue([
        {
          holding: mockHolding as any,
          latestPrice: new Decimal('55'),
          marketValue: new Decimal('5500'),
          unrealizedPL: new Decimal('500'),
          unrealizedPLPercent: 10,
        },
        {
          holding: holding2 as any,
          latestPrice: new Decimal('30'),
          marketValue: new Decimal('3000'),
          unrealizedPL: new Decimal('200'),
          unrealizedPLPercent: 5,
        },
      ]);
      balanceRepo.findLatestByAccount.mockResolvedValue([]);

      idGenerator.generateBatch.mockResolvedValue([
        'HLD-SNAP-001',
        'HLD-SNAP-002',
      ]);

      await service.createMonthEndSnapshot(snapshotDate);

      expect(holdingRepo.upsertSnapshot).toHaveBeenCalledTimes(2);
      expect(idGenerator.generateBatch).toHaveBeenCalledWith(
        'AccountHolding',
        2,
      );
    });

    it('should handle multiple balances for one account', async () => {
      accountRepo.findByStatus.mockResolvedValue([mockAccount1] as any);
      holdingRepo.findByAccountWithValuation.mockResolvedValue([]);

      const balance2 = {
        ...mockBalance,
        id: 'BAL-00000002',
        fCurrency: 'SGD',
        bCurrency: 'SGD',
        fbCurrRate: new Decimal('1'),
        fAmount: new Decimal('5000'),
        bAmount: new Decimal('5000'),
      };

      balanceRepo.findLatestByAccount.mockResolvedValue([
        mockBalance,
        balance2,
      ] as any);

      idGenerator.generateBatch.mockResolvedValue([
        'BAL-SNAP-001',
        'BAL-SNAP-002',
      ]);

      await service.createMonthEndSnapshot(snapshotDate);

      expect(balanceRepo.upsertSnapshot).toHaveBeenCalledTimes(2);
      expect(idGenerator.generateBatch).toHaveBeenCalledWith(
        'AccountBalance',
        2,
      );
    });

    it('should do nothing when there are no active accounts', async () => {
      accountRepo.findByStatus.mockResolvedValue([]);

      await service.createMonthEndSnapshot(snapshotDate);

      expect(holdingRepo.findByAccountWithValuation).not.toHaveBeenCalled();
      expect(balanceRepo.findLatestByAccount).not.toHaveBeenCalled();
    });
  });
});
