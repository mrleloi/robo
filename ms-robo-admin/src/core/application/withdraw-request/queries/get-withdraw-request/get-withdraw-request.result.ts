import {
  AccountRequestStatus,
  AccountRequestType,
} from '@persistence/entities/enums';

/**
 * Result DTO for a withdraw request
 */
export class GetWithdrawRequestResult {
  constructor(
    public readonly id: string,
    public readonly accountId: string,
    public readonly requesterId: string,
    public readonly requesterName: string | undefined,
    public readonly requestType: AccountRequestType,
    public readonly requestDate: Date,
    public readonly status: AccountRequestStatus,
    public readonly statusDisplayName: string,
    public readonly amount: string | undefined,
    public readonly currency: string | undefined,
    public readonly details: Record<string, any> | undefined,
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
