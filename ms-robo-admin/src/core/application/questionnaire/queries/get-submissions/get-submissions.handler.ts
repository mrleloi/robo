import { Inject, Injectable } from '@nestjs/common';
import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import { GetSubmissionsQuery } from './get-submissions.query';
import { QuestionSubmissionEntity } from '@persistence/entities/questionnaire/question-submission.entity';
import { SubmissionRepositoryPort } from '../../ports/submission-repository.port';
import { SUBMISSION_REPOSITORY } from '@shared/constants/injection-tokens';

@Injectable()
@QueryHandler(GetSubmissionsQuery)
export class GetSubmissionsHandler
  implements IQueryHandler<GetSubmissionsQuery, QuestionSubmissionEntity[]>
{
  constructor(
    @Inject(SUBMISSION_REPOSITORY)
    private readonly submissionRepository: SubmissionRepositoryPort,
  ) {}

  async execute(
    query: GetSubmissionsQuery,
  ): Promise<QuestionSubmissionEntity[]> {
    return this.submissionRepository.findByUserAndGoal(
      query.userId,
      query.questionGoal,
    );
  }
}
