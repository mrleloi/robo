import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';

import { settingsApi } from '../apis/settings';
import type {
  AuditLogParams,
  ChangePasswordDto,
  UpdateParameterDto,
} from '../types/settings.types';

// ─── Query Keys ──────────────────────────────────────────────────────────────

export const settingsKeys = {
  all: ['settings'] as const,
  parameters: () => [...settingsKeys.all, 'parameters'] as const,
  auditLogs: () => [...settingsKeys.all, 'audit-logs'] as const,
  auditLogList: (params?: AuditLogParams) => [...settingsKeys.auditLogs(), params] as const,
};

// ─── Parameter Hooks ─────────────────────────────────────────────────────────

export function useParameters() {
  return useQuery({
    queryKey: settingsKeys.parameters(),
    queryFn: () => settingsApi.getParameters(),
  });
}

export function useUpdateParameter() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdateParameterDto }) =>
      settingsApi.updateParameter(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: settingsKeys.parameters() });
      toast.success('Parameter updated successfully');
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Failed to update parameter');
    },
  });
}

// ─── Audit Log Hooks ─────────────────────────────────────────────────────────

export function useAuditLogs(params?: AuditLogParams) {
  return useQuery({
    queryKey: settingsKeys.auditLogList(params),
    queryFn: () => settingsApi.getAuditLogs(params),
  });
}

// ─── Change Password Hook ────────────────────────────────────────────────────

export function useChangePassword() {
  return useMutation({
    mutationFn: (data: ChangePasswordDto) => settingsApi.changePassword(data),
    onSuccess: () => {
      toast.success('Password changed successfully');
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Failed to change password');
    },
  });
}
