/**
 * Query for getting user's open/pending orders
 */
export class GetOpenOrdersQuery {
  constructor(
    public readonly userId: string,
    public readonly accountId?: string,
  ) {}
}
