import { AccountRequestStatus } from '@persistence/entities/enums';

/**
 * Result for create investment redemption command
 */
export class CreateInvestmentRedemptionResult {
  constructor(
    public readonly id: string,
    public readonly status: AccountRequestStatus,
    public readonly message: string,
  ) {}
}
