import {
  AccountRequestStatus,
  AccountRequestType,
} from '@persistence/entities/enums';

/**
 * Query to get portfolio requests with filters and pagination
 */
export class GetPortfolioRequestsQuery {
  constructor(
    /**
     * Filter by account ID
     */
    public readonly accountId?: string,
    /**
     * Filter by requester user ID
     */
    public readonly requesterId?: number,
    /**
     * Filter by target user ID (for admin-initiated requests)
     */
    public readonly targetUserId?: number,
    /**
     * Filter by request type(s)
     */
    public readonly requestType?: AccountRequestType | AccountRequestType[],
    /**
     * Filter by status(es)
     */
    public readonly status?: AccountRequestStatus | AccountRequestStatus[],
    /**
     * Filter by who initiated (user or admin)
     */
    public readonly initiatedBy?: 'user' | 'admin' | 'tr',
    /**
     * Filter by date range start
     */
    public readonly fromDate?: Date,
    /**
     * Filter by date range end
     */
    public readonly toDate?: Date,
    /**
     * Page number (1-based)
     */
    public readonly page: number = 1,
    /**
     * Page size
     */
    public readonly limit: number = 20,
    /**
     * Sort field
     */
    public readonly sortBy: string = 'requestDate',
    /**
     * Sort order
     */
    public readonly sortOrder: 'ASC' | 'DESC' = 'DESC',
    /**
     * Filter by owner: matches requests where user is requester OR target.
     * Used by /my-requests to show both self-initiated and admin-initiated requests.
     */
    public readonly ownerUserId?: number,
  ) {}
}
