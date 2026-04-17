import {
  Entity,
  PrimaryColumn,
  Column,
  OneToMany,
  Relation,
  Index,
} from 'typeorm';
import { AuditableEntity } from '../base/auditable.entity';
import type { AccountEntity } from './account.entity';

/**
 * MstAccGroup - Account Group/Category entity.
 * Used to categorize accounts by type (e.g., Cash, Margin, Managed).
 *
 * Aligned with UTrade Robo: MstAccGroup
 */
@Entity('account_groups')
export class AccountGroupEntity extends AuditableEntity {
  @PrimaryColumn({ type: 'varchar', length: 20 })
  id: string;

  @Column({ type: 'varchar', length: 200, nullable: true })
  name: string | null;

  @Column({ type: 'varchar', length: 20, nullable: true })
  category: string | null; // FK to FieldProperty (e.g., 'Cash', 'Margin', 'Managed')

  @Index('idx_acc_grp_trade_source')
  @Column({ name: 'trade_source', type: 'varchar', length: 20, nullable: true })
  tradeSource: string | null; // FK to FieldProperty

  // Relationships
  @OneToMany('AccountEntity', 'accountGroup')
  accounts?: Relation<AccountEntity[]>;
}
