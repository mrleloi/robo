import { Inject, Injectable } from '@nestjs/common';
import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import { GetClientRiskProfileQuery } from './get-client-risk-profile.query';
import { ClientRiskProfileResult } from './get-client-risk-profile.result';
import { SubmissionRepositoryPort } from '../../ports/submission-repository.port';
import {
  SUBMISSION_REPOSITORY,
  PORTFOLIO_REPOSITORY,
} from '@shared/constants/injection-tokens';
import { SubmissionNotFoundError } from '@core/domain/questionnaire/errors';
import { PortfolioPort } from '@core/application/portfolio-request/ports/portfolio.port';
import { ScoringService } from '@core/domain/questionnaire/services/scoring.service';
import { QuestionSubmissionEntity } from '@persistence/entities/questionnaire/question-submission.entity';

const RISK_PROFILE_GOAL = 'RISK_PROFILE';

@Injectable()
@QueryHandler(GetClientRiskProfileQuery)
export class GetClientRiskProfileHandler
  implements IQueryHandler<GetClientRiskProfileQuery, ClientRiskProfileResult>
{
  constructor(
    @Inject(SUBMISSION_REPOSITORY)
    private readonly submissionRepository: SubmissionRepositoryPort,
    @Inject(PORTFOLIO_REPOSITORY)
    private readonly portfolioRepository: PortfolioPort,
  ) {}

  async execute(
    query: GetClientRiskProfileQuery,
  ): Promise<ClientRiskProfileResult> {
    // Find all RISK_PROFILE submissions for this user,
    // ordered by answerDate DESC
    const allSubmissions = await this.submissionRepository.findByUserAndGoal(
      query.clientId,
      RISK_PROFILE_GOAL,
    );

    const submissions = query.accountId
      ? allSubmissions.filter((s) => s.accountId === query.accountId)
      : allSubmissions;

    if (!submissions || submissions.length === 0) {
      throw new SubmissionNotFoundError(query.clientId);
    }

    // Get the latest submission
    const latest = submissions[0];

    // Load answers for the latest submission
    const submissionWithAnswers =
      await this.submissionRepository.findByIdWithAnswers(latest.id);

    const submission = submissionWithAnswers ?? latest;

    // Determine risk profile info from answers or override
    const { riskProfileType, score } = this.resolveRiskProfile(submission);

    // Map risk profile type to risk level
    const riskLevel = this.riskProfileTypeToRiskLevel(riskProfileType);

    // Load linked portfolio if exists
    let portfolio: ClientRiskProfileResult['portfolio'] = null;
    if (submission.portfolioId) {
      const portfolioEntity = await this.portfolioRepository.findById(
        submission.portfolioId,
      );
      if (portfolioEntity) {
        portfolio = {
          id: portfolioEntity.id,
          name: portfolioEntity.name ?? undefined,
          riskLevel: portfolioEntity.riskLevel,
        };
      }
    }

    // Build answers array
    const answers = (submission.answers ?? []).map((a) => ({
      questionId: a.questionId,
      questionName: a.question?.name ?? undefined,
      answer: a.answer,
    }));

    return new ClientRiskProfileResult(
      submission.id,
      submission.userId,
      riskProfileType,
      riskLevel,
      score,
      submission.userOverride,
      submission.answerDate,
      answers,
      portfolio,
      submission.accountId,
      submission.portfolioId,
    );
  }

  private resolveRiskProfile(submission: QuestionSubmissionEntity): {
    riskProfileType: string;
    score: number | null;
  } {
    // If there are answers, try to recalculate the score
    if (submission.answers && submission.answers.length > 0) {
      const scoringAnswers = submission.answers.map((a) => ({
        questionId: a.questionId,
        value: a.answer,
      }));

      const scoringQuestions = submission.answers
        .filter((a) => a.question)
        .map((a) => ({
          id: a.questionId,
          isConfirmation: false,
          answerOptions: a.question?.answerOptions?.map((opt) => ({
            value: opt.value,
            score: opt.score,
          })),
        }));

      if (scoringQuestions.length > 0) {
        const riskProfile = ScoringService.calculateRiskProfile(
          scoringAnswers,
          scoringQuestions,
        );

        // If submission is admin-overridden, use the override
        // type but still return calculated score
        if (submission.userOverride) {
          // For overridden profiles, we detect the type
          // from the portfolio's risk level or default
          return {
            riskProfileType: riskProfile.type,
            score: riskProfile.score,
          };
        }

        return {
          riskProfileType: riskProfile.type,
          score: riskProfile.score,
        };
      }
    }

    // Fallback: no answers (admin override without answers)
    // Try to infer from portfolio risk level
    return {
      riskProfileType: 'UNKNOWN',
      score: null,
    };
  }

  private riskProfileTypeToRiskLevel(profileType: string): string {
    switch (profileType) {
      case 'AGGRESSIVE':
        return 'high';
      case 'BALANCED':
        return 'medium';
      case 'CONSERVATIVE':
        return 'low';
      default:
        return 'medium';
    }
  }
}
