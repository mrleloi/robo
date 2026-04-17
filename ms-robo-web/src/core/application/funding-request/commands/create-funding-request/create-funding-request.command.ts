import { Decimal } from 'decimal.js';

/**
 * Command for creating a fund deposit request with proof-of-transfer attachment
 */
export class CreateFundingRequestCommand {
  constructor(
    public readonly accountId: string,
    public readonly requesterId: string,
    public readonly amount: Decimal,
    public readonly currency: string,
    public readonly attachment: {
      key: string;
      fileName: string;
      mimeType: string;
      size: number;
    },
    public readonly createdBy: string,
    public readonly createdIp?: string,
  ) {}
}
