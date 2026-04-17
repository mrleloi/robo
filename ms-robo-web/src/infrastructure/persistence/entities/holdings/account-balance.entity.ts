import {
  Entity,
  Column,
  ManyToOne,
  JoinColumn,
  Index,
  Unique,
  Relation,
} from 'typeorm';
import { BaseHoldingsColumns } from '../base/base-holdings-columns';
import { Decimal } from 'decimal.js';
import { DecimalTransformer } from '../../transformers';
import type { AccountEntity } from '../account/account.entity';

/**
 * TrnAccBalance - Account Cash Balance entity.
 * Stores cash balances for each account by currency.
 *
 * Aligned with UTrade Robo: TrnAccBalance
 */
@Entity('account_balances')
@Index('idx_acc_balance_trade_source', ['tradeSource'])
@Index('idx_acc_balance_account', ['accountId'])
@Index('idx_acc_balance_biz_date', ['lastBizDate'])
@Unique('uk_acc_balance', [
  'tradeSource',
  'accountId',
  'lastBizDate',
  'fCurrency',
])
export class AccountBalanceEntity extends BaseHoldingsColumns {
  @Column({ name: 'f_currency', type: 'varchar', length: 5 })
  fCurrency: string;

  @Column({ name: 'b_currency', type: 'varchar', length: 5 })
  bCurrency: string;

  @Column({
    name: 'fb_curr_rate',
    type: 'numeric',
    precision: 25,
    scale: 7,
    transformer: new DecimalTransformer(),
  })
  fbCurrRate: Decimal;

  @Column({
    name: 'f_amount',
    type: 'numeric',
    precision: 25,
    scale: 7,
    transformer: new DecimalTransformer(),
  })
  fAmount: Decimal;

  @Column({
    name: 'b_amount',
    type: 'numeric',
    precision: 25,
    scale: 7,
    transformer: new DecimalTransformer(),
  })
  bAmount: Decimal;

  @ManyToOne('AccountEntity', 'balances')
  @JoinColumn({ name: 'account_id' })
  account?: Relation<AccountEntity>;
}
