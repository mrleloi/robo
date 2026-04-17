import { OrderStatus } from '@persistence/entities';

/**
 * Result of cancelling an order
 */
export class CancelOrderResult {
  constructor(
    public readonly orderId: string,
    public readonly transRefCode: string,
    public readonly previousStatus: OrderStatus,
    public readonly currentStatus: OrderStatus,
    public readonly message: string,
  ) {}
}
