import { Decimal } from 'decimal.js';

/**
 * Command for creating an investment redemption request
 */
export class CreateInvestmentRedemptionCommand {
  constructor(
    public readonly accountId: string,
    public readonly requesterId: string,
    public readonly holdingId: string,
    public readonly instrumentId: string,
    public readonly instrumentCode: string,
    public readonly instrumentName: string,
    public readonly quantity: number,
    public readonly redemptionType: 'full' | 'partial',
    public readonly settlementCurrency: string,
    public readonly estimatedValue: Decimal | null,
    public readonly createdBy: string,
    public readonly createdIp?: string,
  ) {}
}
