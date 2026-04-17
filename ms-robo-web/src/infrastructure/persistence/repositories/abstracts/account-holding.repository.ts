import { AccountHoldingEntity, TradeSource } from '@persistence/entities';
import Decimal from 'decimal.js';

/**
 * Holding with latest market price and valuation
 */
export interface HoldingWithValuation {
  holding: AccountHoldingEntity;
  latestPrice: Decimal | null;
  marketValue: Decimal | null;
  unrealizedPL: Decimal | null;
  unrealizedPLPercent: number | null;
}

/**
 * Abstract repository for AccountHolding entities.
 */
export abstract class AccountHoldingRepository {
  abstract findById(id: string): Promise<AccountHoldingEntity | null>;
  abstract findByAccount(accountId: string): Promise<AccountHoldingEntity[]>;
  abstract findByAccountAndInstrument(
    accountId: string,
    instrumentId: string,
    tradeSource?: TradeSource,
  ): Promise<AccountHoldingEntity | null>;
  abstract findByInstrument(
    instrumentId: string,
  ): Promise<AccountHoldingEntity[]>;
  abstract findAll(options?: {
    skip?: number;
    take?: number;
    accountId?: string;
    instrumentId?: string;
    tradeSource?: TradeSource;
  }): Promise<AccountHoldingEntity[]>;

  /**
   * Get holdings with latest market price and valuation calculations
   */
  abstract findByAccountWithValuation(
    accountId: string,
  ): Promise<HoldingWithValuation[]>;

  /**
   * Get total holdings value in base currency
   */
  abstract getTotalHoldingsValue(
    accountId: string,
  ): Promise<{ total: string; currency: string }>;

  abstract create(
    data: Partial<AccountHoldingEntity>,
  ): Promise<AccountHoldingEntity>;
  abstract createMany(
    data: Partial<AccountHoldingEntity>[],
  ): Promise<AccountHoldingEntity[]>;
  abstract update(
    id: string,
    data: Partial<AccountHoldingEntity>,
  ): Promise<AccountHoldingEntity>;
  abstract delete(id: string): Promise<void>;
}
