export interface AllHoldingsItem {
  id: string;
  accountId: string;
  accountName: string | null;
  instrumentId: string;
  instrumentName: string | null;
  instrumentSymbol: string | null;
  tradeSource: string;
  quantity: number;
  fLastDonePrice: number;
  bLastDonePrice: number;
  fValue: number | null;
  bValue: number | null;
  fCurrency: string;
  bCurrency: string;
  fbCurrRate: number;
  lastBizDate: Date;
  createdAt: Date;
  updatedAt: Date | null;
}

export class GetAllHoldingsResult {
  constructor(
    public readonly items: AllHoldingsItem[],
    public readonly total: number,
    public readonly page: number,
    public readonly limit: number,
    public readonly totalPages: number,
  ) {}
}
