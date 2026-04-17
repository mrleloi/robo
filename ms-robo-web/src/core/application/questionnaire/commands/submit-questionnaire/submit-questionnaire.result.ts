import { QuestionSubmissionEntity } from '@persistence/entities/questionnaire/question-submission.entity';
import { RiskProfile } from '@core/domain/questionnaire/value-objects/risk-profile.vo';
import { PortfolioEntity } from '@persistence/entities/portfolio/portfolio.entity';

export class SubmitQuestionnaireResult {
  constructor(
    public readonly submission: QuestionSubmissionEntity,
    public readonly riskProfile: RiskProfile | null,
    public readonly portfolio?: PortfolioEntity,
  ) {}
}
