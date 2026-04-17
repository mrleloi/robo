import { apiManager } from '../../../core/api/apiManager';
import type {
  PaginatedQuestionnaireResponse,
  Question,
  Questionnaire,
  QuestionnaireListParams,
  QuestionnaireSubmission,
} from '../types/questionnaire.types';

const BASE_URL = '/v1/questionnaires';

export const questionnairesApi = {
  getAll: (params?: QuestionnaireListParams) =>
    apiManager.get<PaginatedQuestionnaireResponse>(BASE_URL, { params }),

  getById: (id: string) => apiManager.get<Questionnaire>(`${BASE_URL}/${id}`),

  getQuestions: (questionGoal: string) =>
    apiManager.get<Question[]>(`${BASE_URL}/${questionGoal}/questions`),

  getSubmissions: (questionGoal: string, params?: { page?: number; limit?: number }) =>
    apiManager.get<QuestionnaireSubmission[]>(`${BASE_URL}/${questionGoal}/submissions`, {
      params,
    }),
};
