import { Entity, PrimaryColumn, Column, Index } from 'typeorm';
import { AuditableEntity } from '../base/auditable.entity';
import { Decimal } from 'decimal.js';
import { DecimalTransformer } from '../../transformers/decimal.transformer';

/**
 * ImpExchRate - Import staging for exchange rates.
 * Temporary storage for FX rate data during bulk import.
 *
 * Aligned with UTrade Robo: ImpExchRate
 */
@Entity('imp_exch_rates')
export class ImpExchRateEntity extends AuditableEntity {
  @PrimaryColumn({ type: 'varchar', length: 20 })
  code: string;

  @Index('idx_imp_exr_trd_src')
  @Column({ name: 'trade_source_ref_code', type: 'varchar', length: 200 })
  tradeSourceRefCode: string;

  @Column({ name: 'trans_date', type: 'timestamp' })
  transDate: Date;

  @Column({ name: 'last_biz_date', type: 'varchar', length: 20 })
  lastBizDate: string;

  @Index('idx_imp_exr_curr')
  @Column({ type: 'varchar', length: 5 })
  currency: string;

  @Column({
    name: 'avg_rate',
    type: 'numeric',
    precision: 25,
    scale: 7,
    nullable: true,
    transformer: new DecimalTransformer(),
  })
  avgRate: Decimal | null;

  @Column({
    name: 'buy_rate',
    type: 'numeric',
    precision: 25,
    scale: 7,
    transformer: new DecimalTransformer(),
  })
  buyRate: Decimal;

  @Column({
    name: 'sell_rate',
    type: 'numeric',
    precision: 25,
    scale: 7,
    nullable: true,
    transformer: new DecimalTransformer(),
  })
  sellRate: Decimal | null;

  @Index('idx_imp_exr_status')
  @Column({ name: 'record_status', type: 'varchar', length: 20 })
  recordStatus: string;

  @Column({ type: 'varchar', length: 500, nullable: true })
  remarks: string | null;
}
