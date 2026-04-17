import { describe, expect, it, vi } from 'vitest';

import { questionnairesApi } from './questionnaires';

const { mockApiManager } = vi.hoisted(() => ({
  mockApiManager: { get: vi.fn() },
}));

vi.mock('@/core/api/apiManager', () => ({
  apiManager: mockApiManager,
}));

describe('questionnairesApi', () => {
  it('getAll', () => {
    questionnairesApi.getAll({ page: 1 } as never);
    expect(mockApiManager.get).toHaveBeenCalledWith('/v1/questionnaires', { params: { page: 1 } });
  });

  it('getById', () => {
    questionnairesApi.getById('q1');
    expect(mockApiManager.get).toHaveBeenCalledWith('/v1/questionnaires/q1');
  });

  it('getQuestions', () => {
    questionnairesApi.getQuestions('risk');
    expect(mockApiManager.get).toHaveBeenCalledWith('/v1/questionnaires/risk/questions');
  });

  it('getSubmissions', () => {
    questionnairesApi.getSubmissions('risk', { page: 1 });
    expect(mockApiManager.get).toHaveBeenCalledWith('/v1/questionnaires/risk/submissions', {
      params: { page: 1 },
    });
  });
});
