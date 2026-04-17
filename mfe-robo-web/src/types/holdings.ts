export interface HoldingItem {
  instrumentId: string;
  instrumentName: string;
  instrumentSymbol: string;
  assetClass: string;
  market: string;
  quantity: number;
  averageCost: number;
  costBasis: number;
  latestPrice: number | null;
  marketValue: number | null;
  unrealizedPL: number | null;
  unrealizedPLPercent: number | null;
  currency: string;
  weight: number | null;
}

export interface AccountHoldingsResponse {
  accountId: string;
  holdings: HoldingItem[];
  totalMarketValue: number;
  totalCostBasis: number;
  totalUnrealizedPL: number;
  totalUnrealizedPLPercent: number | null;
  currency: string;
}

export interface AccountSummaryResponse {
  accountId: string;
  accountName: string;
  totalValue: number;
  cashBalance: number;
  holdingsValue: number;
  totalCostBasis: number;
  totalUnrealizedPL: number;
  totalUnrealizedPLPercent: number | null;
  holdingsCount: number;
  openOrdersCount: number;
  currency: string;
}

export interface ValuationPoint {
  date: string;
  totalValue: number;
}

export interface ValuationHistoryResponse {
  accountId: string;
  data: ValuationPoint[];
  currency: string;
}
