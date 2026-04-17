import { describe, expect, it, vi } from 'vitest';

import { withdrawalRequestsApi } from './withdrawal-requests';

const { mockApiManager } = vi.hoisted(() => ({
  mockApiManager: { get: vi.fn(), post: vi.fn() },
}));

vi.mock('@/core/api/apiManager', () => ({
  apiManager: mockApiManager,
}));

describe('withdrawalRequestsApi', () => {
  it('getAll', () => {
    withdrawalRequestsApi.getAll({ page: 1 } as never);
    expect(mockApiManager.get).toHaveBeenCalledWith('/v1/withdraw-requests', {
      params: { page: 1 },
    });
  });

  it('getById', () => {
    withdrawalRequestsApi.getById('wr1');
    expect(mockApiManager.get).toHaveBeenCalledWith('/v1/withdraw-requests/wr1');
  });

  it('submit', () => {
    withdrawalRequestsApi.submit('wr1');
    expect(mockApiManager.post).toHaveBeenCalledWith('/v1/withdraw-requests/wr1/submit');
  });

  it('approve', () => {
    withdrawalRequestsApi.approve('wr1', { notes: 'ok' } as never);
    expect(mockApiManager.post).toHaveBeenCalledWith('/v1/withdraw-requests/wr1/approve', {
      notes: 'ok',
    });
  });

  it('reject', () => {
    withdrawalRequestsApi.reject('wr1', { rejectionReason: 'no' });
    expect(mockApiManager.post).toHaveBeenCalledWith('/v1/withdraw-requests/wr1/reject', {
      rejectionReason: 'no',
    });
  });

  it('process', () => {
    withdrawalRequestsApi.process('wr1');
    expect(mockApiManager.post).toHaveBeenCalledWith('/v1/withdraw-requests/wr1/process');
  });

  it('cancel', () => {
    withdrawalRequestsApi.cancel('wr1');
    expect(mockApiManager.post).toHaveBeenCalledWith('/v1/withdraw-requests/wr1/cancel');
  });
});
