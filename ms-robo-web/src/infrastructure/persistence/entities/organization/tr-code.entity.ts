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
import { EntityStatus } from '../enums';
import type { AgentEntity } from './agent.entity';
import type { TrCodeAccountEntity } from './tr-code-account.entity';

/**
 * TrCode - Trading Representative Code entity.
 * A TR Person (Agent) can have multiple TR Codes.
 * Each TR Code can manage multiple Accounts via TrCodeAccount join.
 *
 * Data model: TR Person (Agent) 1──→ N TrCode 1──→ N TrCodeAccount ──→ Account
 */
@Entity('tr_codes')
export class TrCodeEntity extends AuditableEntity {
  @PrimaryColumn({ type: 'varchar', length: 20 })
  id: string;

  @Column({ type: 'varchar', length: 50 })
  code: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  name: string | null;

  @Index('idx_tr_code_agent')
  @Column({ name: 'agent_id', type: 'varchar', length: 20 })
  agentId: string;

  @Index('idx_tr_code_status')
  @Column({
    type: 'enum',
    enum: EntityStatus,
    default: EntityStatus.ACTIVE,
  })
  status: EntityStatus;

  // Relationships
  @ManyToOne('AgentEntity', 'trCodes')
  @JoinColumn({ name: 'agent_id' })
  agent?: Relation<AgentEntity>;

  @OneToMany('TrCodeAccountEntity', 'trCode')
  trCodeAccounts?: Relation<TrCodeAccountEntity[]>;
}
