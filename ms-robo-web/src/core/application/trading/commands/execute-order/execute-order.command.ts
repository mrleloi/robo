import Decimal from 'decimal.js';

/**
 * Command for executing (filling) a trade order.
 */
export class ExecuteOrderCommand {
  constructor(
    public readonly orderId: string,
    public readonly executedBy: string,
    public readonly executedIp?: string,
    public readonly executionPrice?: Decimal,
    public readonly executedQuantity?: number,
  ) {}
}
