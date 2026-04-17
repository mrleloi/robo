import { Inject, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { QuestionSubmissionEntity } from '@persistence/entities/questionnaire/question-submission.entity';
import { QuestionAnswerEntity } from '@persistence/entities/questionnaire/question-answer.entity';
import { NullableType } from '@shared/types/nullable.type';
import {
  SubmissionRepositoryPort,
  CreateSubmissionData,
  CreateAnswerData,
  FindSubmissionsOptions,
  UpdateAnswersData,
  UpdateAnswersAudit,
} from '@core/application/questionnaire/ports/submission-repository.port';
import { IdGeneratorPort } from '@core/application/shared/ports/id-generator.port';
import { EntityTypes } from '@core/domain/shared/entity-types';
import { ID_GENERATOR } from '@shared/constants/injection-tokens';

@Injectable()
export class SubmissionRelationalRepository
  implements SubmissionRepositoryPort
{
  constructor(
    @InjectRepository(QuestionSubmissionEntity)
    private readonly submissionRepository: Repository<QuestionSubmissionEntity>,
    @InjectRepository(QuestionAnswerEntity)
    private readonly answerRepository: Repository<QuestionAnswerEntity>,
    @Inject(ID_GENERATOR)
    private readonly idGenerator: IdGeneratorPort,
  ) {}

  async findById(id: string): Promise<NullableType<QuestionSubmissionEntity>> {
    return this.submissionRepository.findOne({
      where: { id },
    });
  }

  async findByIdWithAnswers(
    id: string,
  ): Promise<NullableType<QuestionSubmissionEntity>> {
    return this.submissionRepository.findOne({
      where: { id },
      relations: ['answers', 'answers.question'],
    });
  }

  async findByAccountId(
    accountId: string,
  ): Promise<NullableType<QuestionSubmissionEntity>> {
    return this.submissionRepository.findOne({
      where: { accountId },
      relations: ['portfolio'],
    });
  }

  async findByUserAndGoal(
    userId: string,
    questionGoal: string,
  ): Promise<QuestionSubmissionEntity[]> {
    return this.submissionRepository.find({
      where: { userId, questionGoal },
      order: { answerDate: 'DESC' },
    });
  }

  async findByUser(
    userId: string,
    options?: FindSubmissionsOptions,
  ): Promise<QuestionSubmissionEntity[]> {
    const queryBuilder = this.submissionRepository
      .createQueryBuilder('submission')
      .where('submission.userId = :userId', { userId });

    if (options?.questionGoal) {
      queryBuilder.andWhere('submission.questionGoal = :questionGoal', {
        questionGoal: options.questionGoal,
      });
    }

    queryBuilder.orderBy('submission.answerDate', 'DESC');

    if (options?.paginationOptions) {
      const { page, limit } = options.paginationOptions;
      queryBuilder.skip((page - 1) * limit).take(limit);
    }

    return queryBuilder.getMany();
  }

  async findAll(
    options?: FindSubmissionsOptions,
  ): Promise<QuestionSubmissionEntity[]> {
    const queryBuilder =
      this.submissionRepository.createQueryBuilder('submission');

    if (options?.userId) {
      queryBuilder.andWhere('submission.userId = :userId', {
        userId: options.userId,
      });
    }

    if (options?.questionGoal) {
      queryBuilder.andWhere('submission.questionGoal = :questionGoal', {
        questionGoal: options.questionGoal,
      });
    }

    queryBuilder.orderBy('submission.answerDate', 'DESC');

    if (options?.paginationOptions) {
      const { page, limit } = options.paginationOptions;
      queryBuilder.skip((page - 1) * limit).take(limit);
    }

    return queryBuilder.getMany();
  }

  async countByUserAndGoal(
    userId: string,
    questionGoal: string,
  ): Promise<number> {
    return this.submissionRepository.count({
      where: { userId, questionGoal },
    });
  }

  async create(data: CreateSubmissionData): Promise<QuestionSubmissionEntity> {
    const id = await this.idGenerator.generate(EntityTypes.QUESTION_SUBMISSION);
    const submission = this.submissionRepository.create({ ...data, id });
    return this.submissionRepository.save(submission);
  }

  async createAnswer(data: CreateAnswerData): Promise<QuestionAnswerEntity> {
    const id = await this.idGenerator.generate(EntityTypes.QUESTION_ANSWER);
    const answer = this.answerRepository.create({ ...data, id });
    return this.answerRepository.save(answer);
  }

  async createAnswers(
    data: CreateAnswerData[],
  ): Promise<QuestionAnswerEntity[]> {
    const answersWithIds = await Promise.all(
      data.map(async (d) => ({
        ...d,
        id: await this.idGenerator.generate(EntityTypes.QUESTION_ANSWER),
      })),
    );
    const answers = this.answerRepository.create(answersWithIds);
    return this.answerRepository.save(answers);
  }

  async update(
    id: string,
    payload: Partial<QuestionSubmissionEntity>,
  ): Promise<QuestionSubmissionEntity | null> {
    const submission = await this.submissionRepository.findOne({
      where: { id },
    });

    if (!submission) {
      return null;
    }

    Object.assign(submission, payload);
    return this.submissionRepository.save(submission);
  }

  async updateAnswers(
    submissionId: string,
    answers: UpdateAnswersData[],
    audit: UpdateAnswersAudit,
  ): Promise<void> {
    // Delete existing answers for this submission
    await this.answerRepository.delete({ submissionId });

    // Create new answers with generated IDs
    const newAnswers = await Promise.all(
      answers.map(async (a) => ({
        id: await this.idGenerator.generate(EntityTypes.QUESTION_ANSWER),
        submissionId,
        questionId: a.questionId,
        answer: a.answer,
        createdBy: audit.updatedBy,
        createdIp: audit.updatedIp ?? '127.0.0.1',
        updatedBy: audit.updatedBy,
        updatedIp: audit.updatedIp ?? '127.0.0.1',
      })),
    );

    const answerEntities = this.answerRepository.create(newAnswers);
    await this.answerRepository.save(answerEntities);
  }

  async remove(id: string): Promise<void> {
    await this.submissionRepository.softDelete(id);
  }
}
