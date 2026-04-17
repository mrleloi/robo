import { Decimal } from 'decimal.js';
import {
  AccountRequestEntity,
  FundDepositDetails,
} from '@persistence/entities/account/account-request.entity';
import { AccountRequestStatus } from '@persistence/entities/enums';
import type {
  QueryOptions,
  PaginatedResult,
} from '@shared/types/pagination.type';

export type { QueryOptions, PaginatedResult };

/**
 * Filter options for listing funding requests
 */
export interface FundingRequestFilters {
  accountId?: string;
  requesterId?: string;
  status?: AccountRequestStatus | AccountRequestStatus[];
  fromDate?: Date;
  toDate?: Date;
}

/**
 * Data for creating a new funding request
 */
export interface CreateFundingRequestData {
  accountId: string;
  requesterId: string;
  requestDate: Date;
  status: AccountRequestStatus;
  amount: Decimal;
  currency: string;
  details: FundDepositDetails;
  expiresAt?: Date;
  createdBy: string;
  createdIp?: string;
}

/**
 * Data for updating a funding request
 */
export interface UpdateFundingRequestData {
  status?: AccountRequestStatus;
  approverId?: string;
  approvedAt?: Date;
  rejectionReason?: string;
  processedAt?: Date;
  updatedBy: string;
  updatedIp?: string;
}

/**
 * Repository port for funding request persistence operations
 */
export interface FundingRequestRepositoryPort {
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
   * Find requests by requester (user) with pagination
   */
  findByRequester(
    requesterId: string,
    options?: QueryOptions,
  ): Promise<PaginatedResult<AccountRequestEntity>>;

  /**
   * Find requests with filters and pagination
   */
  findWithFilters(
    filters: FundingRequestFilters,
    options?: QueryOptions,
  ): Promise<PaginatedResult<AccountRequestEntity>>;

  /**
   * Find pending approval requests for admin
   */
  findPendingApprovals(
    options?: QueryOptions,
  ): Promise<PaginatedResult<AccountRequestEntity>>;

  /**
   * Check if there's a pending funding request for the account
   */
  hasPendingRequest(accountId: string): Promise<boolean>;

  /**
   * Create a new funding request
   */
  create(data: CreateFundingRequestData): Promise<AccountRequestEntity>;

  /**
   * Update an existing funding request
   */
  update(
    id: string,
    data: UpdateFundingRequestData,
  ): Promise<AccountRequestEntity>;
}
