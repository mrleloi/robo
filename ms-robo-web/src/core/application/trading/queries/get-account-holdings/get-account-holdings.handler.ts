import { Injectable } from '@nestjs/common';
import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import Decimal from 'decimal.js';
import { GetAccountHoldingsQuery } from './get-account-holdings.query';
import {
  GetAccountHoldingsResult,
  HoldingItem,
} from './get-account-holdings.result';
import {
  AccountRepository,
  AccountHoldingRepository,
} from '@persistence/repositories';
import { AccountAccessDeniedForOrderError } from '@core/domain/trading/errors';

@Injectable()
@QueryHandler(GetAccountHoldingsQuery)
export class GetAccountHoldingsHandler
  implements IQueryHandler<GetAccountHoldingsQuery, GetAccountHoldingsResult>
{
  constructor(
    private readonly accountRepository: AccountRepository,
    private readonly holdingRepository: AccountHoldingRepository,
  ) {}

  async execute(
    query: GetAccountHoldingsQuery,
  ): Promise<GetAccountHoldingsResult> {
    await this.validateAccountAccess(query.accountId, query.userId);

    const holdingsWithValuation =
      await this.holdingRepository.findByAccountWithValuation(query.accountId);

    const { holdings, totalMarketValue, totalCostBasis } =
      this.mapHoldingsWithTotals(holdingsWithValuation);

    this.assignWeights(holdings, totalMarketValue.toNumber());

    const totalUnrealizedPL = totalMarketValue.minus(totalCostBasis);
    const totalUnrealizedPLPercent = totalCostBasis.greaterThan(0)
      ? totalUnrealizedPL.div(totalCostBasis).mul(100).toNumber()
      : null;

    return new GetAccountHoldingsResult(
      query.accountId,
      holdings,
      totalMarketValue.toNumber(),
      totalCostBasis.toNumber(),
      totalUnrealizedPL.toNumber(),
      totalUnrealizedPLPercent,
      'SGD',
    );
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

  private mapHoldingsWithTotals(holdingsWithValuation: any[]): {
    holdings: HoldingItem[];
    totalMarketValue: Decimal;
    totalCostBasis: Decimal;
  } {
    let totalMarketValue = new Decimal(0);
    let totalCostBasis = new Decimal(0);

    const holdings: HoldingItem[] = holdingsWithValuation.map((h) => {
      const item = this.mapSingleHolding(h);

      totalCostBasis = totalCostBasis.plus(item.costBasis);
      if (item.marketValue !== null) {
        totalMarketValue = totalMarketValue.plus(item.marketValue);
      }

      return item;
    });

    return { holdings, totalMarketValue, totalCostBasis };
  }

  private mapSingleHolding(h: any): HoldingItem {
    const costBasis = h.holding.fValue?.toNumber() ?? 0;
    const quantity = h.holding.quantity?.toNumber() ?? 0;
    const marketValue = h.marketValue?.toNumber() ?? null;
    const averageCost = quantity > 0 ? costBasis / quantity : 0;

    return {
      instrumentId: h.holding.instrumentId,
      instrumentName: h.holding.instrument?.name ?? '',
      instrumentSymbol: h.holding.instrument?.shortName ?? '',
      assetClass: h.holding.instrument?.assetClass ?? '',
      market: h.holding.instrument?.market ?? '',
      quantity,
      averageCost,
      costBasis,
      latestPrice: h.latestPrice?.toNumber() ?? null,
      marketValue,
      unrealizedPL: h.unrealizedPL?.toNumber() ?? null,
      unrealizedPLPercent: h.unrealizedPLPercent,
      currency: h.holding.fCurrency ?? 'SGD',
      weight: null,
    };
  }

  private assignWeights(holdings: HoldingItem[], totalMV: number): void {
    if (totalMV <= 0) return;
    for (const h of holdings) {
      if (h.marketValue !== null) {
        h.weight = (h.marketValue / totalMV) * 100;
      }
    }
  }
}
