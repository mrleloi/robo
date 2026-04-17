import {
  Entity,
  PrimaryColumn,
  Column,
  ManyToOne,
  OneToMany,
  OneToOne,
  JoinColumn,
  Index,
  Relation,
} from 'typeorm';
import { AuditableEntity } from '../base/auditable.entity';
import { RiskLevel, PortfolioStatus } from '../enums';
import type { CompanyEntity } from '../organization/company.entity';
import type { AgentEntity } from '../organization/agent.entity';
import type { UserEntity } from '../identity/user.entity';
import type { PortfolioDetailEntity } from './portfolio-detail.entity';
import type { GoalEntity } from './goal.entity';
import type { QuestionSubmissionEntity } from '../questionnaire';

/**
 * MstPortfolio - Portfolio entity.
 * Defines portfolio templates with target asset allocations.
 *
 * Aligned with UTrade Robo: Portfolio
 */
@Entity('portfolios')
export class PortfolioEntity extends AuditableEntity {
  @PrimaryColumn({ type: 'varchar', length: 20 })
  id: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  name: string | null;

  @Column({ type: 'varchar', length: 500, nullable: true })
  description: string | null;

  @Index('idx_portfolio_company')
  @Column({ name: 'company_id', type: 'varchar', length: 20 })
  companyId: string;

  @Column({ name: 'agent_id', type: 'varchar', length: 20, nullable: true })
  agentId: string | null;

  @Index('idx_portfolio_user')
  @Column({ name: 'user_id', type: 'varchar', length: 20, nullable: true })
  userId: string | null;

  @Index('idx_portfolio_risk')
  @Column({ name: 'risk_level', type: 'enum', enum: RiskLevel })
  riskLevel: RiskLevel;

  @Index('idx_portfolio_status')
  @Column({
    name: 'status',
    type: 'enum',
    enum: PortfolioStatus,
    default: PortfolioStatus.ACTIVE,
  })
  status: PortfolioStatus;

  @Column({ name: 'is_primary', type: 'boolean', default: false })
  isPrimary: boolean;

  @ManyToOne('UserEntity', 'portfolios')
  @JoinColumn({ name: 'user_id' })
  user?: Relation<UserEntity>;

  @ManyToOne('CompanyEntity', 'portfolios')
  @JoinColumn({ name: 'company_id' })
  company?: Relation<CompanyEntity>;

  @ManyToOne('AgentEntity', 'portfolios')
  @JoinColumn({ name: 'agent_id' })
  agent?: Relation<AgentEntity>;

  @OneToMany('PortfolioDetailEntity', 'portfolio')
  details?: Relation<PortfolioDetailEntity[]>;

  @OneToOne('GoalEntity', 'portfolio')
  goal?: Relation<GoalEntity>;

  @OneToOne('QuestionSubmissionEntity', 'portfolio')
  submission?: Relation<QuestionSubmissionEntity>;
}
