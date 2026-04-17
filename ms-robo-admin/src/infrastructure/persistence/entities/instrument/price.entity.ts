import { Decimal } from 'decimal.js';
import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryColumn,
  Unique,
  Relation,
} from 'typeorm';
import { DecimalTransformer } from '../../transformers';
import { AuditableEntity } from '../base';
import { TradeSource } from '../enums';
import type { InstrumentEntity } from './instrument.entity';

/**
 * MstPrice - Instrument Price data entity.
 * Stores historical closing prices for instruments.
 *
 * Aligned with UTrade Robo: MstPrice
 */
@Entity('prices')
@Unique('uk_price_instrument_date', ['instrumentId', 'tradeDate'])
export class PriceEntity extends AuditableEntity {
  @PrimaryColumn({ type: 'varchar', length: 20 })
  id: string;

  @Index('idx_price_instrument')
  @Column({ name: 'instrument_id', type: 'varchar', length: 20 })
  instrumentId: string;

  @Index('idx_price_trade_date')
  @Column({ name: 'trade_date', type: 'timestamp' })
  tradeDate: Date;

  @Column({
    name: 'closing_price',
    type: 'numeric',
    precision: 25,
    scale: 7,
    transformer: new DecimalTransformer(),
  })
  closingPrice: Decimal;

  @Column({
    name: 'open_price',
    type: 'numeric',
    precision: 25,
    scale: 7,
    nullable: true,
    transformer: new DecimalTransformer(),
  })
  openPrice: Decimal | null;

  @Column({
    name: 'high_price',
    type: 'numeric',
    precision: 25,
    scale: 7,
    nullable: true,
    transformer: new DecimalTransformer(),
  })
  highPrice: Decimal | null;

  @Column({
    name: 'low_price',
    type: 'numeric',
    precision: 25,
    scale: 7,
    nullable: true,
    transformer: new DecimalTransformer(),
  })
  lowPrice: Decimal | null;

  @Column({ type: 'bigint', nullable: true })
  volume: number | null;

  @Column({
    type: 'enum',
    enum: TradeSource,
    nullable: true,
  })
  source: TradeSource | null;

  // Relationships
  @ManyToOne('InstrumentEntity', 'prices')
  @JoinColumn({ name: 'instrument_id' })
  instrument?: Relation<InstrumentEntity>;
}
