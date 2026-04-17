import { AccountRequestStatus } from '@persistence/entities/enums';

/**
 * Result for create fund withdrawal command
 */
export class CreateFundWithdrawalResult {
  constructor(
    public readonly id: string,
    public readonly status: AccountRequestStatus,
    public readonly message: string,
  ) {}
}
