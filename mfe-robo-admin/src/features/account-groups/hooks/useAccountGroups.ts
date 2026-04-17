import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';

import { accountGroupsApi } from '../apis/account-groups';
import type {
  AccountGroupListParams,
  CreateAccountGroupDto,
  UpdateAccountGroupDto,
} from '../types/account-group.types';

export const accountGroupKeys = {
  all: ['account-groups'] as const,
  lists: () => [...accountGroupKeys.all, 'list'] as const,
  list: (params: unknown) => [...accountGroupKeys.lists(), params] as const,
  details: () => [...accountGroupKeys.all, 'detail'] as const,
  detail: (id: string) => [...accountGroupKeys.details(), id] as const,
  members: (id: string) => [...accountGroupKeys.detail(id), 'members'] as const,
};

export function useAccountGroups(params?: AccountGroupListParams) {
  return useQuery({
    queryKey: accountGroupKeys.list(params),
    queryFn: () => accountGroupsApi.getAll(params),
  });
}

export function useAccountGroup(id: string) {
  return useQuery({
    queryKey: accountGroupKeys.detail(id),
    queryFn: () => accountGroupsApi.getById(id),
    enabled: !!id,
  });
}

export function useAccountGroupMembers(id: string) {
  return useQuery({
    queryKey: accountGroupKeys.members(id),
    queryFn: () => accountGroupsApi.getMembers(id),
    enabled: !!id,
  });
}

export function useCreateAccountGroup() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: CreateAccountGroupDto) => accountGroupsApi.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: accountGroupKeys.lists() });
      toast.success('Account group created successfully');
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Failed to create account group');
    },
  });
}

export function useUpdateAccountGroup() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdateAccountGroupDto }) =>
      accountGroupsApi.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: accountGroupKeys.all });
      toast.success('Account group updated successfully');
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Failed to update account group');
    },
  });
}

export function useDeleteAccountGroup() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => accountGroupsApi.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: accountGroupKeys.lists() });
      toast.success('Account group deleted successfully');
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Failed to delete account group');
    },
  });
}
