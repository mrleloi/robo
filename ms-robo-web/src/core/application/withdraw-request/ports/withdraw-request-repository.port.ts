import { Decimal } from 'decimal.js';
import { AccountRequestEntity } from '@persistence/entities/account/account-request.entity';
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
 * Filter options for listing withdraw requests
 */
export interface WithdrawRequestFilters {
  accountId?: string;
  requesterId?: string;
  requestType?: AccountRequestType;
  status?: AccountRequestStatus | AccountRequestStatus[];
  fromDate?: Date;
  toDate?: Date;
}

/**
 * Data for creating a new withdraw request
 */
export interface CreateWithdrawRequestData {
  accountId: string;
  requesterId: string;
  requestType: AccountRequestType;
  requestDate: Date;
  status: AccountRequestStatus;
  amount?: Decimal;
  currency?: string;
  details?: Record<string, any>;
  expiresAt?: Date;
  createdBy: string;
  createdIp?: string;
}

/**
 * Data for updating a withdraw request
 */
export interface UpdateWithdrawRequestData {
  status?: AccountRequestStatus;
  approverId?: string;
  approvedAt?: Date;
  rejectionReason?: string;
  processedAt?: Date;
  details?: Record<string, any>;
  updatedBy: string;
  updatedIp?: string;
}

/**
 * Repository port for withdraw request persistence operations
 */
export interface WithdrawRequestRepositoryPort {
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
    requesterId: string,
    options?: QueryOptions,
  ): Promise<PaginatedResult<AccountRequestEntity>>;

  /**
   * Find requests with filters and pagination
   */
  findWithFilters(
    filters: WithdrawRequestFilters,
    options?: QueryOptions,
  ): Promise<PaginatedResult<AccountRequestEntity>>;

  /**
   * Find pending approval requests
   */
  findPendingApprovals(
    options?: QueryOptions,
  ): Promise<PaginatedResult<AccountRequestEntity>>;

  /**
   * Check if there's a pending request for the account and type
   */
  hasPendingRequest(
    accountId: string,
    requestType: AccountRequestType,
  ): Promise<boolean>;

  /**
   * Create a new withdraw request
   */
  create(data: CreateWithdrawRequestData): Promise<AccountRequestEntity>;

  /**
   * Update an existing withdraw request
   */
  update(
    id: string,
    data: UpdateWithdrawRequestData,
  ): Promise<AccountRequestEntity>;
}
