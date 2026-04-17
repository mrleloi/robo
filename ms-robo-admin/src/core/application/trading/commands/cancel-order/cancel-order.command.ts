/**
 * Command for cancelling an existing order
 */
export class CancelOrderCommand {
  constructor(
    public readonly orderId: string,
    public readonly userId: string,
    public readonly cancelledBy: string,
    public readonly cancelledIp?: string,
  ) {}
}
