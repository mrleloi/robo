import { Entity, PrimaryGeneratedColumn, Column, Index, Unique } from 'typeorm';
import { AuditableEntity } from '../base/auditable.entity';

/**
 * SysParameter - System configuration parameters.
 * Stores configurable system settings per company/branch.
 *
 * Aligned with UTrade Robo: SysParameter
 */
@Entity('system_parameters')
@Unique('uk_sys_param', ['type', 'code', 'companyId', 'branchId'])
export class SystemParameterEntity extends AuditableEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index('idx_sys_param_type')
  @Column({ type: 'varchar', length: 50 })
  type: string; // e.g., 'Email', 'Trading', 'Report', 'Security'

  @Index('idx_sys_param_code')
  @Column({ type: 'varchar', length: 200 })
  code: string; // e.g., 'SMTP_HOST', 'MAX_TRADE_AMOUNT'

  @Column({ name: 'company_id', type: 'uuid', nullable: true })
  companyId: string | null;

  @Column({ name: 'branch_id', type: 'uuid', nullable: true })
  branchId: string | null;

  @Column({ type: 'varchar', length: 500, nullable: true })
  description: string | null;

  @Column({ type: 'varchar', length: 1000 })
  value: string;
}
