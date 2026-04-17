import { Inject, Injectable } from '@nestjs/common';
import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import { GetQuestionsQuery } from './get-questions.query';
import { QuestionEntity } from '@persistence/entities/questionnaire/question.entity';
import { QuestionRepositoryPort } from '../../ports/question-repository.port';
import { QUESTION_REPOSITORY } from '@shared/constants/injection-tokens';

@Injectable()
@QueryHandler(GetQuestionsQuery)
export class GetQuestionsHandler
  implements IQueryHandler<GetQuestionsQuery, QuestionEntity[]>
{
  constructor(
    @Inject(QUESTION_REPOSITORY)
    private readonly questionRepository: QuestionRepositoryPort,
  ) {}

  async execute(query: GetQuestionsQuery): Promise<QuestionEntity[]> {
    // Get main questions (those without parents)
    // Use page filter if provided, otherwise use questionGoal to map to page
    const pageFilter = query.page ?? this.mapGoalToPage(query.questionGoal);
    const questions =
      await this.questionRepository.findMainQuestions(pageFilter);

    // Sort by sequence
    const sortedQuestions = [...questions];
    sortedQuestions.sort((a, b) => (a.sequence ?? 0) - (b.sequence ?? 0));
    return sortedQuestions;
  }

  /**
   * Maps questionGoal to page field value
   * For now RISK_PROFILE maps to PROFILE page
   */
  private mapGoalToPage(questionGoal: string): string | undefined {
    const goalToPageMap: Record<string, string> = {
      RISK_PROFILE: 'PROFILE',
      KYC: 'KYC',
    };
    return goalToPageMap[questionGoal];
  }
}
