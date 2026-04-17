import { describe, expect, it, vi } from 'vitest';

import { accountGroupsApi } from './account-groups';

const { mockApiManager } = vi.hoisted(() => ({
  mockApiManager: { get: vi.fn(), post: vi.fn(), patch: vi.fn(), delete: vi.fn() },
}));

vi.mock('@/core/api/apiManager', () => ({
  apiManager: mockApiManager,
}));

describe('accountGroupsApi', () => {
  it('getAll', () => {
    accountGroupsApi.getAll({ page: 1 } as never);
    expect(mockApiManager.get).toHaveBeenCalledWith('/v1/account-groups', { params: { page: 1 } });
  });

  it('getById', () => {
    accountGroupsApi.getById('ag1');
    expect(mockApiManager.get).toHaveBeenCalledWith('/v1/account-groups/ag1');
  });

  it('create', () => {
    const data = { name: 'Group' } as never;
    accountGroupsApi.create(data);
    expect(mockApiManager.post).toHaveBeenCalledWith('/v1/account-groups', data);
  });

  it('update', () => {
    const data = { name: 'Updated' } as never;
    accountGroupsApi.update('ag1', data);
    expect(mockApiManager.patch).toHaveBeenCalledWith('/v1/account-groups/ag1', data);
  });

  it('delete', () => {
    accountGroupsApi.delete('ag1');
    expect(mockApiManager.delete).toHaveBeenCalledWith('/v1/account-groups/ag1');
  });

  it('getMembers', () => {
    accountGroupsApi.getMembers('ag1');
    expect(mockApiManager.get).toHaveBeenCalledWith('/v1/account-groups/ag1/accounts');
  });
});
