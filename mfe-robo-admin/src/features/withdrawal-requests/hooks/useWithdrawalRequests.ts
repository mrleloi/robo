import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';

import { withdrawalRequestsApi } from '../apis/withdrawal-requests';
import type {
  ApproveWithdrawRequestData,
  RejectWithdrawRequestData,
  WithdrawRequestListParams,
} from '../types/withdrawal-request.types';

export const withdrawalRequestKeys = {
  all: ['withdrawal-requests'] as const,
  lists: () => [...withdrawalRequestKeys.all, 'list'] as const,
  list: (params: unknown) => [...withdrawalRequestKeys.lists(), params] as const,
  details: () => [...withdrawalRequestKeys.all, 'detail'] as const,
  detail: (id: string) => [...withdrawalRequestKeys.details(), id] as const,
};

export function useWithdrawalRequests(params?: WithdrawRequestListParams) {
  return useQuery({
    queryKey: withdrawalRequestKeys.list(params),
    queryFn: () => withdrawalRequestsApi.getAll(params),
  });
}

export function useWithdrawalRequest(id: string) {
  return useQuery({
    queryKey: withdrawalRequestKeys.detail(id),
    queryFn: () => withdrawalRequestsApi.getById(id),
    enabled: !!id,
  });
}

export function useSubmitWithdrawalRequest() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => withdrawalRequestsApi.submit(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: withdrawalRequestKeys.all });
      toast.success('Withdrawal request submitted successfully');
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Failed to submit withdrawal request');
    },
  });
}

export function useApproveWithdrawalRequest() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data?: ApproveWithdrawRequestData }) =>
      withdrawalRequestsApi.approve(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: withdrawalRequestKeys.all });
      toast.success('Request approved successfully');
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Failed to approve request');
    },
  });
}

export function useRejectWithdrawalRequest() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: RejectWithdrawRequestData }) =>
      withdrawalRequestsApi.reject(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: withdrawalRequestKeys.all });
      toast.success('Request rejected');
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Failed to reject request');
    },
  });
}

export function useProcessWithdrawalRequest() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => withdrawalRequestsApi.process(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: withdrawalRequestKeys.all });
      toast.success('Request processed successfully');
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Failed to process request');
    },
  });
}
