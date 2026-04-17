import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  Index,
} from 'typeorm';
import { ImportBatchEntity } from './import-batch.entity';

/**
 * MstImpDataDetail - Import batch detail entity.
 * Stores individual records from import files for processing.
 *
 * Aligned with UTrade Robo: MstImpDataDetail
 */
@Entity('import_batch_details')
export class ImportBatchDetailEntity {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index('idx_imp_detail_batch')
  @Column({ name: 'batch_id', type: 'uuid' })
  batchId: string;

  @Column({ name: 'line_number', type: 'int' })
  lineNumber: number;

  @Column({ type: 'jsonb' })
  data: Record<string, any>;

  @Index('idx_imp_detail_status')
  @Column({ type: 'varchar', length: 20 })
  status: string; // PENDING, SUCCESS, ERROR

  @Column({ name: 'error_message', type: 'text', nullable: true })
  errorMessage: string | null;

  @Column({ name: 'processed_at', type: 'timestamp', nullable: true })
  processedAt: Date | null;

  // Relationships
  @ManyToOne(() => ImportBatchEntity, (batch) => batch.details)
  @JoinColumn({ name: 'batch_id' })
  batch?: ImportBatchEntity;
}
