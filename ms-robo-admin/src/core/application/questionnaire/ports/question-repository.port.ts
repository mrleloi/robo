import {
  QuestionEntity,
  AnswerOption,
} from '@persistence/entities/questionnaire/question.entity';
import { NullableType } from '@shared/types/nullable.type';
import { DeepPartial } from '@shared/types/deep-partial.type';

export interface CreateQuestionData {
  companyId: string;
  name: string;
  displayName: string;
  description?: string | null;
  page: string;
  sequence: number;
  questionNum?: string | null;
  questionDetail: string;
  answerType: string;
  answerOptions?: AnswerOption[] | null;
  parentId?: string | null;
}

export interface QuestionRepositoryPort {
  findById(id: string): Promise<NullableType<QuestionEntity>>;
  findByName(name: string): Promise<NullableType<QuestionEntity>>;
  findByCompanyAndPage(
    companyId: string,
    page: string,
  ): Promise<QuestionEntity[]>;
  findByPage(page: string): Promise<QuestionEntity[]>;
  findMainQuestions(page?: string): Promise<QuestionEntity[]>;
  findWithChildren(id: string): Promise<NullableType<QuestionEntity>>;
  findAll(): Promise<QuestionEntity[]>;
  create(data: CreateQuestionData): Promise<QuestionEntity>;
  update(
    id: string,
    payload: DeepPartial<QuestionEntity>,
  ): Promise<QuestionEntity | null>;
  remove(id: string): Promise<void>;
  countByName(name: string): Promise<number>;
}
