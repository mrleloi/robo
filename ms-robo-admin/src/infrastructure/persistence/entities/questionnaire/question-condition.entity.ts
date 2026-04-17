import {
  Entity,
  PrimaryColumn,
  Column,
  ManyToOne,
  JoinColumn,
  Unique,
  Relation,
} from 'typeorm';
import { AuditableEntity } from '../base/auditable.entity';
import type { QuestionEntity } from './question.entity';

/**
 * MstQuesCondition - Question conditional logic entity.
 * Defines conditions for showing/hiding questions based on previous answers.
 *
 * Aligned with UTrade Robo: MstQuesCondition
 */
@Entity('question_conditions')
@Unique('uk_question_condition', [
  'questionId',
  'dependsOnQuestionId',
  'requiredAnswer',
])
export class QuestionConditionEntity extends AuditableEntity {
  @PrimaryColumn({ type: 'varchar', length: 20 })
  id: string;

  @Column({ name: 'question_id', type: 'varchar', length: 20 })
  questionId: string;

  @Column({ name: 'depends_on_question_id', type: 'varchar', length: 20 })
  dependsOnQuestionId: string;

  @Column({ name: 'required_answer', type: 'varchar', length: 500 })
  requiredAnswer: string;

  @Column({
    name: 'condition_mode',
    type: 'varchar',
    length: 20,
    default: 'AND',
  })
  conditionMode: string; // AND, OR

  // Relationships
  @ManyToOne('QuestionEntity', 'conditions')
  @JoinColumn({ name: 'question_id' })
  question?: Relation<QuestionEntity>;

  @ManyToOne('QuestionEntity', 'dependentConditions')
  @JoinColumn({ name: 'depends_on_question_id' })
  dependsOnQuestion?: Relation<QuestionEntity>;
}
