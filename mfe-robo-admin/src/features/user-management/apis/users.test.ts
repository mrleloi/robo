import { describe, expect, it, vi } from 'vitest';

import { rolesApi, usersApi } from './users';

const { mockGet, mockPost, mockApiManager } = vi.hoisted(() => {
  const mockGet = vi.fn();
  const mockPost = vi.fn();
  return {
    mockGet,
    mockPost,
    mockApiManager: {
      get: vi.fn(),
      post: vi.fn(),
      patch: vi.fn(),
      delete: vi.fn(),
      getInstance: vi.fn(() => ({ get: mockGet, post: mockPost })),
    },
  };
});

vi.mock('@/core/api/apiManager', () => ({
  apiManager: mockApiManager,
}));

describe('usersApi', () => {
  it('getAll', () => {
    usersApi.getAll({ page: 1 } as never);
    expect(mockApiManager.get).toHaveBeenCalledWith('/v1/users', { params: { page: 1 } });
  });

  it('getById', () => {
    usersApi.getById('u1');
    expect(mockApiManager.get).toHaveBeenCalledWith('/v1/users/u1');
  });

  it('create', () => {
    const data = { username: 'test' } as never;
    usersApi.create(data);
    expect(mockApiManager.post).toHaveBeenCalledWith('/v1/users', data);
  });

  it('update', () => {
    const data = { username: 'updated' } as never;
    usersApi.update('u1', data);
    expect(mockApiManager.patch).toHaveBeenCalledWith('/v1/users/u1', data);
  });

  it('delete', () => {
    usersApi.delete('u1');
    expect(mockApiManager.delete).toHaveBeenCalledWith('/v1/users/u1');
  });

  it('getManagedClients', () => {
    usersApi.getManagedClients('u1');
    expect(mockApiManager.get).toHaveBeenCalledWith('/v1/users/u1/managed-clients');
  });

  it('getAssignableClients without search', () => {
    usersApi.getAssignableClients('u1');
    expect(mockApiManager.get).toHaveBeenCalledWith('/v1/users/u1/assignable-clients', {
      params: undefined,
    });
  });

  it('getAssignableClients with search', () => {
    usersApi.getAssignableClients('u1', 'john');
    expect(mockApiManager.get).toHaveBeenCalledWith('/v1/users/u1/assignable-clients', {
      params: { search: 'john' },
    });
  });

  it('assignManagedClient', () => {
    usersApi.assignManagedClient('u1', 'c1');
    expect(mockApiManager.post).toHaveBeenCalledWith('/v1/users/u1/managed-clients', {
      clientId: 'c1',
    });
  });

  it('removeManagedClient', () => {
    usersApi.removeManagedClient('u1', 'c1');
    expect(mockApiManager.delete).toHaveBeenCalledWith('/v1/users/u1/managed-clients/c1');
  });

  it('exportUsers', () => {
    usersApi.exportUsers({ format: 'csv' } as never);
    expect(mockGet).toHaveBeenCalledWith('/v1/users/export', {
      params: { format: 'csv' },
      responseType: 'blob',
    });
  });

  it('importUsers', async () => {
    mockPost.mockResolvedValue({ data: { imported: 5 } });
    const file = new File(['csv'], 'test.csv');
    await usersApi.importUsers(file, 'create');
    expect(mockPost).toHaveBeenCalledWith('/v1/users/import', expect.any(FormData), {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  });
});

describe('rolesApi', () => {
  it('getAll', () => {
    rolesApi.getAll();
    expect(mockApiManager.get).toHaveBeenCalledWith('/v1/roles');
  });

  it('getById', () => {
    rolesApi.getById('r1');
    expect(mockApiManager.get).toHaveBeenCalledWith('/v1/roles/r1');
  });

  it('create', () => {
    const data = { name: 'Admin' } as never;
    rolesApi.create(data);
    expect(mockApiManager.post).toHaveBeenCalledWith('/v1/roles', data);
  });

  it('update', () => {
    const data = { name: 'Updated' } as never;
    rolesApi.update('r1', data);
    expect(mockApiManager.patch).toHaveBeenCalledWith('/v1/roles/r1', data);
  });

  it('delete', () => {
    rolesApi.delete('r1');
    expect(mockApiManager.delete).toHaveBeenCalledWith('/v1/roles/r1');
  });
});
