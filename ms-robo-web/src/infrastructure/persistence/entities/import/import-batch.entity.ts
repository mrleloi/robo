import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  OneToMany,
  Index,
} from 'typeorm';
import { AuditableEntity } from '../base/auditable.entity';

/**
 * MstImpData - Import batch header entity.
 * Stores metadata for bulk data import operations.
 *
 * Aligned with UTrade Robo: MstImpData
 */
@Entity('import_batches')
export class ImportBatchEntity extends AuditableEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index('idx_imp_batch_type')
  @Column({ name: 'import_type', type: 'varchar', length: 50 })
  importType: string; // BALANCE, HOLDING, MOVEMENT, CLIENT, ACCOUNT, etc.

  @Column({ name: 'file_name', type: 'varchar', length: 255 })
  fileName: string;

  @Index('idx_imp_batch_status')
  @Column({ type: 'varchar', length: 20 })
  status: string; // PENDING, PROCESSING, COMPLETED, FAILED

  @Column({ name: 'total_records', type: 'int', default: 0 })
  totalRecords: number;

  @Column({ name: 'processed_records', type: 'int', default: 0 })
  processedRecords: number;

  @Column({ name: 'error_records', type: 'int', default: 0 })
  errorRecords: number;

  @Column({ name: 'started_at', type: 'timestamp', nullable: true })
  startedAt: Date | null;

  @Column({ name: 'completed_at', type: 'timestamp', nullable: true })
  completedAt: Date | null;

  @Column({ name: 'error_message', type: 'text', nullable: true })
  errorMessage: string | null;

  @OneToMany('ImportBatchDetailEntity', (detail: any) => detail.batch)
  details?: any[];
}
