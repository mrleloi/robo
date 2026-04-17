import { useMemo } from 'react';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';

import { rolesApi, usersApi } from '../apis/users';
import type {
  CreateRoleDto,
  CreateUserDto,
  GetUsersParams,
  UpdateRoleDto,
  UpdateUserDto,
} from '../types/user.types';

// ─── Query Keys ──────────────────────────────────────────────────────────────

export const userKeys = {
  all: ['users'] as const,
  lists: () => [...userKeys.all, 'list'] as const,
  list: (params?: GetUsersParams) => [...userKeys.lists(), params] as const,
  details: () => [...userKeys.all, 'detail'] as const,
  detail: (id: string) => [...userKeys.details(), id] as const,
  managedClients: (id: string) => [...userKeys.all, 'managed-clients', id] as const,
};

export const roleKeys = {
  all: ['roles'] as const,
  lists: () => [...roleKeys.all, 'list'] as const,
  details: () => [...roleKeys.all, 'detail'] as const,
  detail: (id: string) => [...roleKeys.details(), id] as const,
};

// ─── User Hooks ──────────────────────────────────────────────────────────────

export function useUsers(params?: GetUsersParams) {
  return useQuery({
    queryKey: userKeys.list(params),
    queryFn: () => usersApi.getAll(params),
  });
}

export function useUser(id: string) {
  return useQuery({
    queryKey: userKeys.detail(id),
    queryFn: () => usersApi.getById(id),
    enabled: !!id,
  });
}

export function useCreateUser() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: CreateUserDto) => usersApi.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: userKeys.lists() });
      toast.success('User created successfully');
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Failed to create user');
    },
  });
}

export function useUpdateUser() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdateUserDto }) => usersApi.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: userKeys.all });
      toast.success('User updated successfully');
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Failed to update user');
    },
  });
}

export function useManagedClients(userId: string, enabled = true) {
  return useQuery({
    queryKey: userKeys.managedClients(userId),
    queryFn: () => usersApi.getManagedClients(userId),
    enabled: !!userId && enabled,
  });
}

export function useAssignableClients(userId: string, search?: string, enabled = true) {
  return useQuery({
    queryKey: [...userKeys.managedClients(userId), 'assignable', search],
    queryFn: () => usersApi.getAssignableClients(userId, search),
    enabled: !!userId && enabled,
  });
}

export function useAssignManagedClient() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ userId, clientId }: { userId: string; clientId: string }) =>
      usersApi.assignManagedClient(userId, clientId),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: userKeys.managedClients(variables.userId) });
      toast.success('Client assigned successfully');
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Failed to assign client');
    },
  });
}

export function useRemoveManagedClient() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ userId, clientId }: { userId: string; clientId: string }) =>
      usersApi.removeManagedClient(userId, clientId),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: userKeys.managedClients(variables.userId) });
      toast.success('Client removed successfully');
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Failed to remove client');
    },
  });
}

export function useDeleteUser() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => usersApi.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: userKeys.lists() });
      toast.success('User deleted successfully');
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Failed to delete user');
    },
  });
}

export function useExportUsers() {
  return useMutation({
    mutationFn: (params: GetUsersParams & { format?: 'csv' | 'json' }) =>
      usersApi.exportUsers(params),
    onSuccess: (response, variables) => {
      const blob = new Blob([response.data]);
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `users_export.${variables.format ?? 'csv'}`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
      toast.success('Users exported successfully');
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Failed to export users');
    },
  });
}

export function useBulkImportUsers() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ file, mode }: { file: File; mode?: 'create' | 'upsert' }) =>
      usersApi.importUsers(file, mode),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: userKeys.lists() });
      toast.success('Users imported successfully');
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Failed to import users');
    },
  });
}

// ─── Role Hooks ──────────────────────────────────────────────────────────────

export function useRoles() {
  return useQuery({
    queryKey: roleKeys.all,
    queryFn: () => rolesApi.getAll(),
    staleTime: 5 * 60 * 1000,
  });
}

export function useRole(id: string) {
  return useQuery({
    queryKey: roleKeys.detail(id),
    queryFn: () => rolesApi.getById(id),
    enabled: !!id,
  });
}

export function useCreateRole() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: CreateRoleDto) => rolesApi.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: roleKeys.all });
      toast.success('Role created successfully');
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Failed to create role');
    },
  });
}

export function useUpdateRole() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdateRoleDto }) => rolesApi.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: roleKeys.all });
      toast.success('Role updated successfully');
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Failed to update role');
    },
  });
}

export function useDeleteRole() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => rolesApi.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: roleKeys.all });
      toast.success('Role deleted successfully');
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Failed to delete role');
    },
  });
}

/**
 * Returns a map from roleId -> displayName for rendering role labels.
 */
export function useRoleMap(): Record<string, string> {
  const { data: roles } = useRoles();
  return useMemo(() => {
    if (!roles) return {};
    return Object.fromEntries(roles.map((r) => [r.id, r.displayName]));
  }, [roles]);
}
