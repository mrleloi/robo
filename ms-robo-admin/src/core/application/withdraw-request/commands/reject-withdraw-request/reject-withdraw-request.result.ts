import { AccountRequestStatus } from '@persistence/entities/enums';

/**
 * Result for reject withdraw request command
 */
export class RejectWithdrawRequestResult {
  constructor(
    public readonly id: string,
    public readonly previousStatus: AccountRequestStatus,
    public readonly currentStatus: AccountRequestStatus,
    public readonly message: string,
  ) {}
}
