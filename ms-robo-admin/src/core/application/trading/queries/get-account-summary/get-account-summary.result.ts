export class GetAccountSummaryResult {
  constructor(
    public readonly accountId: string,
    public readonly accountName: string,
    public readonly totalValue: number,
    public readonly cashBalance: number,
    public readonly holdingsValue: number,
    public readonly totalCostBasis: number,
    public readonly totalUnrealizedPL: number,
    public readonly totalUnrealizedPLPercent: number | null,
    public readonly holdingsCount: number,
    public readonly openOrdersCount: number,
    public readonly currency: string,
  ) {}
}
