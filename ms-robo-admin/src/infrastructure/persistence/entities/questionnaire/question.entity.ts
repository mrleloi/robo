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
import { Decimal } from 'decimal.js';
import { DecimalTransformer } from '../../transformers';
import type { CompanyEntity } from '../organization/company.entity';
import type { QuestionAnswerEntity } from './question-answer.entity';
import type { QuestionConditionEntity } from './question-condition.entity';

/**
 * Answer option structure stored inline with question
 */
export interface AnswerOption {
  label: string;
  value: string;
  displayValue?: string;
  score?: number;
}

/**
 * MstQuestion - Question definition entity.
 * Stores questions with hierarchical structure and conditional logic support.
 *
 * Aligned with UTrade Robo: MstQuestion
 */
@Entity('questions')
export class QuestionEntity extends AuditableEntity {
  @PrimaryColumn({ type: 'varchar', length: 20 })
  id: string;

  @Index('idx_question_company')
  @Column({ name: 'company_id', type: 'varchar', length: 20 })
  companyId: string;

  @Column({ type: 'varchar', length: 255, nullable: true })
  name: string | null;

  @Column({
    name: 'display_name',
    type: 'varchar',
    length: 255,
    nullable: true,
  })
  displayName: string | null;

  @Column({ type: 'varchar', length: 500, nullable: true })
  description: string | null;

  @Column({
    type: 'numeric',
    precision: 25,
    scale: 7,
    nullable: true,
    transformer: new DecimalTransformer(),
  })
  score: Decimal | null;

  @Index('idx_question_parent')
  @Column({ name: 'parent_id', type: 'varchar', length: 20, nullable: true })
  parentId: string | null;

  @Index('idx_question_page')
  @Column({ type: 'varchar', length: 20, nullable: true })
  page: string | null;

  @Column({ type: 'int', nullable: true })
  sequence: number | null;

  @Column({ name: 'question_num', type: 'varchar', length: 5, nullable: true })
  questionNum: string | null;

  @Column({ name: 'question_detail', type: 'text', nullable: true })
  questionDetail: string | null;

  @Column({ name: 'answer_type', type: 'varchar', length: 20, nullable: true })
  answerType: string | null; // TEXT, SINGLE, MULTI, NUMBER, DATE

  @Column({
    name: 'answer_default',
    type: 'varchar',
    length: 500,
    nullable: true,
  })
  answerDefault: string | null;

  @Column({
    name: 'answer_expression',
    type: 'varchar',
    length: 100,
    nullable: true,
  })
  answerExpression: string | null;

  @Column({
    name: 'answer_validator',
    type: 'varchar',
    length: 500,
    nullable: true,
  })
  answerValidator: string | null;

  @Column({ type: 'varchar', length: 200, nullable: true })
  message: string | null;

  @Column({ name: 'answer_options', type: 'jsonb', nullable: true })
  answerOptions: AnswerOption[] | null;

  // Relationships
  @ManyToOne('CompanyEntity', 'questions')
  @JoinColumn({ name: 'company_id' })
  company?: Relation<CompanyEntity>;

  @ManyToOne('QuestionEntity', 'children')
  @JoinColumn({ name: 'parent_id' })
  parent?: Relation<QuestionEntity>;

  @OneToMany('QuestionEntity', 'parent')
  children?: Relation<QuestionEntity[]>;

  // Reverse relationships
  @OneToMany('QuestionAnswerEntity', 'question')
  answers?: Relation<QuestionAnswerEntity[]>;

  @OneToMany('QuestionConditionEntity', 'question')
  conditions?: Relation<QuestionConditionEntity[]>;

  @OneToMany('QuestionConditionEntity', 'dependsOnQuestion')
  dependentConditions?: Relation<QuestionConditionEntity[]>;
}
