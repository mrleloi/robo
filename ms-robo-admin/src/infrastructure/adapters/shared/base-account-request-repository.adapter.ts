import { Repository, SelectQueryBuilder } from 'typeorm';
import { AccountRequestEntity } from '@persistence/entities/account/account-request.entity';
import { AccountRequestStatus } from '@persistence/entities/enums';
import { IdGeneratorPort } from '@core/application/shared/ports/id-generator.port';
import { applyPaginationAndSort } from '@shared/utils/query-builder.utils';

/**
 * Common filter options shared between funding and withdraw request queries.
 */
export interface BaseAccountRequestFilters {
  accountId?: string;
  requesterId?: string;
  status?: AccountRequestStatus | AccountRequestStatus[];
  fromDate?: Date;
  toDate?: Date;
}

/**
 * Query options for paginated requests.
 */
export interface BaseQueryOptions {
  page?: number;
  limit?: number;
  sortBy?: string;
  sortOrder?: 'ASC' | 'DESC';
}

/**
 * Paginated result structure.
 */
export interface BasePaginatedResult<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

/**
 * Data for updating an account request.
 */
export interface BaseUpdateRequestData {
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
 * Base repository adapter for account request entities.
 * Provides shared query-building, filtering, pagination, and update logic
 * used by both WithdrawRequestRepositoryAdapter and FundingRequestRepositoryAdapter.
 */
export abstract class BaseAccountRequestRepositoryAdapter {
  constructor(
    protected readonly repository: Repository<AccountRequestEntity>,
    protected readonly idGenerator: IdGeneratorPort,
  ) {}

  async findById(id: string): Promise<AccountRequestEntity | null> {
    return this.repository.findOne({
      where: { id },
      relations: ['account', 'requester', 'approver'],
    });
  }

  async findByAccount(
    accountId: string,
    options?: BaseQueryOptions,
  ): Promise<BasePaginatedResult<AccountRequestEntity>> {
    return this.findWithFilters({ accountId }, options);
  }

  async findByRequester(
    requesterId: string,
    options?: BaseQueryOptions,
  ): Promise<BasePaginatedResult<AccountRequestEntity>> {
    return this.findWithFilters({ requesterId }, options);
  }

  /**
   * Subclasses must implement type-specific filtering.
   */
  abstract findWithFilters(
    filters: BaseAccountRequestFilters,
    options?: BaseQueryOptions,
  ): Promise<BasePaginatedResult<AccountRequestEntity>>;

  /**
   * Build a base query with common joins and apply shared filters.
   * Subclasses should call this, then apply their own type-specific filters.
   */
  protected buildBaseQuery(
    filters: BaseAccountRequestFilters,
  ): SelectQueryBuilder<AccountRequestEntity> {
    const queryBuilder = this.repository
      .createQueryBuilder('request')
      .leftJoinAndSelect('request.account', 'account')
      .leftJoinAndSelect('request.requester', 'requester')
      .leftJoinAndSelect('request.approver', 'approver');

    if (filters.accountId) {
      queryBuilder.andWhere('request.accountId = :accountId', {
        accountId: filters.accountId,
      });
    }

    if (filters.requesterId) {
      queryBuilder.andWhere('request.requesterId = :requesterId', {
        requesterId: filters.requesterId,
      });
    }

    if (filters.status) {
      if (Array.isArray(filters.status)) {
        queryBuilder.andWhere('request.status IN (:...statuses)', {
          statuses: filters.status,
        });
      } else {
        queryBuilder.andWhere('request.status = :status', {
          status: filters.status,
        });
      }
    }

    if (filters.fromDate) {
      queryBuilder.andWhere('request.requestDate >= :fromDate', {
        fromDate: filters.fromDate,
      });
    }

    if (filters.toDate) {
      queryBuilder.andWhere('request.requestDate <= :toDate', {
        toDate: filters.toDate,
      });
    }

    return queryBuilder;
  }

  /**
   * Apply pagination and sorting to a query builder.
   */
  protected applyPagination(
    queryBuilder: SelectQueryBuilder<AccountRequestEntity>,
    options?: BaseQueryOptions,
  ): Promise<BasePaginatedResult<AccountRequestEntity>> {
    return applyPaginationAndSort(
      queryBuilder,
      'request',
      options,
      'requestDate',
    );
  }

  /**
   * Shared update logic for account request entities.
   */
  protected async updateRequest(
    id: string,
    data: BaseUpdateRequestData,
  ): Promise<AccountRequestEntity> {
    await this.repository.update(id, {
      ...(data.status && { status: data.status }),
      ...(data.approverId && { approverId: data.approverId }),
      ...(data.approvedAt && { approvedAt: data.approvedAt }),
      ...(data.rejectionReason && { rejectionReason: data.rejectionReason }),
      ...(data.processedAt && { processedAt: data.processedAt }),
      ...(data.details && { details: data.details }),
      ...(data.updatedBy && { updatedBy: data.updatedBy }),
      ...(data.updatedIp && { updatedIp: data.updatedIp }),
    });

    const updated = await this.findById(id);
    if (!updated) {
      throw new Error(`Request ${id} not found after update`);
    }

    return updated;
  }
}
