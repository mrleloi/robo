import { apiManager } from '@/managers/apiManager';
import { withApiLog } from '@/utils/apiLogger';

import {
  QUESTIONNAIRE_GOALS,
  type Question,
  type QuestionnaireGoal,
  type SubmissionResponse,
  type SubmitQuestionnaireRequest,
} from '@/types/riskProfile';

export const getQuestions = async (
  questionGoal: QuestionnaireGoal = QUESTIONNAIRE_GOALS.RISK_PROFILE,
): Promise<Question[]> =>
  withApiLog('Get questions', () =>
    apiManager.get<Question[]>(`/v1/questionnaires/${questionGoal}/questions`),
  );

export const submitQuestionnaire = async (
  questionGoal: QuestionnaireGoal,
  answers: SubmitQuestionnaireRequest['answers'],
): Promise<SubmissionResponse> =>
  withApiLog('Submit questionnaire', () =>
    apiManager.post<SubmissionResponse>(`/v1/questionnaires/${questionGoal}/submissions`, {
      answers,
    }),
  );

export const getMySubmissions = async (
  questionGoal: QuestionnaireGoal = QUESTIONNAIRE_GOALS.RISK_PROFILE,
  page: number = 1,
  limit: number = 10,
): Promise<SubmissionResponse[]> =>
  withApiLog('Get my submissions', () =>
    apiManager.get<SubmissionResponse[]>(`/v1/questionnaires/${questionGoal}/submissions`, {
      params: { page, limit },
    }),
  );

export const getSubmissionById = async (
  questionGoal: QuestionnaireGoal,
  submissionId: string,
): Promise<SubmissionResponse> =>
  withApiLog('Get submission by ID', () =>
    apiManager.get<SubmissionResponse>(
      `/v1/questionnaires/${questionGoal}/submissions/${submissionId}`,
    ),
  );
