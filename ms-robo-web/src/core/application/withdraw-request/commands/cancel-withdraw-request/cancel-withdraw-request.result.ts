import { AccountRequestStatus } from '@persistence/entities/enums';

/**
 * Result for cancel withdraw request command
 */
export class CancelWithdrawRequestResult {
  constructor(
    public readonly id: string,
    public readonly previousStatus: AccountRequestStatus,
    public readonly currentStatus: AccountRequestStatus,
    public readonly message: string,
  ) {}
}
