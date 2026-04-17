import { Repository, SelectQueryBuilder } from 'typeorm';
import { AccountRequestEntity } from '@persistence/entities/account/account-request.entity';

/**
 * Common filter shape shared by withdraw and funding request repositories.
 */
export interface BaseRequestFilters {
  accountId?: string;
  requesterId?: string;
  status?: string | string[];
  fromDate?: Date;
  toDate?: Date;
}

/**
 * Creates a base query builder with standard account-request relations.
 */
export function createBaseRequestQueryBuilder(
  repository: Repository<AccountRequestEntity>,
): SelectQueryBuilder<AccountRequestEntity> {
  return repository
    .createQueryBuilder('request')
    .leftJoinAndSelect('request.account', 'account')
    .leftJoinAndSelect('request.requester', 'requester')
    .leftJoinAndSelect('request.approver', 'approver');
}

/**
 * Applies common filters (accountId, requesterId, status, date range) to a query builder.
 */
export function applyBaseRequestFilters(
  queryBuilder: SelectQueryBuilder<AccountRequestEntity>,
  filters: BaseRequestFilters,
): void {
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
}

/**
 * Builds an update payload from partial data, filtering out undefined/falsy values.
 */
export function buildAccountRequestUpdatePayload(
  data: object,
): Partial<AccountRequestEntity> {
  const payload: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(data)) {
    if (value) {
      payload[key] = value;
    }
  }
  return payload as Partial<AccountRequestEntity>;
}
