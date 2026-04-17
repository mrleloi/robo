import { Entity, PrimaryColumn, Column, Index } from 'typeorm';
import { BaseMovementAmountColumns } from '../base/base-movement-amount-columns';

/**
 * ImpAccMovement - Import staging for account movements.
 * Temporary storage for transaction/movement data during bulk import.
 *
 * Aligned with UTrade Robo: ImpAccMovement
 */
@Entity('imp_acc_movements')
export class ImpAccMovementEntity extends BaseMovementAmountColumns {
  @PrimaryColumn({ type: 'varchar', length: 20 })
  code: string;

  @Index('idx_imp_movt_trd_src')
  @Column({ name: 'trade_source_ref_code', type: 'varchar', length: 200 })
  tradeSourceRefCode: string;

  @Index('idx_imp_movt_acc')
  @Column({ name: 'account_ref_code', type: 'varchar', length: 50 })
  accountRefCode: string;

  @Column({ name: 'trans_date', type: 'timestamp' })
  transDate: Date;

  @Column({ name: 'trans_ref_code', type: 'varchar', length: 50 })
  transRefCode: string;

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

  @Column({ type: 'varchar', length: 200, nullable: true })
  market: string | null;

  @Column({
    name: 'acc_grp_name',
    type: 'varchar',
    length: 200,
    nullable: true,
  })
  accGrpName: string | null;

  @Index('idx_imp_movt_trans_status')
  @Column({ name: 'trans_status', type: 'varchar', length: 20 })
  transStatus: string;

  @Column({ name: 'p_trans_code', type: 'varchar', length: 20, nullable: true })
  pTransCode: string | null;

  @Column({
    name: 'p_trans_sub_code',
    type: 'varchar',
    length: 20,
    nullable: true,
  })
  pTransSubCode: string | null;

  @Column({
    name: 'p_trans_ref_no',
    type: 'varchar',
    length: 50,
    nullable: true,
  })
  pTransRefNo: string | null;

  @Column({
    name: 'p_trans_ref_suffix',
    type: 'varchar',
    length: 20,
    nullable: true,
  })
  pTransRefSuffix: string | null;

  @Index('idx_imp_movt_status')
  @Column({ name: 'record_status', type: 'varchar', length: 20 })
  recordStatus: string;
}
