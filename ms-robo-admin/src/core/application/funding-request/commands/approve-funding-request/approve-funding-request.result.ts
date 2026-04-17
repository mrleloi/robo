import { AccountRequestStatus } from '@persistence/entities/enums';

/**
 * Result for approve funding request command
 */
export class ApproveFundingRequestResult {
  constructor(
    public readonly id: string,
    public readonly previousStatus: AccountRequestStatus,
    public readonly currentStatus: AccountRequestStatus,
    public readonly message: string,
  ) {}
}
