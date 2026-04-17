/**
 * Query for getting account holdings with valuation (admin — no ownership check)
 */
export class GetAdminAccountHoldingsQuery {
  constructor(public readonly accountId: string) {}
}
