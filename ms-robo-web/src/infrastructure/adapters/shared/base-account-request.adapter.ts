import { Repository } from 'typeorm';
import { AccountRequestEntity } from '@persistence/entities/account/account-request.entity';
import { AccountRequestStatus } from '@persistence/entities/enums';
import { IdGeneratorPort } from '@core/application/shared/ports/id-generator.port';
import { applyPaginationAndSort } from '@shared/utils';
import type {
  QueryOptions,
  PaginatedResult,
} from '@shared/types/pagination.type';
import {
  createBaseRequestQueryBuilder,
  applyBaseRequestFilters,
  buildAccountRequestUpdatePayload,
  BaseRequestFilters,
} from './account-request-query.utils';
import { updateAndReloadEntity } from '@persistence/repositories/shared/base-repository.utils';

/**
 * Base adapter for account request repositories (funding, withdraw).
 * Consolidates shared query patterns: findById, findByAccount, findByRequester,
 * findPendingApprovals, and update.
 */
export abstract class BaseAccountRequestAdapter {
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
    options?: QueryOptions,
  ): Promise<PaginatedResult<AccountRequestEntity>> {
    return this.findWithFilters({ accountId }, options);
  }

  async findByRequester(
    requesterId: string,
    options?: QueryOptions,
  ): Promise<PaginatedResult<AccountRequestEntity>> {
    return this.findWithFilters({ requesterId }, options);
  }

  async findPendingApprovals(
    options?: QueryOptions,
  ): Promise<PaginatedResult<AccountRequestEntity>> {
    return this.findWithFilters(
      { status: AccountRequestStatus.PENDING_APPROVAL },
      options,
    );
  }

  abstract findWithFilters(
    filters: BaseRequestFilters,
    options?: QueryOptions,
  ): Promise<PaginatedResult<AccountRequestEntity>>;

  async update(id: string, data: object): Promise<AccountRequestEntity> {
    return updateAndReloadEntity(
      this.repository,
      id,
      buildAccountRequestUpdatePayload(data),
      (id) => this.findById(id),
      'Request',
    );
  }

  protected applyFiltersAndPaginate(
    filters: BaseRequestFilters,
    options?: QueryOptions,
  ): Promise<PaginatedResult<AccountRequestEntity>> {
    const queryBuilder = createBaseRequestQueryBuilder(this.repository);
    applyBaseRequestFilters(queryBuilder, filters);
    return applyPaginationAndSort(
      queryBuilder,
      'request',
      options,
      'requestDate',
    );
  }
}
