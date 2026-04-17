export const QUESTIONNAIRE_GOALS = {
  RISK_PROFILE: 'RISK_PROFILE',
  KYC: 'KYC',
} as const;

export type QuestionnaireGoal = (typeof QUESTIONNAIRE_GOALS)[keyof typeof QUESTIONNAIRE_GOALS];

export interface AnswerOption {
  label: string;
  value: string;
  displayValue?: string;
  score?: number;
}

export interface Question {
  id: string;
  name: string;
  displayName: string;
  description?: string | null;
  page: string;
  sequence: number;
  questionNum?: string | null;
  questionDetail: string;
  answerType: string;
  answerOptions?: AnswerOption[] | null;
}

export interface SubmissionAnswer {
  questionId: string;
  questionName?: string;
  answer: string;
}

export interface RiskProfileDto {
  type: string;
  name: string;
  score: number;
  isOverridden: boolean;
  description: string;
}

export interface PortfolioSummary {
  id: string;
  name?: string;
  riskLevel: string;
  status: string;
  isPrimary: boolean;
}

export interface PortfolioRequestSummary {
  id: string;
  status: string;
  requestType: string;
}
export interface SubmissionResponse {
  id: string;
  userId: string;
  questionGoal: string;
  answerDate: Date | string;
  riskProfile?: RiskProfileDto | null;
  answers?: SubmissionAnswer[];
  portfolio?: PortfolioSummary;
  portfolioRequest?: PortfolioRequestSummary;
  createdAt: Date | string;
}

export interface SubmitQuestionnaireRequest {
  answers: {
    questionId: string;
    answer: string;
  }[];
}

export interface GetQuestionsResponse {
  questions: Question[];
}

export interface GetSubmissionsResponse {
  submissions: SubmissionResponse[];
}

export interface RiskProfile {
  id: string;
  userId: string;
  type: string;
  status: string;
  totalScore?: number;
  createdAt: string;
  updatedAt?: string;
  answers?: SubmissionAnswer[];
}
