import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  Index,
  Unique,
} from 'typeorm';

/**
 * SysAuditLog - Audit trail for tracking changes.
 * Records before/after values for data changes.
 *
 * Aligned with UTrade Robo: SysAuditLog
 */
@Entity('audit_logs')
@Unique('uk_audit_log_code_line', ['code', 'lineNo'])
export class AuditLogEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index('idx_audit_log_code')
  @Column({ type: 'varchar', length: 20 })
  code: string; // Business code for grouping related audit entries

  @Column({ name: 'line_no', type: 'int', default: 1 })
  lineNo: number;

  @Index('idx_audit_log_object')
  @Column({
    name: 'action_object',
    type: 'varchar',
    length: 300,
    nullable: true,
  })
  actionObject: string | null; // e.g., 'Account', 'Transaction', 'User'

  @Index('idx_audit_log_action')
  @Column({ type: 'varchar', length: 100, nullable: true })
  action: string | null; // e.g., 'CREATE', 'UPDATE', 'DELETE'

  @Column({ name: 'before_value', type: 'jsonb', nullable: true })
  beforeValue: Record<string, unknown> | null;

  @Column({ name: 'after_value', type: 'jsonb', nullable: true })
  afterValue: Record<string, unknown> | null;

  @Column({ name: 'ed_flag', type: 'boolean', default: true })
  edFlag: boolean;

  @Index('idx_audit_log_created_by')
  @Column({ name: 'created_by', type: 'varchar', length: 50, nullable: true })
  createdBy: string;

  @Index('idx_audit_log_created_at')
  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @Column({ name: 'created_ip', type: 'varchar', length: 50, nullable: true })
  createdIp: string;
}
