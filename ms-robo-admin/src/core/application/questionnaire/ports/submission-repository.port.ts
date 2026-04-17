import { QuestionSubmissionEntity } from '@persistence/entities/questionnaire/question-submission.entity';
import { QuestionAnswerEntity } from '@persistence/entities/questionnaire/question-answer.entity';
import { NullableType } from '@shared/types/nullable.type';
import { IPaginationOptions } from '@shared/types/pagination.type';

export interface CreateSubmissionData {
  userId: string;
  accountId?: string | null;
  questionGoal: string;
  answerDate: Date;
}

export interface CreateAnswerData {
  submissionId: string;
  questionId: string;
  answer: string;
}

export interface FindSubmissionsOptions {
  userId?: string;
  questionGoal?: string;
  paginationOptions?: IPaginationOptions;
}

export interface UpdateAnswersData {
  questionId: string;
  answer: string;
}

export interface UpdateAnswersAudit {
  updatedBy: string;
  updatedIp?: string;
}

export interface SubmissionRepositoryPort {
  findById(id: string): Promise<NullableType<QuestionSubmissionEntity>>;
  findByIdWithAnswers(
    id: string,
  ): Promise<NullableType<QuestionSubmissionEntity>>;
  findByAccountId(
    accountId: string,
  ): Promise<NullableType<QuestionSubmissionEntity>>;
  findByUserAndGoal(
    userId: string,
    questionGoal: string,
  ): Promise<QuestionSubmissionEntity[]>;
  findByUser(
    userId: string,
    options?: FindSubmissionsOptions,
  ): Promise<QuestionSubmissionEntity[]>;
  findAll(
    options?: FindSubmissionsOptions,
  ): Promise<QuestionSubmissionEntity[]>;
  countByUserAndGoal(userId: string, questionGoal: string): Promise<number>;
  create(data: CreateSubmissionData): Promise<QuestionSubmissionEntity>;
  createAnswer(data: CreateAnswerData): Promise<QuestionAnswerEntity>;
  createAnswers(data: CreateAnswerData[]): Promise<QuestionAnswerEntity[]>;
  update(
    id: string,
    payload: Partial<QuestionSubmissionEntity>,
  ): Promise<QuestionSubmissionEntity | null>;
  updateAnswers(
    submissionId: string,
    answers: UpdateAnswersData[],
    audit: UpdateAnswersAudit,
  ): Promise<void>;
  remove(id: string): Promise<void>;
}
