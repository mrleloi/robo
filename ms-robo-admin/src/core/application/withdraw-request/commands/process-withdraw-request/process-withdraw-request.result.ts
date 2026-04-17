import { AccountRequestStatus } from '@persistence/entities/enums';

/**
 * Result for process withdraw request command
 */
export class ProcessWithdrawRequestResult {
  constructor(
    public readonly id: string,
    public readonly previousStatus: AccountRequestStatus,
    public readonly currentStatus: AccountRequestStatus,
    public readonly message: string,
  ) {}
}
