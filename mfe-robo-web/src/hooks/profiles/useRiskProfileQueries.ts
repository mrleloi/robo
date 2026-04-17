import {
  getMySubmissions,
  getQuestions,
  getSubmissionById,
  submitQuestionnaire,
} from '@/apis/riskProfile';
import { useClientStore } from '@/store/useClientStore';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import {
  QUESTIONNAIRE_GOALS,
  type QuestionnaireGoal,
  type SubmitQuestionnaireRequest,
} from '@/types/riskProfile';

import { portfolioKeys } from './usePortfolioQueries';

/** Returns the effective userId for scoping query keys (null for non-TR). */
function useEffectiveUserId(): string | null {
  return useClientStore((s) => s.selectedClient?.userId ?? null);
}

export const questionnaireKeys = {
  all: ['questionnaires'] as const,
  questions: (goal: QuestionnaireGoal) => [...questionnaireKeys.all, 'questions', goal] as const,
  submissions: (goal: QuestionnaireGoal, userId: string | null) =>
    [...questionnaireKeys.all, 'submissions', goal, { userId }] as const,
  submission: (goal: QuestionnaireGoal, id: string, userId: string | null) =>
    [...questionnaireKeys.all, 'submissions', goal, id, { userId }] as const,
};

export function useQuestions(questionGoal: QuestionnaireGoal = QUESTIONNAIRE_GOALS.RISK_PROFILE) {
  return useQuery({
    queryKey: questionnaireKeys.questions(questionGoal),
    queryFn: () => getQuestions(questionGoal),
    staleTime: 5 * 60 * 1000, // Cache for 5 minutes
  });
}

export function useMySubmissions(
  questionGoal: QuestionnaireGoal = QUESTIONNAIRE_GOALS.RISK_PROFILE,
  page: number = 1,
  limit: number = 10,
) {
  const userId = useEffectiveUserId();
  return useQuery({
    queryKey: [...questionnaireKeys.submissions(questionGoal, userId), page, limit],
    queryFn: () => getMySubmissions(questionGoal, page, limit),
  });
}

export function useSubmission(questionGoal: QuestionnaireGoal, submissionId: string | null) {
  const userId = useEffectiveUserId();
  return useQuery({
    queryKey: questionnaireKeys.submission(questionGoal, submissionId ?? '', userId),
    queryFn: () => getSubmissionById(questionGoal, submissionId!),
    enabled: !!submissionId,
  });
}

export function useSubmitQuestionnaire() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      questionGoal,
      answers,
    }: {
      questionGoal: QuestionnaireGoal;
      answers: SubmitQuestionnaireRequest['answers'];
    }) => submitQuestionnaire(questionGoal, answers),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: questionnaireKeys.all,
      });
      queryClient.invalidateQueries({
        queryKey: portfolioKeys.all,
      });
    },
  });
}
