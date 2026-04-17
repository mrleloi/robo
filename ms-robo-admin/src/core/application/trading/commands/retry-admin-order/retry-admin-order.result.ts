import { OrderStatus } from '@persistence/entities';

/**
 * Result of retrying a rejected order
 */
export class RetryAdminOrderResult {
  constructor(
    public readonly orderId: string,
    public readonly transRefCode: string,
    public readonly previousStatus: OrderStatus,
    public readonly currentStatus: OrderStatus,
    public readonly eTransCode: string | null,
    public readonly message: string,
  ) {}
}
