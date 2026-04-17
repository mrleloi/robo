import { OrderStatus } from '@persistence/entities';

/**
 * Query for getting user's orders with filters
 */
export class GetMyOrdersQuery {
  constructor(
    public readonly userId: string,
    public readonly accountId?: string,
    public readonly instrumentId?: string,
    public readonly status?: OrderStatus,
    public readonly side?: 'buy' | 'sell',
    public readonly fromDate?: Date,
    public readonly toDate?: Date,
    public readonly page: number = 1,
    public readonly limit: number = 20,
    public readonly sortBy: string = 'createdAt',
    public readonly sortOrder: 'ASC' | 'DESC' = 'DESC',
  ) {}
}
