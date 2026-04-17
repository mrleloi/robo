import type { ReactNode } from 'react';

import * as riskProfileApi from '@/apis/riskProfile';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { QUESTIONNAIRE_GOALS } from '@/types/riskProfile';

import {
  useMySubmissions,
  useQuestions,
  useSubmission,
  useSubmitQuestionnaire,
} from './useRiskProfileQueries';

vi.mock('@/apis/riskProfile');

function createWrapper() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  function Wrapper({ children }: { children: ReactNode }) {
    return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
  }
  return Wrapper;
}

describe('useQuestions', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should fetch questions with default goal', async () => {
    const mockQuestions = [
      {
        id: 'q1',
        name: 'q1',
        displayName: 'Q1',
        questionDetail: 'Detail',
        answerType: 'SINGLE_CHOICE',
        page: '1',
        sequence: 1,
      },
    ];
    vi.mocked(riskProfileApi.getQuestions).mockResolvedValue(mockQuestions);

    const { result } = renderHook(() => useQuestions(), { wrapper: createWrapper() });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(riskProfileApi.getQuestions).toHaveBeenCalledWith(QUESTIONNAIRE_GOALS.RISK_PROFILE);
    expect(result.current.data).toEqual(mockQuestions);
  });
});

describe('useMySubmissions', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should fetch submissions', async () => {
    const mockSubmissions = [
      { id: 'sub1', userId: '1', questionGoal: 'RISK_PROFILE', answerDate: '', createdAt: '' },
    ];
    vi.mocked(riskProfileApi.getMySubmissions).mockResolvedValue(mockSubmissions);

    const { result } = renderHook(() => useMySubmissions(), { wrapper: createWrapper() });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(riskProfileApi.getMySubmissions).toHaveBeenCalledWith(
      QUESTIONNAIRE_GOALS.RISK_PROFILE,
      1,
      10,
    );
  });
});

describe('useSubmission', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should fetch single submission', async () => {
    const mockSubmission = {
      id: 'sub1',
      userId: '1',
      questionGoal: 'RISK_PROFILE',
      answerDate: '',
      createdAt: '',
    };
    vi.mocked(riskProfileApi.getSubmissionById).mockResolvedValue(mockSubmission);

    const { result } = renderHook(() => useSubmission(QUESTIONNAIRE_GOALS.RISK_PROFILE, 'sub1'), {
      wrapper: createWrapper(),
    });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(riskProfileApi.getSubmissionById).toHaveBeenCalledWith(
      QUESTIONNAIRE_GOALS.RISK_PROFILE,
      'sub1',
    );
  });

  it('should not fetch when submissionId is null', () => {
    const { result } = renderHook(() => useSubmission(QUESTIONNAIRE_GOALS.RISK_PROFILE, null), {
      wrapper: createWrapper(),
    });

    expect(result.current.fetchStatus).toBe('idle');
  });
});

describe('useSubmitQuestionnaire', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should submit questionnaire', async () => {
    const mockResponse = {
      id: 'sub1',
      userId: '1',
      questionGoal: 'RISK_PROFILE',
      answerDate: '',
      createdAt: '',
    };
    vi.mocked(riskProfileApi.submitQuestionnaire).mockResolvedValue(mockResponse);

    const { result } = renderHook(() => useSubmitQuestionnaire(), { wrapper: createWrapper() });

    await act(async () => {
      result.current.mutate({
        questionGoal: QUESTIONNAIRE_GOALS.RISK_PROFILE,
        answers: [{ questionId: 'q1', answer: 'medium' }],
      });
    });

    await waitFor(() => expect(result.current.isSuccess).toBe(true));

    expect(riskProfileApi.submitQuestionnaire).toHaveBeenCalledWith(
      QUESTIONNAIRE_GOALS.RISK_PROFILE,
      [{ questionId: 'q1', answer: 'medium' }],
    );
  });
});
