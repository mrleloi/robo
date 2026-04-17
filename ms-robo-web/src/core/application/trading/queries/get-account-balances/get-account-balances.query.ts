/**
 * Query for getting account cash balances
 */
export class GetAccountBalancesQuery {
  constructor(
    public readonly accountId: string,
    public readonly userId: string,
  ) {}
}
