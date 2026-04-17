import { OrderStatus } from '@persistence/entities';

/**
 * Result of placing an order
 */
export class PlaceOrderResult {
  constructor(
    public readonly orderId: string,
    public readonly transRefCode: string,
    public readonly status: OrderStatus,
    public readonly message: string,
    public readonly settlementDate: Date,
  ) {}
}
