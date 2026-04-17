import { AccountRequestStatus } from '@persistence/entities/enums';

/**
 * Result for create funding request command
 */
export class CreateFundingRequestResult {
  constructor(
    public readonly id: string,
    public readonly status: AccountRequestStatus,
    public readonly message: string,
  ) {}
}
