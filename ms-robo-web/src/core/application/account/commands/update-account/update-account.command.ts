export interface UpdateAccountBankInfo {
  bankAccountNumber?: string;
  bankName?: string;
  bankCode?: string;
  beneficiaryName?: string;
}

export class UpdateAccountCommand {
  constructor(
    public readonly accountId: string,
    public readonly userId: string,
    public readonly name?: string,
    public readonly updatedBy?: string,
    public readonly updatedIp?: string,
    public readonly bankInfo?: UpdateAccountBankInfo,
  ) {}
}
