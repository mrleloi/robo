import { describe, expect, it, vi } from 'vitest';

import { userPortfoliosApi } from './user-portfolios';

const { mockApiManager, mockGetInstance } = vi.hoisted(() => {
  const mockGetInstance = { get: vi.fn() };
  return {
    mockApiManager: {
      get: vi.fn(),
      post: vi.fn(),
      patch: vi.fn(),
      delete: vi.fn(),
      getInstance: vi.fn(() => mockGetInstance),
    },
    mockGetInstance,
  };
});

vi.mock('@/core/api/apiManager', () => ({
  apiManager: mockApiManager,
}));

describe('userPortfoliosApi', () => {
  it('getAll', () => {
    userPortfoliosApi.getAll({ page: 1 } as never);
    expect(mockApiManager.get).toHaveBeenCalledWith('/v1/portfolios', { params: { page: 1 } });
  });

  it('getById', () => {
    userPortfoliosApi.getById('up1');
    expect(mockApiManager.get).toHaveBeenCalledWith('/v1/portfolios/up1');
  });

  it('update', () => {
    const data = { riskLevel: 'low' } as never;
    userPortfoliosApi.update('up1', data);
    expect(mockApiManager.patch).toHaveBeenCalledWith('/v1/portfolios/up1', data);
  });

  it('delete', () => {
    userPortfoliosApi.delete('up1');
    expect(mockApiManager.delete).toHaveBeenCalledWith('/v1/portfolios/up1');
  });

  it('activateBulk', async () => {
    mockApiManager.patch.mockResolvedValue({});
    await userPortfoliosApi.activateBulk(['up1', 'up2']);
    expect(mockApiManager.patch).toHaveBeenCalledWith('/v1/portfolios/up1', { status: 'active' });
    expect(mockApiManager.patch).toHaveBeenCalledWith('/v1/portfolios/up2', { status: 'active' });
  });

  it('createChangeRequest', () => {
    const data = {
      targetUserId: 'u1',
      accountId: 'a1',
      portfolioId: 'p1',
      suggestedRiskLevel: 'medium',
      reason: 'test',
      answers: [],
    };
    userPortfoliosApi.createChangeRequest(data);
    expect(mockApiManager.post).toHaveBeenCalledWith('/v1/portfolio-requests', data);
  });

  describe('exportAll', () => {
    it('calls getInstance().get with correct path and responseType blob', async () => {
      const fakeResponse = { data: new Blob(), status: 200, headers: {} };
      mockGetInstance.get.mockResolvedValue(fakeResponse);

      const result = await userPortfoliosApi.exportAll();

      expect(mockApiManager.getInstance).toHaveBeenCalled();
      expect(mockGetInstance.get).toHaveBeenCalledWith('/v1/portfolios/export', {
        responseType: 'blob',
      });
      expect(result.status).toBe(200);
    });

    it('rejects when server returns 403', async () => {
      const error = Object.assign(new Error('Forbidden'), { response: { status: 403 } });
      mockGetInstance.get.mockRejectedValue(error);

      await expect(userPortfoliosApi.exportAll()).rejects.toThrow('Forbidden');
    });
  });
});
