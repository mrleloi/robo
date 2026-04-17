import {
  AccountMovementEntity,
  OrderStatus,
  TradeSource,
} from '@persistence/entities';
import type {
  QueryOptions as PaginationOptions,
  PaginatedResult,
} from '@shared/types/pagination.type';

export type { PaginationOptions, PaginatedResult };

export interface AccountMovementFilters {
  accountId?: string;
  accountIds?: string[];
  instrumentId?: string;
  transStatus?: OrderStatus | OrderStatus[];
  transCode?: string;
  tradeSource?: TradeSource;
  fromDate?: Date;
  toDate?: Date;
}

/**
 * Abstract repository for AccountMovement entities (Orders & Trades).
 */
export abstract class AccountMovementRepository {
  abstract findById(id: string): Promise<AccountMovementEntity | null>;

  abstract findByTransRefCode(
    transRefCode: string,
  ): Promise<AccountMovementEntity | null>;

  abstract findByAccount(accountId: string): Promise<AccountMovementEntity[]>;

  abstract findByAccountWithFilters(
    filters: AccountMovementFilters,
    pagination?: PaginationOptions,
  ): Promise<PaginatedResult<AccountMovementEntity>>;

  abstract findByStatus(
    status: OrderStatus | OrderStatus[],
  ): Promise<AccountMovementEntity[]>;

  abstract findOpenOrders(accountId: string): Promise<AccountMovementEntity[]>;

  abstract findByAccountAndInstrument(
    accountId: string,
    instrumentId: string,
    transStatus?: OrderStatus | OrderStatus[],
  ): Promise<AccountMovementEntity[]>;

  abstract create(
    data: Partial<AccountMovementEntity>,
  ): Promise<AccountMovementEntity>;

  abstract update(
    id: string,
    data: Partial<AccountMovementEntity>,
  ): Promise<AccountMovementEntity>;

  abstract updateStatus(
    id: string,
    status: OrderStatus,
    updatedBy: string,
    updatedIp?: string,
  ): Promise<AccountMovementEntity>;
}
