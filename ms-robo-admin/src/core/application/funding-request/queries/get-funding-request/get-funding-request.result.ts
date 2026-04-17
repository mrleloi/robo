import { AccountRequestStatus } from '@persistence/entities/enums';
import { FundDepositDetails } from '@persistence/entities/account/account-request.entity';

/**
 * Result for get funding request query
 */
export class GetFundingRequestResult {
  constructor(
    public readonly id: string,
    public readonly accountId: string,
    public readonly accountName: string | undefined,
    public readonly requesterId: string,
    public readonly requesterName: string | undefined,
    public readonly requestDate: Date,
    public readonly status: AccountRequestStatus,
    public readonly statusDisplayName: string,
    public readonly amount: string | undefined,
    public readonly currency: string | undefined,
    public readonly details: FundDepositDetails | undefined,
    public readonly approverId: string | undefined,
    public readonly approverName: string | undefined,
    public readonly approvedAt: Date | undefined,
    public readonly rejectionReason: string | undefined,
    public readonly processedAt: Date | undefined,
    public readonly expiresAt: Date | undefined,
    public readonly createdAt: Date,
    public readonly updatedAt: Date | undefined,
  ) {}
}
