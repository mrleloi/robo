import { TradeSource } from '@persistence/entities';

/**
 * Query for listing all holdings with pagination and filters (admin view)
 */
export class GetAllHoldingsQuery {
  constructor(
    public readonly page: number = 1,
    public readonly limit: number = 20,
    public readonly sortBy: string = 'lastBizDate',
    public readonly sortOrder: 'ASC' | 'DESC' = 'DESC',
    public readonly accountId?: string,
    public readonly instrumentId?: string,
    public readonly tradeSource?: TradeSource,
  ) {}
}
