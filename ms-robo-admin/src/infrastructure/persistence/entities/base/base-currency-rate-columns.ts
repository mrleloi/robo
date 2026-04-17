import { Column } from 'typeorm';
import { Decimal } from 'decimal.js';
import { DecimalTransformer } from '../../transformers/decimal.transformer';
import { AuditableEntity } from './auditable.entity';

/**
 * Abstract base class providing currency and exchange rate columns.
 *
 * Shared by: ImpAccMovementEntity, AccountMovementEntity, ImpAccSettlementEntity.
 * Not a concrete @Entity() - TypeORM inherits @Column() decorators from parent classes.
 */
export abstract class BaseCurrencyRateColumns extends AuditableEntity {
  @Column({ name: 'f_currency', type: 'varchar', length: 5, nullable: true })
  fCurrency: string | null;

  @Column({ name: 'b_currency', type: 'varchar', length: 5, nullable: true })
  bCurrency: string | null;

  @Column({ name: 't_currency', type: 'varchar', length: 5, nullable: true })
  tCurrency: string | null;

  @Column({
    name: 'fb_curr_rate',
    type: 'numeric',
    precision: 25,
    scale: 7,
    nullable: true,
    transformer: new DecimalTransformer(),
  })
  fbCurrRate: Decimal | null;

  @Column({
    name: 'bt_curr_rate',
    type: 'numeric',
    precision: 25,
    scale: 7,
    nullable: true,
    transformer: new DecimalTransformer(),
  })
  btCurrRate: Decimal | null;

  @Column({
    name: 'ft_curr_rate',
    type: 'numeric',
    precision: 25,
    scale: 7,
    nullable: true,
    transformer: new DecimalTransformer(),
  })
  ftCurrRate: Decimal | null;
}
