import { PrimaryColumn, Column } from 'typeorm';
import { AuditableEntity } from './auditable.entity';
import { TradeSource } from '../enums';

/**
 * Abstract base class providing common holdings header columns.
 *
 * Shared by: AccountHoldingEntity, AccountBalanceEntity.
 * Not a concrete @Entity() - TypeORM inherits @Column() decorators from parent classes.
 */
export abstract class BaseHoldingsColumns extends AuditableEntity {
  @PrimaryColumn({ type: 'varchar', length: 20 })
  id: string;

  @Column({ name: 'import_code', type: 'varchar', length: 20, nullable: true })
  importCode: string | null;

  @Column({ name: 'trade_source', type: 'enum', enum: TradeSource })
  tradeSource: TradeSource;

  @Column({ name: 'account_id', type: 'varchar', length: 20 })
  accountId: string;

  @Column({ name: 'last_biz_date', type: 'timestamp' })
  lastBizDate: Date;
}
