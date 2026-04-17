import { AccountBalanceEntity, TradeSource } from '@persistence/entities';

/**
 * Abstract repository for AccountBalance entities (Cash positions).
 */
export abstract class AccountBalanceRepository {
  abstract findById(id: string): Promise<AccountBalanceEntity | null>;

  abstract findByAccount(accountId: string): Promise<AccountBalanceEntity[]>;

  abstract findByAccountAndCurrency(
    accountId: string,
    currency: string,
    tradeSource?: TradeSource,
  ): Promise<AccountBalanceEntity | null>;

  abstract findLatestByAccount(
    accountId: string,
    tradeSource?: TradeSource,
  ): Promise<AccountBalanceEntity[]>;

  abstract getTotalBalanceInBaseCurrency(
    accountId: string,
  ): Promise<{ total: string; currency: string }>;

  abstract create(
    data: Partial<AccountBalanceEntity>,
  ): Promise<AccountBalanceEntity>;

  abstract update(
    id: string,
    data: Partial<AccountBalanceEntity>,
  ): Promise<AccountBalanceEntity>;

  /**
   * Upsert a balance snapshot. If a row matching the unique constraint
   * (tradeSource, accountId, lastBizDate, fCurrency) already exists,
   * update it; otherwise insert a new row.
   */
  abstract upsertSnapshot(data: Partial<AccountBalanceEntity>): Promise<void>;
}
