import { Decimal } from 'decimal.js';

/**
 * Command for creating an investment redemption request.
 * For FULL redemption, holding fields are optional — the handler will
 * auto-fetch all holdings for the account.
 */
export class CreateInvestmentRedemptionCommand {
  constructor(
    public readonly accountId: string,
    public readonly requesterId: string,
    public readonly holdingId: string | null,
    public readonly instrumentId: string | null,
    public readonly instrumentCode: string | null,
    public readonly instrumentName: string | null,
    public readonly quantity: number | null,
    public readonly redemptionType: 'full' | 'partial',
    public readonly settlementCurrency: string,
    public readonly estimatedValue: Decimal | null,
    public readonly createdBy: string,
    public readonly createdIp?: string,
  ) {}
}
