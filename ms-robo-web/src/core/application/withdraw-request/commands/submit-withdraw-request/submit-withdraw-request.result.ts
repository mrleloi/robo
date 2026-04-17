import { AccountRequestStatus } from '@persistence/entities/enums';

/**
 * Result for status change operations
 */
export class SubmitWithdrawRequestResult {
  constructor(
    public readonly id: string,
    public readonly previousStatus: AccountRequestStatus,
    public readonly currentStatus: AccountRequestStatus,
    public readonly message: string,
  ) {}
}
