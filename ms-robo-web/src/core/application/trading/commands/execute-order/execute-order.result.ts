/**
 * Result of executing (filling) a trade order.
 */
export class ExecuteOrderResult {
  constructor(
    public readonly orderId: string,
    public readonly previousStatus: string,
    public readonly newStatus: string,
    public readonly message: string,
    public readonly balanceChange?: string,
    public readonly holdingChange?: string,
  ) {}
}
