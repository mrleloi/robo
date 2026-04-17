import { Entity, PrimaryColumn, Column, Index, Unique } from 'typeorm';
import { AuditableEntity } from '../base/auditable.entity';
import { Decimal } from 'decimal.js';
import { DecimalTransformer } from '../../transformers';

/**
 * MstCurrRate - Currency Exchange Rate entity.
 * Stores historical exchange rates between currencies.
 *
 * Aligned with UTrade Robo: MstCurrRate
 */
@Entity('currency_rates')
@Unique('uk_curr_rate', [
  'tradeSource',
  'fromCurrency',
  'toCurrency',
  'effectiveDate',
])
export class CurrencyRateEntity extends AuditableEntity {
  @PrimaryColumn({ type: 'varchar', length: 20 })
  id: string;

  @Index('idx_curr_rate_trade_source')
  @Column({ name: 'trade_source', type: 'varchar', length: 20 })
  tradeSource: string;

  @Index('idx_curr_rate_from')
  @Column({ name: 'from_currency', type: 'varchar', length: 5 })
  fromCurrency: string;

  @Index('idx_curr_rate_to')
  @Column({ name: 'to_currency', type: 'varchar', length: 5 })
  toCurrency: string;

  @Index('idx_curr_rate_date')
  @Column({ name: 'effective_date', type: 'timestamp' })
  effectiveDate: Date;

  @Column({
    name: 'currency_unit',
    type: 'numeric',
    precision: 25,
    scale: 7,
    transformer: new DecimalTransformer(),
  })
  currencyUnit: Decimal;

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
    transformer: new DecimalTransformer(),
  })
  sellRate: Decimal;

  @Column({ type: 'varchar', length: 50, nullable: true })
  source: string | null;
}
