import { Entity, PrimaryColumn, Column, Index } from 'typeorm';
import { AuditableEntity } from '../base/auditable.entity';

/**
 * ImpInstrument - Import staging for instruments.
 * Temporary storage for instrument data during bulk import.
 *
 * Aligned with UTrade Robo: ImpInstrument
 */
@Entity('imp_instruments')
export class ImpInstrumentEntity extends AuditableEntity {
  @PrimaryColumn({ type: 'varchar', length: 20 })
  code: string;

  @Index('idx_imp_inst_trd_src')
  @Column({ name: 'trade_source_ref_code', type: 'varchar', length: 200 })
  tradeSourceRefCode: string;

  @Index('idx_imp_inst_ref')
  @Column({ name: 'ref_code', type: 'varchar', length: 50 })
  refCode: string;

  @Column({ name: 'short_name', type: 'varchar', length: 200 })
  shortName: string;

  @Column({ type: 'varchar', length: 255 })
  name: string;

  @Column({
    name: 'asset_class_ref_code',
    type: 'varchar',
    length: 200,
    nullable: true,
  })
  assetClassRefCode: string | null;

  @Column({
    name: 'market_ref_code',
    type: 'varchar',
    length: 200,
    nullable: true,
  })
  marketRefCode: string | null;

  @Column({
    name: 'product_class_ref_code',
    type: 'varchar',
    length: 200,
    nullable: true,
  })
  productClassRefCode: string | null;

  @Column({
    name: 'product_type_ref_code',
    type: 'varchar',
    length: 200,
    nullable: true,
  })
  productTypeRefCode: string | null;

  @Column({
    name: 'sector_ref_code',
    type: 'varchar',
    length: 200,
    nullable: true,
  })
  sectorRefCode: string | null;

  @Column({
    name: 'risk_level_ref_code',
    type: 'varchar',
    length: 200,
    nullable: true,
  })
  riskLevelRefCode: string | null;

  @Column({ type: 'varchar', length: 5 })
  currency: string;

  @Column({ type: 'varchar', length: 100, nullable: true })
  isin: string | null;

  @Index('idx_imp_inst_status')
  @Column({ name: 'record_status', type: 'varchar', length: 20 })
  recordStatus: string;

  @Column({ type: 'varchar', length: 500, nullable: true })
  remarks: string | null;
}
