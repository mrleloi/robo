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
import type { QuestionSubmissionEntity } from './question-submission.entity';
import type { QuestionEntity } from './question.entity';

/**
 * MstQuesAnswer - Question answer entity.
 * Stores individual answers for each question in a submission.
 *
 * Aligned with UTrade Robo: MstQuesAnswer
 */
@Entity('question_answers')
@Unique('uk_question_answer', ['submissionId', 'questionId'])
export class QuestionAnswerEntity extends AuditableEntity {
  @PrimaryColumn({ type: 'varchar', length: 20 })
  id: string;

  @Column({ name: 'submission_id', type: 'varchar', length: 20 })
  submissionId: string;

  @Column({ name: 'question_id', type: 'varchar', length: 20 })
  questionId: string;

  @Column({ type: 'varchar', length: 500 })
  answer: string;

  // Relationships
  @ManyToOne('QuestionSubmissionEntity', 'answers')
  @JoinColumn({ name: 'submission_id' })
  submission?: Relation<QuestionSubmissionEntity>;

  @ManyToOne('QuestionEntity', 'answers')
  @JoinColumn({ name: 'question_id' })
  question?: Relation<QuestionEntity>;
}
