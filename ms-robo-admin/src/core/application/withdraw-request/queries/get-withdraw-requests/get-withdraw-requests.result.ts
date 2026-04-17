import {
  AccountRequestStatus,
  AccountRequestType,
} from '@persistence/entities/enums';

/**
 * Result item for a withdraw request in list
 */
export interface WithdrawRequestListItem {
  id: string;
  accountId: string;
  requesterId: string;
  requesterName?: string;
  requestType: AccountRequestType;
  requestDate: Date;
  status: AccountRequestStatus;
  statusDisplayName: string;
  amount?: string;
  currency?: string;
  details?: Record<string, any>;
  approverId?: string;
  approverName?: string;
  approvedAt?: Date;
  rejectionReason?: string;
  processedAt?: Date;
  expiresAt?: Date;
  createdAt: Date;
  updatedAt?: Date;
}

/**
 * Paginated result for withdraw request list
 */
export class GetWithdrawRequestsResult {
  constructor(
    public readonly data: WithdrawRequestListItem[],
    public readonly total: number,
    public readonly page: number,
    public readonly limit: number,
    public readonly totalPages: number,
  ) {}
}
