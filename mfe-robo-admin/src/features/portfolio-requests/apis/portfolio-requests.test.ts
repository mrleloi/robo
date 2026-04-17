import { describe, expect, it, vi } from 'vitest';

import { portfolioRequestsApi } from './portfolio-requests';

const { mockApiManager } = vi.hoisted(() => ({
  mockApiManager: { get: vi.fn(), post: vi.fn() },
}));

vi.mock('@/core/api/apiManager', () => ({
  apiManager: mockApiManager,
}));

describe('portfolioRequestsApi', () => {
  it('getAll', () => {
    portfolioRequestsApi.getAll({ page: 1 } as never);
    expect(mockApiManager.get).toHaveBeenCalledWith('/v1/portfolio-requests', {
      params: { page: 1 },
    });
  });

  it('getById', () => {
    portfolioRequestsApi.getById('pr1');
    expect(mockApiManager.get).toHaveBeenCalledWith('/v1/portfolio-requests/pr1');
  });

  it('approve', () => {
    portfolioRequestsApi.approve('pr1', { notes: 'ok' } as never);
    expect(mockApiManager.post).toHaveBeenCalledWith('/v1/portfolio-requests/pr1/approve', {
      notes: 'ok',
    });
  });

  it('reject', () => {
    const data = { rejectionReason: 'no' };
    portfolioRequestsApi.reject('pr1', data);
    expect(mockApiManager.post).toHaveBeenCalledWith('/v1/portfolio-requests/pr1/reject', data);
  });

  it('confirm', () => {
    portfolioRequestsApi.confirm('pr1');
    expect(mockApiManager.post).toHaveBeenCalledWith('/v1/portfolio-requests/pr1/confirm');
  });

  it('cancel', () => {
    portfolioRequestsApi.cancel('pr1');
    expect(mockApiManager.post).toHaveBeenCalledWith('/v1/portfolio-requests/pr1/cancel');
  });
});
