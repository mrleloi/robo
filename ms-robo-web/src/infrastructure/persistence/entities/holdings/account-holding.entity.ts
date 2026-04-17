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
import type { InstrumentEntity } from '../instrument/instrument.entity';

/**
 * TrnAccHolding - Account Holdings entity.
 * Stores current holdings/positions for each account.
 *
 * Aligned with UTrade Robo: TrnAccHolding
 */
@Entity('account_holdings')
@Index('idx_acc_holding_trade_source', ['tradeSource'])
@Index('idx_acc_holding_account', ['accountId'])
@Index('idx_acc_holding_biz_date', ['lastBizDate'])
@Unique('uk_acc_holding', [
  'tradeSource',
  'accountId',
  'lastBizDate',
  'instrumentId',
])
export class AccountHoldingEntity extends BaseHoldingsColumns {
  @Index('idx_acc_holding_instrument')
  @Column({ name: 'instrument_id', type: 'varchar', length: 20 })
  instrumentId: string;

  @Column({
    name: 'counter_party',
    type: 'varchar',
    length: 100,
    nullable: true,
  })
  counterParty: string | null;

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
    type: 'numeric',
    precision: 25,
    scale: 7,
    transformer: new DecimalTransformer(),
  })
  quantity: Decimal;

  @Column({
    name: 'f_last_done_price',
    type: 'numeric',
    precision: 25,
    scale: 7,
    transformer: new DecimalTransformer(),
  })
  fLastDonePrice: Decimal;

  @Column({
    name: 'b_last_done_price',
    type: 'numeric',
    precision: 25,
    scale: 7,
    transformer: new DecimalTransformer(),
  })
  bLastDonePrice: Decimal;

  @Column({
    name: 'f_value',
    type: 'numeric',
    precision: 25,
    scale: 7,
    nullable: true,
    transformer: new DecimalTransformer(),
  })
  fValue: Decimal | null;

  @Column({
    name: 'b_value',
    type: 'numeric',
    precision: 25,
    scale: 7,
    nullable: true,
    transformer: new DecimalTransformer(),
  })
  bValue: Decimal | null;

  @ManyToOne('AccountEntity', 'holdings')
  @JoinColumn({ name: 'account_id' })
  account?: Relation<AccountEntity>;

  @ManyToOne('InstrumentEntity', 'holdings')
  @JoinColumn({ name: 'instrument_id' })
  instrument?: Relation<InstrumentEntity>;
}
