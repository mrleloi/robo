import type { ReactNode } from 'react';

import { createTestQueryClient } from '@/test/utils/render';
import { QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import {
  questionnaireKeys,
  useQuestionnaire,
  useQuestionnaireQuestions,
  useQuestionnaires,
  useQuestionnaireSubmissions,
} from './useQuestionnaires';

const { mockApi } = vi.hoisted(() => ({
  mockApi: {
    getAll: vi.fn().mockResolvedValue({ data: [], total: 0 }),
    getById: vi.fn().mockResolvedValue({}),
    getQuestions: vi.fn().mockResolvedValue([]),
    getSubmissions: vi.fn().mockResolvedValue([]),
  },
}));

vi.mock('../apis/questionnaires', () => ({ questionnairesApi: mockApi }));

function wrapper({ children }: { children: ReactNode }) {
  return <QueryClientProvider client={createTestQueryClient()}>{children}</QueryClientProvider>;
}

describe('questionnaireKeys', () => {
  it('generates keys', () => {
    expect(questionnaireKeys.all).toEqual(['questionnaires']);
    expect(questionnaireKeys.detail('1')).toEqual(['questionnaires', 'detail', '1']);
    expect(questionnaireKeys.questions('risk')).toEqual([
      'questionnaires',
      'detail',
      'risk',
      'questions',
    ]);
    expect(questionnaireKeys.submissions('risk')).toEqual([
      'questionnaires',
      'detail',
      'risk',
      'submissions',
    ]);
  });
});

describe('useQuestionnaires', () => {
  it('fetches list', async () => {
    const { result } = renderHook(() => useQuestionnaires(), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
  });
});

describe('useQuestionnaire', () => {
  it('fetches by id', async () => {
    const { result } = renderHook(() => useQuestionnaire('1'), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
  });
});

describe('useQuestionnaireQuestions', () => {
  it('fetches questions', async () => {
    const { result } = renderHook(() => useQuestionnaireQuestions('risk'), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
  });
});

describe('useQuestionnaireSubmissions', () => {
  it('fetches submissions', async () => {
    const { result } = renderHook(() => useQuestionnaireSubmissions('risk'), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
  });
});
