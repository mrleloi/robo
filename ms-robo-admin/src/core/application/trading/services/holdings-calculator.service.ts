import Decimal from 'decimal.js';
import { HoldingWithValuation } from '@persistence/repositories/abstracts/account-holding.repository';
import { HoldingItem } from '../queries/get-account-holdings/get-account-holdings.result';

export interface HoldingsCalculationResult {
  holdings: HoldingItem[];
  totalMarketValue: number;
  totalCostBasis: number;
  totalUnrealizedPL: number;
  totalUnrealizedPLPercent: number | null;
}

export function calculateHoldings(
  holdingsWithValuation: HoldingWithValuation[],
): HoldingsCalculationResult {
  const { holdings, totalMarketValue, totalCostBasis } = mapHoldingsWithTotals(
    holdingsWithValuation,
  );

  applyPortfolioWeights(holdings, totalMarketValue.toNumber());

  const totalUnrealizedPL = totalMarketValue.minus(totalCostBasis);
  const totalUnrealizedPLPercent = totalCostBasis.greaterThan(0)
    ? totalUnrealizedPL.div(totalCostBasis).mul(100).toNumber()
    : null;

  return {
    holdings,
    totalMarketValue: totalMarketValue.toNumber(),
    totalCostBasis: totalCostBasis.toNumber(),
    totalUnrealizedPL: totalUnrealizedPL.toNumber(),
    totalUnrealizedPLPercent,
  };
}

function mapHoldingsWithTotals(holdingsWithValuation: HoldingWithValuation[]) {
  const holdings: HoldingItem[] = holdingsWithValuation.map(mapSingleHolding);

  const totalCostBasis = holdings.reduce(
    (sum, h) => sum.plus(h.costBasis),
    new Decimal(0),
  );

  const totalMarketValue = holdings.reduce(
    (sum, h) => sum.plus(h.marketValue ?? 0),
    new Decimal(0),
  );

  return { holdings, totalMarketValue, totalCostBasis };
}

function mapSingleHolding(h: HoldingWithValuation): HoldingItem {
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

function applyPortfolioWeights(holdings: HoldingItem[], totalMV: number): void {
  if (totalMV <= 0) {
    return;
  }

  for (const h of holdings) {
    if (h.marketValue !== null) {
      h.weight = (h.marketValue / totalMV) * 100;
    }
  }
}
