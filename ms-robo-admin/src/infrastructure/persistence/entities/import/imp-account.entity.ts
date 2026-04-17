import { Entity, PrimaryColumn, Column, Index } from 'typeorm';
import { BaseImportAddressColumns } from '../base/base-import-address-columns';

/**
 * ImpAccount - Import staging for accounts.
 * Temporary storage for account data during bulk import.
 *
 * Aligned with UTrade Robo: ImpAccount
 */
@Entity('imp_accounts')
export class ImpAccountEntity extends BaseImportAddressColumns {
  @PrimaryColumn({ type: 'varchar', length: 20 })
  code: string;

  @Index('idx_imp_acc_trd_src')
  @Column({ name: 'trade_source_ref_code', type: 'varchar', length: 200 })
  tradeSourceRefCode: string;

  @Column({ name: 'officer_id', type: 'varchar', length: 50, nullable: true })
  officerId: string | null;

  @Index('idx_imp_acc_ref')
  @Column({ name: 'account_ref_code', type: 'varchar', length: 50 })
  accountRefCode: string;

  @Column({
    name: 'account_status',
    type: 'varchar',
    length: 50,
    nullable: true,
  })
  accountStatus: string | null;

  @Column({
    name: 'account_name',
    type: 'varchar',
    length: 255,
    nullable: true,
  })
  accountName: string | null;

  @Column({
    name: 'account_open_date',
    type: 'varchar',
    length: 20,
    nullable: true,
  })
  accountOpenDate: string | null;

  @Column({
    name: 'date_of_birth',
    type: 'varchar',
    length: 20,
    nullable: true,
  })
  dateOfBirth: string | null;

  @Column({
    name: 'agent_ref_code',
    type: 'varchar',
    length: 50,
    nullable: true,
  })
  agentRefCode: string | null;

  @Column({ type: 'varchar', length: 25, nullable: true })
  tel1: string | null;

  @Column({ type: 'varchar', length: 25, nullable: true })
  tel2: string | null;

  @Column({ type: 'varchar', length: 100, nullable: true })
  email: string | null;

  @Index('idx_imp_acc_status')
  @Column({ name: 'record_status', type: 'varchar', length: 20 })
  recordStatus: string;

  @Column({ type: 'varchar', length: 500, nullable: true })
  remarks: string | null;
}
