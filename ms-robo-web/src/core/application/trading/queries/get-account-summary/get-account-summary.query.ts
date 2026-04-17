/**
 * Query for getting account summary (total value, holdings, cash)
 */
export class GetAccountSummaryQuery {
  constructor(
    public readonly accountId: string,
    public readonly userId: string,
  ) {}
}
