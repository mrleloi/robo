import { Entity, PrimaryColumn, Column, Index } from 'typeorm';
import { Decimal } from 'decimal.js';
import { DecimalTransformer } from '../../transformers/decimal.transformer';
import { BaseCurrencyRateColumns } from '../base/base-currency-rate-columns';

/**
 * ImpAccSettlement - Import staging for account settlements.
 * Temporary storage for settlement data during bulk import.
 *
 * Aligned with UTrade Robo: ImpAccSettlement
 */
@Entity('imp_acc_settlements')
export class ImpAccSettlementEntity extends BaseCurrencyRateColumns {
  @PrimaryColumn({ type: 'varchar', length: 20 })
  code: string;

  @Index('idx_imp_stl_trd_src')
  @Column({ name: 'trade_source_ref_code', type: 'varchar', length: 200 })
  tradeSourceRefCode: string;

  @Index('idx_imp_stl_acc')
  @Column({ name: 'account_ref_code', type: 'varchar', length: 50 })
  accountRefCode: string;

  @Column({ name: 'stl_trans_date', type: 'timestamp' })
  stlTransDate: Date;

  @Column({ name: 'stl_trans_ref_code', type: 'varchar', length: 50 })
  stlTransRefCode: string;

  @Column({ name: 'due_date', type: 'timestamp' })
  dueDate: Date;

  @Column({
    name: 'agent_ref_code',
    type: 'varchar',
    length: 50,
    nullable: true,
  })
  agentRefCode: string | null;

  @Column({
    name: 'instrument_ref_code',
    type: 'varchar',
    length: 50,
    nullable: true,
  })
  instrumentRefCode: string | null;

  @Column({
    name: 'market_ref_code',
    type: 'varchar',
    length: 50,
    nullable: true,
  })
  marketRefCode: string | null;

  @Column({
    name: 'acc_grp_ref_code',
    type: 'varchar',
    length: 50,
    nullable: true,
  })
  accGrpRefCode: string | null;

  @Column({
    name: 'account_name',
    type: 'varchar',
    length: 255,
    nullable: true,
  })
  accountName: string | null;

  @Column({ name: 'agent_name', type: 'varchar', length: 255, nullable: true })
  agentName: string | null;

  @Column({
    name: 'instrument_name',
    type: 'varchar',
    length: 255,
    nullable: true,
  })
  instrumentName: string | null;

  @Column({ name: 'market_name', type: 'varchar', length: 200, nullable: true })
  marketName: string | null;

  @Column({
    name: 'acc_grp_name',
    type: 'varchar',
    length: 200,
    nullable: true,
  })
  accGrpName: string | null;

  @Column({
    name: 'f_settle_amt',
    type: 'numeric',
    precision: 25,
    scale: 7,
    nullable: true,
    transformer: new DecimalTransformer(),
  })
  fSettleAmt: Decimal | null;

  @Column({
    name: 'b_settle_amt',
    type: 'numeric',
    precision: 25,
    scale: 7,
    nullable: true,
    transformer: new DecimalTransformer(),
  })
  bSettleAmt: Decimal | null;

  @Column({
    name: 't_settle_amt',
    type: 'numeric',
    precision: 25,
    scale: 7,
    nullable: true,
    transformer: new DecimalTransformer(),
  })
  tSettleAmt: Decimal | null;

  @Column({
    name: 'stl_trans_code',
    type: 'varchar',
    length: 10,
    nullable: true,
  })
  stlTransCode: string | null;

  @Column({
    name: 'stl_trans_sub_code',
    type: 'varchar',
    length: 10,
    nullable: true,
  })
  stlTransSubCode: string | null;

  @Column({
    name: 'stl_trans_ref_suffix',
    type: 'varchar',
    length: 10,
    nullable: true,
  })
  stlTransRefSuffix: string | null;

  @Column({
    name: 'stl_trans_desc',
    type: 'varchar',
    length: 500,
    nullable: true,
  })
  stlTransDesc: string | null;

  @Index('idx_imp_stl_status')
  @Column({ name: 'record_status', type: 'varchar', length: 20 })
  recordStatus: string;

  @Column({ type: 'varchar', length: 500, nullable: true })
  remarks: string | null;
}
