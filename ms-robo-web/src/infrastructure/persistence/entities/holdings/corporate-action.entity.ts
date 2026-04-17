import {
  Entity,
  PrimaryColumn,
  Column,
  ManyToOne,
  JoinColumn,
  CreateDateColumn,
  UpdateDateColumn,
  Index,
} from 'typeorm';
import { EntityHelper } from '@shared/utils';
import { CorporateActionType } from '../enums';
import type { InstrumentEntity } from '../instrument/instrument.entity';

@Entity('corporate_actions')
@Index('idx_corporate_action_instrument_date', [
  'instrumentId',
  'effectiveDate',
])
@Index('idx_corporate_action_processed', ['processed', 'effectiveDate'])
@Index('idx_corporate_action_type', ['type'])
export class CorporateActionEntity extends EntityHelper {
  @PrimaryColumn({ type: 'varchar', length: 20 })
  id: string;

  @Column({ name: 'instrument_id', type: 'varchar', length: 20 })
  instrumentId: string;

  @ManyToOne('InstrumentEntity')
  @JoinColumn({ name: 'instrument_id' })
  instrument: InstrumentEntity;

  @Column({ type: 'enum', enum: CorporateActionType })
  type: CorporateActionType;

  @Column({ type: 'date' })
  effectiveDate: Date;

  @Column({ type: 'date', nullable: true })
  announcementDate: Date | null;

  @Column({ type: 'varchar', length: 50, nullable: true })
  ratio: string | null;

  @Column({ type: 'jsonb', nullable: true })
  details: Record<string, any> | null;

  @Column({ type: 'boolean', default: false })
  processed: boolean;

  @Column({ type: 'timestamp', nullable: true })
  processedAt: Date | null;

  @CreateDateColumn()
  createdAt: Date;

  @UpdateDateColumn()
  updatedAt: Date;
}
