import { AccountRequestStatus } from '@persistence/entities/enums';

/**
 * Result for create request cancellation command
 */
export class CreateRequestCancellationResult {
  constructor(
    public readonly id: string,
    public readonly status: AccountRequestStatus,
    public readonly message: string,
  ) {}
}
