export interface ValuationPoint {
  date: string;
  totalValue: number;
}

export class GetValuationHistoryResult {
  constructor(
    public readonly accountId: string,
    public readonly data: ValuationPoint[],
    public readonly currency: string,
  ) {}
}
