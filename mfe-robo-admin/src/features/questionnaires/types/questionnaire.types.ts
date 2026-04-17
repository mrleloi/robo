export interface AnswerOption {
  label: string;
  value: string;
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

export interface RiskProfileInfo {
  type: string;
  name: string;
  score: number;
  isOverridden: boolean;
  description: string;
}

export interface SubmissionAnswer {
  questionId: string;
  questionName?: string;
  answer: string;
}

export interface QuestionnaireSubmission {
  id: string;
  userId: string;
  questionGoal: string;
  answerDate: string;
  riskProfile?: RiskProfileInfo | null;
  answers?: SubmissionAnswer[];
  createdAt: string;
}

export interface Questionnaire {
  id: string;
  name: string;
  displayName: string;
  description?: string | null;
  questionCount: number;
  createdAt: string;
  updatedAt?: string;
}

export interface PaginatedQuestionnaireResponse {
  data: Questionnaire[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface QuestionnaireListParams {
  page?: number;
  limit?: number;
  search?: string;
  orderBy?: string;
  order?: 'ASC' | 'DESC';
}
