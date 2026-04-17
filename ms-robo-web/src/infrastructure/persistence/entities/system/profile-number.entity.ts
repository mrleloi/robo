import {
  Entity,
  Column,
  UpdateDateColumn,
  Index,
  PrimaryColumn,
} from 'typeorm';

/**
 * SysProfileNum - Auto-numbering sequences for generating codes.
 * Used to generate sequential codes like ACC0001, TRN0001, etc.
 *
 * Aligned with UTrade Robo: SysProfileNum
 */
@Entity('profile_numbers')
export class ProfileNumberEntity {
  @PrimaryColumn({ type: 'varchar', length: 20 })
  @Index('idx_profile_num_type')
  type: string; // e.g., 'Account', 'Transaction', 'Instrument'

  @PrimaryColumn({ type: 'varchar', length: 100 })
  code: string; // e.g., 'ACC', 'TRN'

  @Column({ type: 'varchar', length: 500, nullable: true })
  description: string | null;

  @Column({ name: 'last_number', type: 'int', default: 0 })
  lastNumber: number;

  @Column({ type: 'varchar', length: 8, nullable: true })
  prefix: string | null; // e.g., 'ACC', 'TRN'

  @Column({ type: 'varchar', length: 8, nullable: true })
  postfix: string | null;

  @Column({ type: 'int', default: 20 })
  length: number; // Total length of generated code

  @Column({ name: 'updated_by', type: 'varchar', length: 50 })
  updatedBy: string;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  @Column({ name: 'updated_ip', type: 'varchar', length: 50 })
  updatedIp: string;
}
