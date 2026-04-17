import Decimal from 'decimal.js';

/**
 * Command to generate BUY orders from a portfolio's target allocation
 * when a deposit (funding request) is approved.
 */
export class GenerateAllocationOrdersCommand {
  constructor(
    public readonly accountId: string,
    public readonly depositAmount: Decimal,
    public readonly currency: string,
    public readonly fundingRequestId: string,
    public readonly createdBy: string,
    public readonly createdIp?: string,
  ) {}
}
