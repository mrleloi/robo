import { Entity, PrimaryColumn, Column, Index } from 'typeorm';
import { AuditableEntity } from '../base/auditable.entity';

/**
 * ImpAgent - Import staging for agents.
 * Temporary storage for agent data during bulk import.
 *
 * Aligned with UTrade Robo: ImpAgent
 */
@Entity('imp_agents')
export class ImpAgentEntity extends AuditableEntity {
  @PrimaryColumn({ type: 'varchar', length: 20 })
  code: string;

  @Index('idx_imp_agt_trd_src')
  @Column({ name: 'trade_source_ref_code', type: 'varchar', length: 200 })
  tradeSourceRefCode: string;

  @Index('idx_imp_agt_ref')
  @Column({ name: 'agent_ref_code', type: 'varchar', length: 50 })
  agentRefCode: string;

  @Column({ type: 'varchar', length: 100, nullable: true })
  email: string | null;

  @Column({ type: 'varchar', length: 5, nullable: true })
  country: string | null;

  @Column({ type: 'varchar', length: 50, nullable: true })
  nric: string | null;

  @Index('idx_imp_agt_status')
  @Column({ name: 'record_status', type: 'varchar', length: 20 })
  recordStatus: string;

  @Column({ type: 'varchar', length: 500, nullable: true })
  remarks: string | null;
}
