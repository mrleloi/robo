import { BaseOrderFields } from '../../shared/order-result.types';

export interface OrderItem extends BaseOrderFields {
  createdAt: Date;
}

export class GetMyOrdersResult {
  constructor(
    public readonly items: OrderItem[],
    public readonly total: number,
    public readonly page: number,
    public readonly limit: number,
    public readonly totalPages: number,
  ) {}
}
