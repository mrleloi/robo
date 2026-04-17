import { Inject, Injectable } from '@nestjs/common';
import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import { GetSubmissionByIdQuery } from './get-submission-by-id.query';
import { QuestionSubmissionEntity } from '@persistence/entities/questionnaire/question-submission.entity';
import { SubmissionRepositoryPort } from '../../ports/submission-repository.port';
import { SUBMISSION_REPOSITORY } from '@shared/constants/injection-tokens';
import {
  SubmissionNotFoundError,
  UnauthorizedSubmissionAccessError,
} from '@core/domain/questionnaire/errors';
import { RoleRepository } from '@persistence/repositories';
import type { UserType } from '@persistence/entities/authorization/role.entity';

// UserTypes that can view any submission (non-client users)
const STAFF_USER_TYPES: UserType[] = ['agent', 'admin'];

@Injectable()
@QueryHandler(GetSubmissionByIdQuery)
export class GetSubmissionByIdHandler
  implements IQueryHandler<GetSubmissionByIdQuery, QuestionSubmissionEntity>
{
  constructor(
    @Inject(SUBMISSION_REPOSITORY)
    private readonly submissionRepository: SubmissionRepositoryPort,
    private readonly roleRepository: RoleRepository,
  ) {}

  async execute(
    query: GetSubmissionByIdQuery,
  ): Promise<QuestionSubmissionEntity> {
    const submission = await this.submissionRepository.findByIdWithAnswers(
      query.submissionId,
    );

    if (!submission) {
      throw new SubmissionNotFoundError(query.submissionId);
    }

    // Check authorization
    const isOwner = submission.userId === query.requestingUserId;

    // Look up the user's role to get userType
    let isStaff = false;
    if (query.requestingUserRole) {
      const role = await this.roleRepository.findById(query.requestingUserRole);
      if (role) {
        isStaff = STAFF_USER_TYPES.includes(role.userType);
      }
    }

    if (!isOwner && !isStaff) {
      throw new UnauthorizedSubmissionAccessError();
    }

    return submission;
  }
}
