import {
  Entity,
  PrimaryColumn,
  Column,
  ManyToOne,
  OneToMany,
  JoinColumn,
  Index,
  Relation,
} from 'typeorm';
import { AuditableEntity } from '../base/auditable.entity';
import { TradeSource } from '../enums';
import type { BranchEntity } from './branch.entity';
import type { ContactEntity } from './contact.entity';
import type { UserEntity } from '../identity/user.entity';
import type { AccountEntity } from '../account/account.entity';
import type { AccountMovementEntity } from '../holdings/account-movement.entity';
import type { PortfolioEntity } from '../portfolio/portfolio.entity';
import type { TrCodeEntity } from './tr-code.entity';

/**
 * MstAgent - Agent/Advisor entity.
 * Agents belong to a Branch and manage client accounts.
 *
 * Aligned with UTrade Robo: MstAgent
 */
@Entity('agents')
export class AgentEntity extends AuditableEntity {
  @PrimaryColumn({ type: 'varchar', length: 20 })
  id: string;

  @Index('idx_agent_branch')
  @Column({ name: 'branch_id', type: 'varchar', length: 20 })
  branchId: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  name: string | null;

  @Column({ name: 'short_name', type: 'varchar', length: 50, nullable: true })
  shortName: string | null;

  @Column({ type: 'varchar', length: 30, nullable: true })
  nric: string | null;

  @Column({ name: 'contact_id', type: 'varchar', length: 20, nullable: true })
  contactId: string | null;

  @Column({ name: 'trade_group', type: 'varchar', length: 20, nullable: true })
  tradeGroup: string | null;

  @Index('idx_agent_trade_source')
  @Column({
    name: 'trade_source',
    type: 'enum',
    enum: TradeSource,
    default: TradeSource.INTERNAL,
  })
  tradeSource: TradeSource;

  @Column({ name: 'parent_id', type: 'varchar', length: 20, nullable: true })
  parentId: string | null; // For agent hierarchy

  @Column({ name: 'user_id', type: 'varchar', length: 20, nullable: true })
  userId: string | null; // Link to User account

  // Relationships
  @ManyToOne('BranchEntity', 'agents')
  @JoinColumn({ name: 'branch_id' })
  branch?: Relation<BranchEntity>;

  @ManyToOne('ContactEntity', 'agents')
  @JoinColumn({ name: 'contact_id' })
  contact?: Relation<ContactEntity>;

  @ManyToOne('AgentEntity', 'children')
  @JoinColumn({ name: 'parent_id' })
  parent?: Relation<AgentEntity>;

  @OneToMany('AgentEntity', 'parent')
  children?: Relation<AgentEntity[]>;

  @ManyToOne('UserEntity', 'agents')
  @JoinColumn({ name: 'user_id' })
  user?: Relation<UserEntity>;

  // Reverse relationships
  @OneToMany('AccountEntity', 'agent')
  accounts?: Relation<AccountEntity[]>;

  @OneToMany('AccountMovementEntity', 'agent')
  movements?: Relation<AccountMovementEntity[]>;

  @OneToMany('PortfolioEntity', 'agent')
  portfolios?: Relation<PortfolioEntity[]>;

  @OneToMany('TrCodeEntity', 'agent')
  trCodes?: Relation<TrCodeEntity[]>;
}
