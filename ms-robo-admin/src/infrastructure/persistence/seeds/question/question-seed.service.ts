import { Inject, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  QuestionEntity,
  QuestionAnswerEntity,
  QuestionSubmissionEntity,
  CompanyEntity,
} from '@persistence/entities';
import { questionSeedData, QuestionSeedData } from './question-seed.data';
import Decimal from 'decimal.js';
import { ID_GENERATOR } from '@shared/constants/injection-tokens';
import type { IdGeneratorPort } from '@core/application/shared/ports/id-generator.port';
import { EntityTypes } from '@core/domain/shared/entity-types';

/**
 * Default company name for CIP questions
 * This should match the company that will use the questionnaire
 */
const DEFAULT_COMPANY_NAME = 'UOB Kay Hian';

@Injectable()
export class QuestionSeedService {
  constructor(
    @InjectRepository(QuestionEntity)
    private readonly questionRepository: Repository<QuestionEntity>,
    @InjectRepository(QuestionAnswerEntity)
    private readonly questionAnswerRepository: Repository<QuestionAnswerEntity>,
    @InjectRepository(QuestionSubmissionEntity)
    private readonly questionSubmissionRepository: Repository<QuestionSubmissionEntity>,
    @InjectRepository(CompanyEntity)
    private readonly companyRepository: Repository<CompanyEntity>,
    @Inject(ID_GENERATOR)
    private readonly idGenerator: IdGeneratorPort,
  ) {}

  async run() {
    const count = await this.questionRepository.count();

    // Only seed if database is empty
    if (count > 0) {
      console.log('  Questions already exist. Skipping question seeding.');
      return;
    }

    console.log('Seeding CIP questionnaire questions...');

    // Get company (should be created by OrganizationSeedService)
    const company = await this.companyRepository.findOne({
      where: { name: DEFAULT_COMPANY_NAME },
    });

    if (!company) {
      console.log(
        `  Error: Company ${DEFAULT_COMPANY_NAME} not found. Run organization seeding first.`,
      );
      return;
    }

    // First pass: Create all questions without parent references
    const questionMap = new Map<string, QuestionEntity>();

    for (const questionData of questionSeedData) {
      const existingQuestion = await this.questionRepository.findOne({
        where: { name: questionData.name },
      });

      if (!existingQuestion) {
        // Generate ID
        const id = await this.idGenerator.generate(EntityTypes.QUESTION);

        const question = this.questionRepository.create({
          id,
          companyId: company.id,
          name: questionData.name,
          displayName: questionData.displayName,
          description: questionData.description,
          page: questionData.page,
          sequence: questionData.sequence,
          questionNum: questionData.questionNum,
          questionDetail: questionData.questionDetail,
          answerType: questionData.answerType,
          answerOptions: questionData.answerOptions,
          score: this.calculateMaxScore(questionData),
        });

        const savedQuestion = await this.questionRepository.save(question);
        questionMap.set(questionData.name, savedQuestion);
        console.log(`  Created question: ${id} - ${questionData.name}`);
      } else {
        questionMap.set(questionData.name, existingQuestion);
        console.log(`  Question already exists: ${questionData.name}`);
      }
    }

    // Second pass: Update parent references
    for (const questionData of questionSeedData) {
      if (questionData.parentName) {
        const question = questionMap.get(questionData.name);
        const parentQuestion = questionMap.get(questionData.parentName);

        if (question && parentQuestion && !question.parentId) {
          question.parentId = parentQuestion.id;
          await this.questionRepository.save(question);
          console.log(
            `  Linked ${questionData.name} to parent ${questionData.parentName}`,
          );
        }
      }
    }

    console.log('CIP questionnaire seeding completed!');
    console.log(`  Total questions created: ${questionMap.size}`);
  }

  /**
   * Calculate the maximum possible score for a question
   * Used for reference in scoring calculations
   */
  private calculateMaxScore(questionData: QuestionSeedData): Decimal | null {
    if (!questionData.answerOptions) {
      return null;
    }

    const scores = questionData.answerOptions
      .map((opt) => opt.score ?? 0)
      .filter((s) => s > 0);

    if (scores.length === 0) {
      return null;
    }

    return new Decimal(Math.max(...scores));
  }

  /**
   * Clear all question data for refresh seeding.
   * Deletes child tables first to respect FK constraints.
   */
  async clear() {
    console.log('  Clearing question data...');

    await this.questionAnswerRepository.createQueryBuilder().delete().execute();
    console.log('    Cleared question answers');

    await this.questionSubmissionRepository
      .createQueryBuilder()
      .delete()
      .execute();
    console.log('    Cleared question submissions');

    await this.questionRepository.createQueryBuilder().delete().execute();
    console.log('    Cleared questions');
  }
}
