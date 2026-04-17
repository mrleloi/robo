import { describe, expect, it, vi } from 'vitest';

import { clientsApi } from './clients';

const { mockApiManager } = vi.hoisted(() => ({
  mockApiManager: {
    get: vi.fn(),
    post: vi.fn(),
    patch: vi.fn(),
    delete: vi.fn(),
  },
}));

vi.mock('@/core/api/apiManager', () => ({
  apiManager: mockApiManager,
}));

describe('clientsApi', () => {
  it('getAll', () => {
    clientsApi.getAll({ page: 1 } as never);
    expect(mockApiManager.get).toHaveBeenCalledWith('/v1/clients', { params: { page: 1 } });
  });

  it('getById', () => {
    clientsApi.getById('c1');
    expect(mockApiManager.get).toHaveBeenCalledWith('/v1/clients/c1');
  });

  it('create', () => {
    const data = { name: 'New' } as never;
    clientsApi.create(data);
    expect(mockApiManager.post).toHaveBeenCalledWith('/v1/clients', data);
  });

  it('update', () => {
    const data = { name: 'Updated' } as never;
    clientsApi.update('c1', data);
    expect(mockApiManager.patch).toHaveBeenCalledWith('/v1/clients/c1', data);
  });

  it('delete', () => {
    clientsApi.delete('c1');
    expect(mockApiManager.delete).toHaveBeenCalledWith('/v1/clients/c1');
  });
});
