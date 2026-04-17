import {
  InvestmentPurpose,
  GoalWithdrawalMethod,
} from '@persistence/entities/enums/goal.enum';

export interface SubmitAnswerInput {
  questionId: string;
  answer: string;
}

/**
 * Goal setup data from the form (FR-2.x)
 */
export interface GoalSetupInput {
  /** Goal name (e.g., "Retirement 2045") */
  name: string;

  /** Investment purpose (education, retirement, build_wealth, retirement_income) */
  investmentPurpose: InvestmentPurpose;

  /** Target amount in dollars */
  targetAmount: number;

  /** Target year to reach the goal */
  targetYear: number;

  /** Initial top-up amount (optional) */
  topUpAmount?: number;

  /** Annual contribution amount (optional) */
  annualContribution?: number;

  /** Year until which contributions will be made (optional) */
  contributionUntilYear?: number;

  /** How the goal will be withdrawn: lump_sum or period */
  withdrawalMethod: GoalWithdrawalMethod;

  /** Number of years for periodic withdrawal (required if withdrawalMethod = period) */
  withdrawalPeriodYears?: number;
}

export class SubmitQuestionnaireCommand {
  constructor(
    public readonly userId: string,
    public readonly questionGoal: string,
    public readonly answers: SubmitAnswerInput[],
    /** Goal setup data - required for RISK_PROFILE questionnaire */
    public readonly goalSetup?: GoalSetupInput,
  ) {}
}
