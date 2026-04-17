/**
 * Query for listing all orders with filters (admin view — no user scoping)
 */
export class GetAdminOrdersQuery {
  constructor(
    public readonly page: number = 1,
    public readonly limit: number = 20,
    public readonly sortBy: string = 'lastBizDate',
    public readonly sortOrder: 'ASC' | 'DESC' = 'DESC',
    public readonly accountId?: string,
    public readonly instrumentId?: string,
    public readonly transStatus?: string,
    public readonly transCode?: string,
    public readonly fromDate?: Date,
    public readonly toDate?: Date,
  ) {}
}
