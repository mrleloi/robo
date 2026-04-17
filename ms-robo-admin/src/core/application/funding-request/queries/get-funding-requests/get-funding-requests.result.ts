import { AccountRequestStatus } from '@persistence/entities/enums';

/**
 * Individual funding request item in list
 */
export interface FundingRequestListItem {
  id: string;
  accountId: string;
  accountName: string | undefined;
  requestDate: Date;
  status: AccountRequestStatus;
  statusDisplayName: string;
  amount: string | undefined;
  currency: string | undefined;
  attachmentName: string | undefined;
  createdAt: Date;
}

/**
 * Result for get funding requests query
 */
export class GetFundingRequestsResult {
  constructor(
    public readonly items: FundingRequestListItem[],
    public readonly total: number,
    public readonly page: number,
    public readonly limit: number,
    public readonly totalPages: number,
  ) {}
}
