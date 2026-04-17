import { Inject, Injectable } from '@nestjs/common';
import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import { GetAllSubmissionsQuery } from './get-all-submissions.query';
import { QuestionSubmissionEntity } from '@persistence/entities/questionnaire/question-submission.entity';
import { SubmissionRepositoryPort } from '../../ports/submission-repository.port';
import { SUBMISSION_REPOSITORY } from '@shared/constants/injection-tokens';

@Injectable()
@QueryHandler(GetAllSubmissionsQuery)
export class GetAllSubmissionsHandler
  implements IQueryHandler<GetAllSubmissionsQuery, QuestionSubmissionEntity[]>
{
  constructor(
    @Inject(SUBMISSION_REPOSITORY)
    private readonly submissionRepository: SubmissionRepositoryPort,
  ) {}

  async execute(
    query: GetAllSubmissionsQuery,
  ): Promise<QuestionSubmissionEntity[]> {
    return this.submissionRepository.findAll({
      questionGoal: query.questionGoal,
      userId: query.filterUserId,
      paginationOptions: query.paginationOptions,
    });
  }
}
