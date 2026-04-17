import {
  AccountRequestEntity,
  type PortfolioAssignmentDetails,
} from '@persistence/entities/account/account-request.entity';
import {
  AccountRequestStatus,
  AccountRequestType,
} from '@persistence/entities/enums';
import type {
  QueryOptions,
  PaginatedResult,
} from '@shared/types/pagination.type';

export type { QueryOptions, PaginatedResult };

/**
 * Filter options for listing portfolio requests
 */
export interface PortfolioRequestFilters {
  accountId?: string;
  requesterId?: number;
  targetUserId?: number;
  /**
   * Matches requests where the user is either the requester OR the target.
   * Used by the my-requests endpoint so users see both self-initiated
   * and admin-initiated requests targeting them.
   */
  ownerUserId?: number;
  requestType?: AccountRequestType | AccountRequestType[];
  status?: AccountRequestStatus | AccountRequestStatus[];
  initiatedBy?: 'user' | 'admin' | 'tr';
  fromDate?: Date;
  toDate?: Date;
}

/**
 * Data for creating a new portfolio request
 */
export interface CreatePortfolioRequestData {
  accountId: string;
  requesterId: string;
  requestType: AccountRequestType;
  requestDate: Date;
  status: AccountRequestStatus;
  details: PortfolioAssignmentDetails;
  expiresAt?: Date;
  createdBy: string;
  createdIp?: string;
}

/**
 * Data for updating a portfolio request
 */
export interface UpdatePortfolioRequestData {
  status?: AccountRequestStatus;
  approverId?: string;
  approvedAt?: Date;
  rejectionReason?: string;
  processedAt?: Date;
  details?: Partial<PortfolioAssignmentDetails>;
  updatedBy: string;
  updatedIp?: string;
}

/**
 * Repository port for portfolio request persistence operations
 */
export interface PortfolioRequestRepositoryPort {
  /**
   * Find a request by ID
   */
  findById(id: string): Promise<AccountRequestEntity | null>;

  /**
   * Find requests by account with pagination
   */
  findByAccount(
    accountId: string,
    options?: QueryOptions,
  ): Promise<PaginatedResult<AccountRequestEntity>>;

  /**
   * Find requests by requester with pagination
   */
  findByRequester(
    requesterId: number,
    options?: QueryOptions,
  ): Promise<PaginatedResult<AccountRequestEntity>>;

  /**
   * Find requests with filters and pagination
   */
  findWithFilters(
    filters: PortfolioRequestFilters,
    options?: QueryOptions,
  ): Promise<PaginatedResult<AccountRequestEntity>>;

  /**
   * Find pending approval requests (for admin)
   */
  findPendingApprovals(
    options?: QueryOptions,
  ): Promise<PaginatedResult<AccountRequestEntity>>;

  /**
   * Find pending user confirmation requests (admin-initiated)
   */
  findPendingUserConfirmations(
    userId: number,
    options?: QueryOptions,
  ): Promise<PaginatedResult<AccountRequestEntity>>;

  /**
   * Check if there's a pending portfolio request for the account
   */
  hasPendingRequest(
    accountId: string,
    requestType?: AccountRequestType,
  ): Promise<boolean>;

  /**
   * Count completed portfolio requests for an account
   * Used to check if portfolio approval limit has been reached
   */
  countCompletedByAccount(
    accountId: string,
    requestType?: AccountRequestType,
  ): Promise<number>;

  /**
   * Create a new portfolio request
   */
  create(data: CreatePortfolioRequestData): Promise<AccountRequestEntity>;

  /**
   * Update an existing portfolio request
   */
  update(
    id: string,
    data: UpdatePortfolioRequestData,
  ): Promise<AccountRequestEntity>;
}
