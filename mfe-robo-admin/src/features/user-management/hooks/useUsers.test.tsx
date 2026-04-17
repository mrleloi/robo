import type { ReactNode } from 'react';

import { createTestQueryClient } from '@/test/utils/render';
import { QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import {
  roleKeys,
  useAssignableClients,
  useAssignManagedClient,
  useBulkImportUsers,
  useCreateRole,
  useCreateUser,
  useDeleteRole,
  useDeleteUser,
  useExportUsers,
  useManagedClients,
  useRemoveManagedClient,
  userKeys,
  useRole,
  useRoleMap,
  useRoles,
  useUpdateRole,
  useUpdateUser,
  useUser,
  useUsers,
} from './useUsers';

const { mockUsersApi, mockRolesApi } = vi.hoisted(() => ({
  mockUsersApi: {
    getAll: vi.fn().mockResolvedValue([]),
    getById: vi.fn().mockResolvedValue({}),
    create: vi.fn().mockResolvedValue({}),
    update: vi.fn().mockResolvedValue({}),
    delete: vi.fn().mockResolvedValue({}),
    getManagedClients: vi.fn().mockResolvedValue([]),
    getAssignableClients: vi.fn().mockResolvedValue([]),
    assignManagedClient: vi.fn().mockResolvedValue({}),
    removeManagedClient: vi.fn().mockResolvedValue({}),
    exportUsers: vi.fn().mockResolvedValue({ data: '' }),
    importUsers: vi.fn().mockResolvedValue({}),
  },
  mockRolesApi: {
    getAll: vi.fn().mockResolvedValue([]),
    getById: vi.fn().mockResolvedValue({}),
    create: vi.fn().mockResolvedValue({}),
    update: vi.fn().mockResolvedValue({}),
    delete: vi.fn().mockResolvedValue({}),
  },
}));

vi.mock('../apis/users', () => ({
  usersApi: mockUsersApi,
  rolesApi: mockRolesApi,
}));

function wrapper({ children }: { children: ReactNode }) {
  const qc = createTestQueryClient();
  return <QueryClientProvider client={qc}>{children}</QueryClientProvider>;
}

describe('userKeys', () => {
  it('generates query keys', () => {
    expect(userKeys.all).toEqual(['users']);
    expect(userKeys.lists()).toEqual(['users', 'list']);
    expect(userKeys.list({ page: 1 })).toEqual(['users', 'list', { page: 1 }]);
    expect(userKeys.details()).toEqual(['users', 'detail']);
    expect(userKeys.detail('1')).toEqual(['users', 'detail', '1']);
  });
});

describe('roleKeys', () => {
  it('generates query keys', () => {
    expect(roleKeys.all).toEqual(['roles']);
    expect(roleKeys.lists()).toEqual(['roles', 'list']);
    expect(roleKeys.details()).toEqual(['roles', 'detail']);
    expect(roleKeys.detail('1')).toEqual(['roles', 'detail', '1']);
  });
});

describe('useUsers', () => {
  it('calls usersApi.getAll', async () => {
    mockUsersApi.getAll.mockResolvedValue([{ id: '1', username: 'admin' }]);
    const { result } = renderHook(() => useUsers(), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(mockUsersApi.getAll).toHaveBeenCalled();
  });
});

describe('useUser', () => {
  it('calls usersApi.getById', async () => {
    mockUsersApi.getById.mockResolvedValue({ id: '1' });
    const { result } = renderHook(() => useUser('1'), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(mockUsersApi.getById).toHaveBeenCalledWith('1');
  });
});

describe('useCreateUser', () => {
  it('returns a mutation', () => {
    const { result } = renderHook(() => useCreateUser(), { wrapper });
    expect(result.current.mutateAsync).toBeDefined();
  });
});

describe('useUpdateUser', () => {
  it('returns a mutation', () => {
    const { result } = renderHook(() => useUpdateUser(), { wrapper });
    expect(result.current.mutateAsync).toBeDefined();
  });
});

describe('useManagedClients', () => {
  it('calls usersApi.getManagedClients when enabled', async () => {
    mockUsersApi.getManagedClients.mockResolvedValue([{ clientId: 'c1' }]);
    const { result } = renderHook(() => useManagedClients('u1', true), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(mockUsersApi.getManagedClients).toHaveBeenCalledWith('u1');
  });

  it('does not fetch when disabled', () => {
    const { result } = renderHook(() => useManagedClients('u1', false), { wrapper });
    expect(result.current.fetchStatus).toBe('idle');
  });
});

describe('useAssignableClients', () => {
  it('calls usersApi.getAssignableClients', async () => {
    mockUsersApi.getAssignableClients.mockResolvedValue([]);
    const { result } = renderHook(() => useAssignableClients('u1', 'john'), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(mockUsersApi.getAssignableClients).toHaveBeenCalledWith('u1', 'john');
  });

  it('does not fetch when disabled', () => {
    const { result } = renderHook(() => useAssignableClients('u1', undefined, false), { wrapper });
    expect(result.current.fetchStatus).toBe('idle');
  });
});

describe('useAssignManagedClient', () => {
  it('returns a mutation', () => {
    const { result } = renderHook(() => useAssignManagedClient(), { wrapper });
    expect(result.current.mutateAsync).toBeDefined();
  });
});

describe('useRemoveManagedClient', () => {
  it('returns a mutation', () => {
    const { result } = renderHook(() => useRemoveManagedClient(), { wrapper });
    expect(result.current.mutateAsync).toBeDefined();
  });
});

describe('useDeleteUser', () => {
  it('returns a mutation', () => {
    const { result } = renderHook(() => useDeleteUser(), { wrapper });
    expect(result.current.mutateAsync).toBeDefined();
  });
});

describe('useExportUsers', () => {
  it('returns a mutation', () => {
    const { result } = renderHook(() => useExportUsers(), { wrapper });
    expect(result.current.mutateAsync).toBeDefined();
  });
});

describe('useBulkImportUsers', () => {
  it('returns a mutation', () => {
    const { result } = renderHook(() => useBulkImportUsers(), { wrapper });
    expect(result.current.mutateAsync).toBeDefined();
  });
});

describe('useRoles', () => {
  it('calls rolesApi.getAll', async () => {
    mockRolesApi.getAll.mockResolvedValue([{ id: '1', displayName: 'Admin' }]);
    const { result } = renderHook(() => useRoles(), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(mockRolesApi.getAll).toHaveBeenCalled();
  });
});

describe('useRole', () => {
  it('calls rolesApi.getById', async () => {
    mockRolesApi.getById.mockResolvedValue({ id: '1' });
    const { result } = renderHook(() => useRole('1'), { wrapper });
    await waitFor(() => expect(result.current.isSuccess).toBe(true));
  });
});

describe('useCreateRole', () => {
  it('returns a mutation', () => {
    const { result } = renderHook(() => useCreateRole(), { wrapper });
    expect(result.current.mutateAsync).toBeDefined();
  });
});

describe('useUpdateRole', () => {
  it('returns a mutation', () => {
    const { result } = renderHook(() => useUpdateRole(), { wrapper });
    expect(result.current.mutateAsync).toBeDefined();
  });
});

describe('useDeleteRole', () => {
  it('returns a mutation', () => {
    const { result } = renderHook(() => useDeleteRole(), { wrapper });
    expect(result.current.mutateAsync).toBeDefined();
  });
});

describe('useRoleMap', () => {
  it('returns empty map when no roles', () => {
    mockRolesApi.getAll.mockResolvedValue([]);
    const { result } = renderHook(() => useRoleMap(), { wrapper });
    expect(result.current).toEqual({});
  });
});
