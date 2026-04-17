import { Inject, Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { ConfigService } from '@nestjs/config';
import { BusinessDayService } from '@core/domain/shared/services/business-day.service';
import { AccountHoldingRepository } from '@persistence/repositories/abstracts/account-holding.repository';
import { AccountBalanceRepository } from '@persistence/repositories/abstracts/account-balance.repository';
import { AccountRepository } from '@persistence/repositories/abstracts/account.repository';
import { PublicHolidayRepository } from '@persistence/repositories/abstracts/public-holiday.repository';
import { EntityStatus, TradeSource } from '@persistence/entities';
import { IdGeneratorPort } from '@core/application/shared/ports/id-generator.port';
import { EntityTypes } from '@core/domain/shared/entity-types';
import {
  ACCOUNT_HOLDING_REPOSITORY,
  ACCOUNT_BALANCE_REPOSITORY,
  ACCOUNT_REPOSITORY,
  PUBLIC_HOLIDAY_REPOSITORY,
  ID_GENERATOR,
} from '@shared/constants/injection-tokens';

/**
 * MonthEndValuationService
 *
 * Handles scheduled month-end valuation snapshots.
 * On the last business day of each month, captures current
 * holdings valuations and cash balances for reporting.
 *
 * Business day = not a weekend, not a public holiday (SG).
 *
 * Activation: Set MONTH_END_CRON_ENABLED=true in env.
 */
@Injectable()
export class MonthEndValuationService {
  private readonly logger = new Logger(MonthEndValuationService.name);

  constructor(
    @Inject(ACCOUNT_HOLDING_REPOSITORY)
    private readonly holdingRepo: AccountHoldingRepository,
    @Inject(ACCOUNT_BALANCE_REPOSITORY)
    private readonly balanceRepo: AccountBalanceRepository,
    @Inject(ACCOUNT_REPOSITORY)
    private readonly accountRepo: AccountRepository,
    @Inject(PUBLIC_HOLIDAY_REPOSITORY)
    private readonly holidayRepo: PublicHolidayRepository,
    @Inject(ID_GENERATOR)
    private readonly idGenerator: IdGeneratorPort,
    private readonly configService: ConfigService,
  ) {}

  /**
   * Cron job: runs at 18:00 every day.
   * Checks env toggle + last-business-day logic inside the handler,
   * so the job can also be triggered manually for any date.
   */
  @Cron(CronExpression.EVERY_DAY_AT_6PM, {
    name: 'month-end-valuation',
  })
  async handleMonthEndValuation(): Promise<void> {
    const enabled =
      this.configService.get<string>('MONTH_END_CRON_ENABLED') === 'true';

    if (!enabled) {
      return;
    }

    const today = new Date();
    this.logger.log(
      `Month-end valuation check triggered for ${today.toISOString()}`,
    );

    const isLastBizDay = await this.isTodayLastBusinessDayOfMonth(today);

    if (!isLastBizDay) {
      this.logger.log(
        'Today is not the last business day of the month. Skipping.',
      );
      return;
    }

    this.logger.log(
      'Today is the last business day. Starting month-end valuation snapshot.',
    );

    await this.createMonthEndSnapshot(today);
  }

  /**
   * Determine whether `today` is the last business day
   * of the current month.
   */
  async isTodayLastBusinessDayOfMonth(today: Date): Promise<boolean> {
    const year = today.getFullYear();
    const month = today.getMonth();

    const holidays = await this.getHolidayDates(year);

    const lastBizDay = BusinessDayService.getLastBusinessDayOfMonth(
      year,
      month,
      holidays,
    );

    return this.isSameDate(today, lastBizDay);
  }

  /**
   * Get the last business day of a given month.
   * @param year - Full year (e.g. 2025)
   * @param month - 0-based month (0=Jan, 11=Dec)
   */
  async getLastBusinessDayOfMonth(year: number, month: number): Promise<Date> {
    const holidays = await this.getHolidayDates(year);
    return BusinessDayService.getLastBusinessDayOfMonth(year, month, holidays);
  }

  /**
   * Create a month-end snapshot for all active accounts.
   * Captures both holdings valuations and cash balances.
   *
   * For each active account:
   * 1. Copies current holdings as snapshot rows (tradeSource=INTERNAL, lastBizDate=snapshotDate)
   * 2. Copies current cash balances as snapshot rows
   *
   * Uses upsert (INSERT ON CONFLICT UPDATE) for idempotency —
   * re-running for the same date safely overwrites previous data.
   *
   * Errors on individual accounts are caught and logged so one
   * failing account does not abort the entire batch.
   */
  async createMonthEndSnapshot(snapshotDate: Date): Promise<void> {
    this.logger.log(
      `Month-end snapshot started for ${snapshotDate.toISOString()}.`,
    );

    const accounts = await this.accountRepo.findByStatus(EntityStatus.ACTIVE);
    this.logger.log(`Found ${accounts.length} active accounts to snapshot.`);

    let successCount = 0;
    let errorCount = 0;

    for (const account of accounts) {
      try {
        await this.snapshotAccountHoldings(account.id, snapshotDate);
        await this.snapshotAccountBalances(account.id, snapshotDate);
        successCount++;
      } catch (error) {
        errorCount++;
        this.logger.error(
          `Failed to snapshot account ${account.id}: ${error instanceof Error ? error.message : String(error)}`,
        );
      }
    }

    this.logger.log(
      `Month-end snapshot completed for ${snapshotDate.toISOString()}. ` +
        `Success: ${successCount}, Errors: ${errorCount}`,
    );
  }

  /**
   * Snapshot holdings for a single account.
   * Reads current holdings with valuation and upserts them
   * with tradeSource=INTERNAL and lastBizDate=snapshotDate.
   */
  private async snapshotAccountHoldings(
    accountId: string,
    snapshotDate: Date,
  ): Promise<void> {
    const holdingsWithValuation =
      await this.holdingRepo.findByAccountWithValuation(accountId);

    if (holdingsWithValuation.length === 0) {
      return;
    }

    const holdingIds = await this.idGenerator.generateBatch(
      EntityTypes.ACCOUNT_HOLDING,
      holdingsWithValuation.length,
    );

    for (let i = 0; i < holdingsWithValuation.length; i++) {
      const { holding, marketValue } = holdingsWithValuation[i];

      await this.holdingRepo.upsertSnapshot({
        id: holdingIds[i],
        tradeSource: TradeSource.INTERNAL,
        accountId: holding.accountId,
        lastBizDate: snapshotDate,
        instrumentId: holding.instrumentId,
        importCode: null,
        counterParty: holding.counterParty,
        fCurrency: holding.fCurrency,
        bCurrency: holding.bCurrency,
        fbCurrRate: holding.fbCurrRate,
        quantity: holding.quantity,
        fLastDonePrice: holding.fLastDonePrice,
        bLastDonePrice: holding.bLastDonePrice,
        fValue: marketValue ?? holding.fValue,
        bValue: marketValue
          ? marketValue.mul(holding.fbCurrRate)
          : holding.bValue,
      });
    }
  }

  /**
   * Snapshot cash balances for a single account.
   * Reads latest balances and upserts them with
   * tradeSource=INTERNAL and lastBizDate=snapshotDate.
   */
  private async snapshotAccountBalances(
    accountId: string,
    snapshotDate: Date,
  ): Promise<void> {
    const balances = await this.balanceRepo.findLatestByAccount(accountId);

    if (balances.length === 0) {
      return;
    }

    const balanceIds = await this.idGenerator.generateBatch(
      EntityTypes.ACCOUNT_BALANCE,
      balances.length,
    );

    for (let i = 0; i < balances.length; i++) {
      const balance = balances[i];

      await this.balanceRepo.upsertSnapshot({
        id: balanceIds[i],
        tradeSource: TradeSource.INTERNAL,
        accountId: balance.accountId,
        lastBizDate: snapshotDate,
        importCode: null,
        fCurrency: balance.fCurrency,
        bCurrency: balance.bCurrency,
        fbCurrRate: balance.fbCurrRate,
        fAmount: balance.fAmount,
        bAmount: balance.bAmount,
      });
    }
  }

  /**
   * Load public holidays for a given year as Date[].
   */
  private async getHolidayDates(year: number): Promise<Date[]> {
    const holidays = await this.holidayRepo.findByYear(year, 'SG');
    return holidays.map((h) => new Date(h.date));
  }

  /**
   * Compare two dates by year, month, and day only.
   */
  private isSameDate(a: Date, b: Date): boolean {
    return (
      a.getFullYear() === b.getFullYear() &&
      a.getMonth() === b.getMonth() &&
      a.getDate() === b.getDate()
    );
  }
}
