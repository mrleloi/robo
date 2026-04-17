import {
  Entity,
  PrimaryColumn,
  Column,
  ManyToOne,
  JoinColumn,
  Index,
  Unique,
  Relation,
} from 'typeorm';
import { AuditableEntity } from '../base/auditable.entity';
import { Decimal } from 'decimal.js';
import { DecimalTransformer } from '../../transformers';
import type { PortfolioEntity } from './portfolio.entity';
import type { InstrumentEntity } from '../instrument/instrument.entity';

/**
 * MstPortfolioDetail - Portfolio Detail entity.
 * Defines target asset allocations for a model portfolio.
 *
 * Aligned with UTrade Robo: MstPortfolioDetail
 */
@Entity('portfolio_details')
@Unique('uk_portfolio_detail', ['portfolioId', 'lineId'])
export class PortfolioDetailEntity extends AuditableEntity {
  @PrimaryColumn({ type: 'varchar', length: 20 })
  id: string;

  @Index('idx_model_portfolio_dtl_portfolio')
  @Column({ name: 'portfolio_id', type: 'varchar', length: 20 })
  portfolioId: string;

  @Column({ name: 'line_id', type: 'int' })
  lineId: number;

  @Column({ type: 'varchar', length: 255, nullable: true })
  name: string | null;

  @Column({
    name: 'instrument_id',
    type: 'varchar',
    length: 20,
    nullable: true,
  })
  instrumentId: string | null;

  @Index('idx_model_portfolio_dtl_asset_class')
  @Column({ name: 'asset_class', type: 'varchar', length: 20, nullable: true })
  assetClass: string | null;

  @Column({ type: 'varchar', length: 20, nullable: true })
  market: string | null;

  @Column({
    type: 'numeric',
    precision: 25,
    scale: 7,
    nullable: true,
    transformer: new DecimalTransformer(),
  })
  weightage: Decimal | null;

  @ManyToOne('PortfolioEntity', 'details')
  @JoinColumn({ name: 'portfolio_id' })
  portfolio?: Relation<PortfolioEntity>;

  @ManyToOne('InstrumentEntity', 'portfolioDetails')
  @JoinColumn({ name: 'instrument_id' })
  instrument?: Relation<InstrumentEntity>;
}

// Alias for backward compatibility
export { PortfolioDetailEntity as ModelPortfolioDetailEntity };
