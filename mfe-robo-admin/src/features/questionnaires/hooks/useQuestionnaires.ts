import { useQuery } from '@tanstack/react-query';

import { questionnairesApi } from '../apis/questionnaires';
import type { QuestionnaireListParams } from '../types/questionnaire.types';

export const questionnaireKeys = {
  all: ['questionnaires'] as const,
  lists: () => [...questionnaireKeys.all, 'list'] as const,
  list: (params: unknown) => [...questionnaireKeys.lists(), params] as const,
  details: () => [...questionnaireKeys.all, 'detail'] as const,
  detail: (id: string) => [...questionnaireKeys.details(), id] as const,
  questions: (questionGoal: string) =>
    [...questionnaireKeys.detail(questionGoal), 'questions'] as const,
  submissions: (questionGoal: string) =>
    [...questionnaireKeys.detail(questionGoal), 'submissions'] as const,
};

export function useQuestionnaires(params?: QuestionnaireListParams) {
  return useQuery({
    queryKey: questionnaireKeys.list(params),
    queryFn: () => questionnairesApi.getAll(params),
  });
}

export function useQuestionnaire(id: string) {
  return useQuery({
    queryKey: questionnaireKeys.detail(id),
    queryFn: () => questionnairesApi.getById(id),
    enabled: !!id,
  });
}

export function useQuestionnaireQuestions(questionGoal: string) {
  return useQuery({
    queryKey: questionnaireKeys.questions(questionGoal),
    queryFn: () => questionnairesApi.getQuestions(questionGoal),
    enabled: !!questionGoal,
  });
}

export function useQuestionnaireSubmissions(
  questionGoal: string,
  params?: { page?: number; limit?: number },
) {
  return useQuery({
    queryKey: questionnaireKeys.submissions(questionGoal),
    queryFn: () => questionnairesApi.getSubmissions(questionGoal, params),
    enabled: !!questionGoal,
  });
}
