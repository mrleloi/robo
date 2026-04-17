import { Decimal } from 'decimal.js';

/**
 * Command for creating a fund withdrawal request
 */
export class CreateFundWithdrawalCommand {
  constructor(
    public readonly accountId: string,
    public readonly requesterId: string,
    public readonly amount: Decimal,
    public readonly currency: string,
    public readonly bankDetails: {
      bankAccountNumber: string;
      bankName: string;
      bankCode: string;
      beneficiaryName: string;
      withdrawalMethod: 'bank_transfer' | 'cheque' | 'cash';
      purpose?: string;
    },
    public readonly createdBy: string,
    public readonly createdIp?: string,
  ) {}
}
