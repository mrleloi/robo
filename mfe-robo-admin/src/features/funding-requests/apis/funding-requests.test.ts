import { describe, expect, it, vi } from 'vitest';

import { fundingRequestsApi } from './funding-requests';

const { mockApiManager } = vi.hoisted(() => ({
  mockApiManager: { get: vi.fn(), post: vi.fn() },
}));

vi.mock('@/core/api/apiManager', () => ({
  apiManager: mockApiManager,
}));

describe('fundingRequestsApi', () => {
  it('getAll', () => {
    fundingRequestsApi.getAll({ page: 1 } as never);
    expect(mockApiManager.get).toHaveBeenCalledWith('/v1/funding-requests', {
      params: { page: 1 },
    });
  });

  it('getById', () => {
    fundingRequestsApi.getById('f1');
    expect(mockApiManager.get).toHaveBeenCalledWith('/v1/funding-requests/f1');
  });

  it('approve', () => {
    fundingRequestsApi.approve('f1');
    expect(mockApiManager.post).toHaveBeenCalledWith('/v1/funding-requests/f1/approve');
  });

  it('reject', () => {
    const data = { rejectionReason: 'bad' };
    fundingRequestsApi.reject('f1', data);
    expect(mockApiManager.post).toHaveBeenCalledWith('/v1/funding-requests/f1/reject', data);
  });

  it('getAttachmentUrl', () => {
    fundingRequestsApi.getAttachmentUrl('f1');
    expect(mockApiManager.get).toHaveBeenCalledWith('/v1/funding-requests/f1/attachment');
  });
});
