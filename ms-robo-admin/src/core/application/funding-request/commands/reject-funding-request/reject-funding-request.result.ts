import { AccountRequestStatus } from '@persistence/entities/enums';

/**
 * Result for reject funding request command
 */
export class RejectFundingRequestResult {
  constructor(
    public readonly id: string,
    public readonly previousStatus: AccountRequestStatus,
    public readonly currentStatus: AccountRequestStatus,
    public readonly message: string,
  ) {}
}
