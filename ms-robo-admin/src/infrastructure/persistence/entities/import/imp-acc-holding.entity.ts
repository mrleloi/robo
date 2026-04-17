import { Entity, PrimaryColumn, Column, Index } from 'typeorm';
import { AuditableEntity } from '../base/auditable.entity';
import { Decimal } from 'decimal.js';
import { DecimalTransformer } from '../../transformers/decimal.transformer';

/**
 * ImpAccHolding - Import staging for account holdings.
 * Temporary storage for holding data during bulk import.
 *
 * Aligned with UTrade Robo: ImpAccHolding
 */
@Entity('imp_acc_holdings')
export class ImpAccHoldingEntity extends AuditableEntity {
  @PrimaryColumn({ type: 'varchar', length: 20 })
  code: string;

  @Index('idx_imp_hld_trd_src')
  @Column({ name: 'trade_source_ref_code', type: 'varchar', length: 200 })
  tradeSourceRefCode: string;

  @Column({ name: 'trans_date', type: 'timestamp' })
  transDate: Date;

  @Index('idx_imp_hld_acc')
  @Column({ name: 'account_ref_code', type: 'varchar', length: 50 })
  accountRefCode: string;

  @Column({ name: 'market_ref_code', type: 'varchar', length: 50 })
  marketRefCode: string;

  @Index('idx_imp_hld_inst')
  @Column({ name: 'instrument_ref_code', type: 'varchar', length: 50 })
  instrumentRefCode: string;

  @Column({
    name: 'product_class_ref_code',
    type: 'varchar',
    length: 50,
    nullable: true,
  })
  productClassRefCode: string | null;

  @Column({
    name: 'acc_grp_ref_code',
    type: 'varchar',
    length: 50,
    nullable: true,
  })
  accGrpRefCode: string | null;

  @Column({ type: 'varchar', length: 100, nullable: true })
  isin: string | null;

  @Column({ type: 'varchar', length: 100, nullable: true })
  ticker: string | null;

  @Column({
    name: 'account_name',
    type: 'varchar',
    length: 255,
    nullable: true,
  })
  accountName: string | null;

  @Column({ name: 'market_name', type: 'varchar', length: 200, nullable: true })
  marketName: string | null;

  @Column({
    name: 'instrument_name',
    type: 'varchar',
    length: 255,
    nullable: true,
  })
  instrumentName: string | null;

  @Column({
    name: 'product_class_name',
    type: 'varchar',
    length: 200,
    nullable: true,
  })
  productClassName: string | null;

  @Column({
    name: 'acc_grp_name',
    type: 'varchar',
    length: 200,
    nullable: true,
  })
  accGrpName: string | null;

  @Column({
    name: 'share_pool_ref_code',
    type: 'varchar',
    length: 5,
    nullable: true,
  })
  sharePoolRefCode: string | null;

  @Column({
    name: 'counter_party',
    type: 'varchar',
    length: 100,
    nullable: true,
  })
  counterParty: string | null;

  @Column({ name: 'f_currency', type: 'varchar', length: 5 })
  fCurrency: string;

  @Column({ name: 'b_currency', type: 'varchar', length: 5, nullable: true })
  bCurrency: string | null;

  @Column({
    name: 'fb_curr_rate',
    type: 'numeric',
    precision: 25,
    scale: 7,
    nullable: true,
    transformer: new DecimalTransformer(),
  })
  fbCurrRate: Decimal | null;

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
    nullable: true,
    transformer: new DecimalTransformer(),
  })
  fLastDonePrice: Decimal | null;

  @Column({
    name: 'b_last_done_price',
    type: 'numeric',
    precision: 25,
    scale: 7,
    nullable: true,
    transformer: new DecimalTransformer(),
  })
  bLastDonePrice: Decimal | null;

  @Column({
    name: 'last_biz_date',
    type: 'varchar',
    length: 20,
    nullable: true,
  })
  lastBizDate: string | null;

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

  @Index('idx_imp_hld_status')
  @Column({ name: 'record_status', type: 'varchar', length: 20 })
  recordStatus: string;

  @Column({ type: 'varchar', length: 500, nullable: true })
  remarks: string | null;
}
