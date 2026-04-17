/**
 * Query for getting account holdings with valuation
 */
export class GetAccountHoldingsQuery {
  constructor(
    public readonly accountId: string,
    public readonly userId: string,
  ) {}
}
