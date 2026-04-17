import { describe, expect, it, vi } from 'vitest';

import { holdingsApi } from './holdings';

const { mockApiManager } = vi.hoisted(() => ({
  mockApiManager: { get: vi.fn() },
}));

vi.mock('@/core/api/apiManager', () => ({
  apiManager: mockApiManager,
}));

describe('holdingsApi', () => {
  it('getAll', () => {
    holdingsApi.getAll({ page: 1 } as never);
    expect(mockApiManager.get).toHaveBeenCalledWith('/v1/admin/holdings', { params: { page: 1 } });
  });

  it('getByAccountId', () => {
    holdingsApi.getByAccountId('acc1');
    expect(mockApiManager.get).toHaveBeenCalledWith('/v1/admin/holdings/account/acc1');
  });

  it('getAccountBalance', () => {
    holdingsApi.getAccountBalance('acc1');
    expect(mockApiManager.get).toHaveBeenCalledWith('/v1/admin/holdings/account/acc1/balance');
  });

  it('getAccountMovements', () => {
    holdingsApi.getAccountMovements('acc1', { page: 2 } as never);
    expect(mockApiManager.get).toHaveBeenCalledWith('/v1/admin/holdings/account/acc1/movements', {
      params: { page: 2 },
    });
  });
});
