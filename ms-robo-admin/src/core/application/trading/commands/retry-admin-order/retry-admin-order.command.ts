/**
 * Command for retrying a rejected order (admin action)
 */
export class RetryAdminOrderCommand {
  constructor(
    public readonly orderId: string,
    public readonly retriedBy: string,
    public readonly retriedIp?: string,
  ) {}
}
