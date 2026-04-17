import { Injectable } from '@nestjs/common';
import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import Decimal from 'decimal.js';
import { GetValuationHistoryQuery } from './get-valuation-history.query';
import {
  GetValuationHistoryResult,
  ValuationPoint,
} from './get-valuation-history.result';
import {
  AccountRepository,
  AccountHoldingRepository,
  AccountBalanceRepository,
} from '@persistence/repositories';
import { TradeSource } from '@persistence/entities';
import { AccountAccessDeniedForOrderError } from '@core/domain/trading/errors';

@Injectable()
@QueryHandler(GetValuationHistoryQuery)
export class GetValuationHistoryHandler
  implements IQueryHandler<GetValuationHistoryQuery, GetValuationHistoryResult>
{
  constructor(
    private readonly accountRepository: AccountRepository,
    private readonly holdingRepository: AccountHoldingRepository,
    private readonly balanceRepository: AccountBalanceRepository,
  ) {}

  async execute(
    query: GetValuationHistoryQuery,
  ): Promise<GetValuationHistoryResult> {
    await this.validateAccountAccess(query.accountId, query.userId);

    const cutoffDate = this.getCutoffDate(query.months);

    const [holdings, balances] = await Promise.all([
      this.holdingRepository.findAll({
        accountId: query.accountId,
        tradeSource: TradeSource.INTERNAL,
      }),
      this.balanceRepository.findByAccount(query.accountId),
    ]);

    // Filter balances to INTERNAL trade source only
    const internalBalances = balances.filter(
      (b) => b.tradeSource === TradeSource.INTERNAL,
    );

    // Group holdings by lastBizDate and sum bValue
    const dateValueMap = new Map<string, Decimal>();

    for (const holding of holdings) {
      if (holding.lastBizDate < cutoffDate) continue;

      const dateKey = this.toDateString(holding.lastBizDate);
      const current = dateValueMap.get(dateKey) ?? new Decimal(0);
      const value = holding.bValue ?? new Decimal(0);
      dateValueMap.set(dateKey, current.plus(value));
    }

    // Add balance bAmount to the same date buckets
    for (const balance of internalBalances) {
      if (balance.lastBizDate < cutoffDate) continue;

      const dateKey = this.toDateString(balance.lastBizDate);
      const current = dateValueMap.get(dateKey) ?? new Decimal(0);
      const amount = balance.bAmount ?? new Decimal(0);
      dateValueMap.set(dateKey, current.plus(amount));
    }

    // Convert to sorted ValuationPoint array
    const data: ValuationPoint[] = Array.from(dateValueMap.entries()).map(
      ([date, value]) => ({
        date,
        totalValue: value.toNumber(),
      }),
    );
    data.sort((a, b) => a.date.localeCompare(b.date));

    return new GetValuationHistoryResult(query.accountId, data, 'SGD');
  }

  private async validateAccountAccess(
    accountId: string,
    userId: string,
  ): Promise<void> {
    const hasAccess = await this.accountRepository.isOwnedByUser(
      accountId,
      userId,
    );
    if (!hasAccess) {
      throw new AccountAccessDeniedForOrderError(accountId);
    }
  }

  private getCutoffDate(months: number): Date {
    const date = new Date();
    date.setMonth(date.getMonth() - months);
    date.setDate(1);
    date.setHours(0, 0, 0, 0);
    return date;
  }

  private toDateString(date: Date): string {
    return date.toISOString().split('T')[0];
  }
}
