import { Inject, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, IsNull } from 'typeorm';
import { QuestionEntity } from '@persistence/entities/questionnaire/question.entity';
import { NullableType } from '@shared/types/nullable.type';
import { DeepPartial } from '@shared/types/deep-partial.type';
import {
  QuestionRepositoryPort,
  CreateQuestionData,
} from '@core/application/questionnaire/ports/question-repository.port';
import { IdGeneratorPort } from '@core/application/shared/ports/id-generator.port';
import { EntityTypes } from '@core/domain/shared/entity-types';
import { ID_GENERATOR } from '@shared/constants/injection-tokens';

@Injectable()
export class QuestionRelationalRepository implements QuestionRepositoryPort {
  constructor(
    @InjectRepository(QuestionEntity)
    private readonly questionRepository: Repository<QuestionEntity>,
    @Inject(ID_GENERATOR)
    private readonly idGenerator: IdGeneratorPort,
  ) {}

  async findById(id: string): Promise<NullableType<QuestionEntity>> {
    return this.questionRepository.findOne({
      where: { id },
    });
  }

  async findByName(name: string): Promise<NullableType<QuestionEntity>> {
    return this.questionRepository.findOne({
      where: { name },
    });
  }

  async findByCompanyAndPage(
    companyId: string,
    page: string,
  ): Promise<QuestionEntity[]> {
    return this.questionRepository.find({
      where: { companyId, page },
      order: { sequence: 'ASC' },
    });
  }

  async findByPage(page: string): Promise<QuestionEntity[]> {
    return this.questionRepository.find({
      where: { page },
      order: { sequence: 'ASC' },
    });
  }

  async findMainQuestions(page?: string): Promise<QuestionEntity[]> {
    const where: any = {
      parentId: IsNull(),
    };

    if (page) {
      where.page = page;
    }

    return this.questionRepository.find({
      where,
      order: { sequence: 'ASC' },
    });
  }

  async findWithChildren(id: string): Promise<NullableType<QuestionEntity>> {
    return this.questionRepository.findOne({
      where: { id },
      relations: ['children'],
    });
  }

  async findAll(): Promise<QuestionEntity[]> {
    return this.questionRepository.find({
      order: { sequence: 'ASC' },
    });
  }

  async create(data: CreateQuestionData): Promise<QuestionEntity> {
    const id = await this.idGenerator.generate(EntityTypes.QUESTION);
    const question = this.questionRepository.create({ ...data, id });
    return this.questionRepository.save(question);
  }

  async update(
    id: string,
    payload: DeepPartial<QuestionEntity>,
  ): Promise<QuestionEntity | null> {
    const question = await this.questionRepository.findOne({ where: { id } });

    if (!question) {
      return null;
    }

    Object.assign(question, payload);
    return this.questionRepository.save(question);
  }

  async remove(id: string): Promise<void> {
    await this.questionRepository.softDelete(id);
  }

  async countByName(name: string): Promise<number> {
    return this.questionRepository.count({
      where: { name },
    });
  }
}
