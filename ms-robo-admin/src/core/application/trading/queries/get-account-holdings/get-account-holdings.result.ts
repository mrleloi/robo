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

export class GetAccountHoldingsResult {
  constructor(
    public readonly accountId: string,
    public readonly holdings: HoldingItem[],
    public readonly totalMarketValue: number,
    public readonly totalCostBasis: number,
    public readonly totalUnrealizedPL: number,
    public readonly totalUnrealizedPLPercent: number | null,
    public readonly currency: string,
  ) {}
}
