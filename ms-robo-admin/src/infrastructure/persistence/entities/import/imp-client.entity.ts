import { Entity, PrimaryColumn, Column, Index } from 'typeorm';
import { BaseImportAddressColumns } from '../base/base-import-address-columns';

/**
 * ImpClient - Import staging for clients.
 * Temporary storage for client data during bulk import.
 *
 * Aligned with UTrade Robo: ImpClient
 */
@Entity('imp_clients')
export class ImpClientEntity extends BaseImportAddressColumns {
  @PrimaryColumn({ type: 'varchar', length: 20 })
  code: string;

  @Index('idx_imp_clnt_trd_src')
  @Column({ name: 'trade_source_ref_code', type: 'varchar', length: 200 })
  tradeSourceRefCode: string;

  @Column({
    name: 'trade_group_ref_code',
    type: 'varchar',
    length: 50,
    nullable: true,
  })
  tradeGroupRefCode: string | null;

  @Column({
    name: 'agent_ref_code',
    type: 'varchar',
    length: 50,
    nullable: true,
  })
  agentRefCode: string | null;

  @Index('idx_imp_clnt_acc')
  @Column({ name: 'account_ref_code', type: 'varchar', length: 50 })
  accountRefCode: string;

  @Column({
    name: 'acc_grp_ref_code',
    type: 'varchar',
    length: 50,
    nullable: true,
  })
  accGrpRefCode: string | null;

  @Column({
    name: 'acc_grp_desc',
    type: 'varchar',
    length: 500,
    nullable: true,
  })
  accGrpDesc: string | null;

  @Column({
    name: 'account_name',
    type: 'varchar',
    length: 255,
    nullable: true,
  })
  accountName: string | null;

  @Column({
    name: 'sub_account_name',
    type: 'varchar',
    length: 255,
    nullable: true,
  })
  subAccountName: string | null;

  @Column({
    name: 'account_status',
    type: 'varchar',
    length: 50,
    nullable: true,
  })
  accountStatus: string | null;

  @Column({
    name: 'account_category',
    type: 'varchar',
    length: 50,
    nullable: true,
  })
  accountCategory: string | null;

  @Column({
    name: 'account_auth_name',
    type: 'varchar',
    length: 255,
    nullable: true,
  })
  accountAuthName: string | null;

  @Column({
    name: 'agent_parent_ref_code',
    type: 'varchar',
    length: 50,
    nullable: true,
  })
  agentParentRefCode: string | null;

  @Column({
    name: 'officer_name',
    type: 'varchar',
    length: 100,
    nullable: true,
  })
  officerName: string | null;

  @Column({ type: 'varchar', length: 100, nullable: true })
  referrer: string | null;

  @Column({
    name: 'customer_ref_code',
    type: 'varchar',
    length: 50,
    nullable: true,
  })
  customerRefCode: string | null;

  @Column({
    name: 'customer_name',
    type: 'varchar',
    length: 255,
    nullable: true,
  })
  customerName: string | null;

  @Column({
    name: 'customer_country',
    type: 'varchar',
    length: 5,
    nullable: true,
  })
  customerCountry: string | null;

  @Column({
    name: 'customer_nric',
    type: 'varchar',
    length: 50,
    nullable: true,
  })
  customerNric: string | null;

  // Joint Account 1
  @Column({
    name: 'customer_ref_code_j1',
    type: 'varchar',
    length: 50,
    nullable: true,
  })
  customerRefCodeJ1: string | null;

  @Column({
    name: 'customer_name_j1',
    type: 'varchar',
    length: 255,
    nullable: true,
  })
  customerNameJ1: string | null;

  @Column({
    name: 'customer_country_j1',
    type: 'varchar',
    length: 5,
    nullable: true,
  })
  customerCountryJ1: string | null;

  @Column({
    name: 'customer_nric_j1',
    type: 'varchar',
    length: 50,
    nullable: true,
  })
  customerNricJ1: string | null;

  // Joint Account 2
  @Column({
    name: 'customer_ref_code_j2',
    type: 'varchar',
    length: 50,
    nullable: true,
  })
  customerRefCodeJ2: string | null;

  @Column({
    name: 'customer_name_j2',
    type: 'varchar',
    length: 255,
    nullable: true,
  })
  customerNameJ2: string | null;

  @Column({
    name: 'customer_country_j2',
    type: 'varchar',
    length: 5,
    nullable: true,
  })
  customerCountryJ2: string | null;

  @Column({
    name: 'customer_nric_j2',
    type: 'varchar',
    length: 50,
    nullable: true,
  })
  customerNricJ2: string | null;

  @Column({ name: 'tel1_country', type: 'varchar', length: 5, nullable: true })
  tel1Country: string | null;

  @Column({ type: 'varchar', length: 25, nullable: true })
  tel1: string | null;

  @Column({ name: 'tel2_country', type: 'varchar', length: 5, nullable: true })
  tel2Country: string | null;

  @Column({ type: 'varchar', length: 25, nullable: true })
  tel2: string | null;

  @Column({ type: 'varchar', length: 100, nullable: true })
  email: string | null;

  @Column({
    name: 'account_open_date',
    type: 'varchar',
    length: 30,
    nullable: true,
  })
  accountOpenDate: string | null;

  @Column({
    name: 'account_close_date',
    type: 'varchar',
    length: 30,
    nullable: true,
  })
  accountCloseDate: string | null;

  @Column({
    name: 'date_of_birth',
    type: 'varchar',
    length: 30,
    nullable: true,
  })
  dateOfBirth: string | null;

  @Column({ name: 'last_biz_date', type: 'timestamp', nullable: true })
  lastBizDate: Date | null;

  @Column({ type: 'varchar', length: 50, nullable: true })
  action: string | null;

  @Index('idx_imp_clnt_status')
  @Column({ name: 'record_status', type: 'varchar', length: 20 })
  recordStatus: string;

  @Column({ type: 'varchar', length: 500, nullable: true })
  remarks: string | null;

  @Column({
    name: 'stmt_print_type',
    type: 'varchar',
    length: 5,
    nullable: true,
  })
  stmtPrintType: string | null;
}
