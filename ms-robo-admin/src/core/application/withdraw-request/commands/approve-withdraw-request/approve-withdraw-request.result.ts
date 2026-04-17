import { AccountRequestStatus } from '@persistence/entities/enums';

/**
 * Result for approve withdraw request command
 */
export class ApproveWithdrawRequestResult {
  constructor(
    public readonly id: string,
    public readonly previousStatus: AccountRequestStatus,
    public readonly currentStatus: AccountRequestStatus,
    public readonly message: string,
  ) {}
}
