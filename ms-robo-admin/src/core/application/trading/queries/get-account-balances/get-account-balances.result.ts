export interface BalanceItem {
  currency: string;
  amount: number;
  amountInBaseCurrency: number;
  exchangeRate: number;
}

export class GetAccountBalancesResult {
  constructor(
    public readonly accountId: string,
    public readonly balances: BalanceItem[],
    public readonly totalInBaseCurrency: number,
    public readonly baseCurrency: string,
  ) {}
}
