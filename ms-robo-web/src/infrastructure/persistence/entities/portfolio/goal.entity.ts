import {
  Entity,
  PrimaryColumn,
  Column,
  OneToOne,
  JoinColumn,
  Relation,
  Unique,
} from 'typeorm';
import { Decimal } from 'decimal.js';
import { AuditableEntity } from '../base/auditable.entity';
import { DecimalTransformer } from '../../transformers/decimal.transformer';
import { InvestmentPurpose, GoalWithdrawalMethod } from '../enums';
import type { PortfolioEntity } from './portfolio.entity';

/**
 * Goal - Investment goal linked to a portfolio.
 * Stores target amounts, timelines, and contribution plans.
 *
 * Aligned with SRS FR-2.x Goal Setup Form requirements.
 * One-to-one relationship with Portfolio (each portfolio has exactly one goal).
 */
@Entity('goals')
@Unique('uk_goal_portfolio', ['portfolioId'])
export class GoalEntity extends AuditableEntity {
  @PrimaryColumn({ type: 'varchar', length: 20 })
  id: string;

  @Column({ name: 'portfolio_id', type: 'varchar', length: 20 })
  portfolioId: string;

  @Column({ type: 'varchar', length: 100 })
  name: string;

  @Column({
    name: 'investment_purpose',
    type: 'enum',
    enum: InvestmentPurpose,
  })
  investmentPurpose: InvestmentPurpose;

  @Column({
    name: 'target_amount',
    type: 'numeric',
    precision: 25,
    scale: 2,
    transformer: new DecimalTransformer(),
  })
  targetAmount: Decimal;

  @Column({ name: 'target_year', type: 'int' })
  targetYear: number;

  @Column({
    name: 'current_value',
    type: 'numeric',
    precision: 25,
    scale: 2,
    default: 0,
    transformer: new DecimalTransformer(),
  })
  currentValue: Decimal;

  @Column({
    name: 'top_up_amount',
    type: 'numeric',
    precision: 25,
    scale: 2,
    default: 0,
    transformer: new DecimalTransformer(),
  })
  topUpAmount: Decimal;

  @Column({
    name: 'annual_contribution',
    type: 'numeric',
    precision: 25,
    scale: 2,
    default: 0,
    transformer: new DecimalTransformer(),
  })
  annualContribution: Decimal;

  @Column({ name: 'contribution_until_year', type: 'int', nullable: true })
  contributionUntilYear: number | null;

  @Column({
    name: 'withdrawal_method',
    type: 'enum',
    enum: GoalWithdrawalMethod,
  })
  withdrawalMethod: GoalWithdrawalMethod;

  @Column({ name: 'withdrawal_period_years', type: 'int', nullable: true })
  withdrawalPeriodYears: number | null;

  @OneToOne('PortfolioEntity', 'goal')
  @JoinColumn({ name: 'portfolio_id' })
  portfolio?: Relation<PortfolioEntity>;
}
