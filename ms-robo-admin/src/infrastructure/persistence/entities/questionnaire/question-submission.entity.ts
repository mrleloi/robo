import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
  OneToOne,
  PrimaryColumn,
  Relation,
  Unique,
} from 'typeorm';
import type { AccountEntity } from '../account/account.entity';
import { AuditableEntity } from '../base/auditable.entity';
import type { UserEntity } from '../identity/user.entity';
import type { PortfolioEntity } from '../portfolio/portfolio.entity';
import type { QuestionAnswerEntity } from './question-answer.entity';

/**
 * MstAccQuesAnswer - Questionnaire submission entity.
 * Stores user questionnaire submissions with results.
 * Replaces both SubmissionEntity and RiskProfileEntity.
 *
 * Aligned with UTrade Robo: MstAccQuesAnswer
 */
@Entity('question_submissions')
@Unique('uk_ques_submission', [
  'userId',
  'accountId',
  'questionGoal',
  'answerDate',
])
export class QuestionSubmissionEntity extends AuditableEntity {
  @PrimaryColumn({ type: 'varchar', length: 20 })
  id: string;

  @Index('idx_ques_sub_user')
  @Column({ name: 'user_id', type: 'varchar', length: 20 })
  userId: string;

  @Index('idx_ques_sub_account')
  @Column({ name: 'account_id', type: 'varchar', length: 20, nullable: true })
  accountId: string | null;

  @Column({ name: 'question_goal', type: 'varchar', length: 100 })
  questionGoal: string; // RISK_PROFILE, KYC, SUITABILITY

  @Column({ name: 'answer_date', type: 'timestamp' })
  answerDate: Date;

  @Column({ name: 'user_override', type: 'boolean', default: false })
  userOverride: boolean;

  @Column({ name: 'portfolio_id', type: 'varchar', length: 20, nullable: true })
  portfolioId: string | null;

  @Column({ name: 'email_status', type: 'varchar', length: 20, nullable: true })
  emailStatus: string | null;

  // Relationships
  @ManyToOne('UserEntity', 'submissions')
  @JoinColumn({ name: 'user_id' })
  user?: Relation<UserEntity>;

  @ManyToOne('AccountEntity', 'submissions')
  @JoinColumn({ name: 'account_id' })
  account?: Relation<AccountEntity>;

  @OneToOne('PortfolioEntity', 'submission')
  @JoinColumn({ name: 'portfolio_id' })
  portfolio?: Relation<PortfolioEntity>;

  @OneToMany('QuestionAnswerEntity', 'submission')
  answers?: Relation<QuestionAnswerEntity[]>;
}
