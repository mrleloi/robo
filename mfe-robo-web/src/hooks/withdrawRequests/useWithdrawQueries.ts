import {
  approveWithdrawRequest,
  cancelWithdrawRequest,
  createFundWithdrawal,
  createInvestmentRedemption,
  createRequestCancellation,
  getPendingApprovals,
  getWithdrawRequestById,
  getWithdrawRequests,
  processWithdrawRequest,
  rejectWithdrawRequest,
  submitWithdrawRequest,
} from '@/apis/withdrawRequest';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import type {
  ApproveWithdrawRequestRequest,
  CreateFundWithdrawalRequest,
  CreateInvestmentRedemptionRequest,
  CreateRequestCancellationRequest,
  GetWithdrawRequestsParams,
  RejectWithdrawRequestRequest,
} from '@/types/withdrawRequest';

// Query Keys
export const withdrawRequestKeys = {
  all: ['withdrawRequests'] as const,
  lists: () => [...withdrawRequestKeys.all, 'list'] as const,
  list: (params: GetWithdrawRequestsParams) => [...withdrawRequestKeys.lists(), params] as const,
  pendingApprovals: (params: GetWithdrawRequestsParams) =>
    [...withdrawRequestKeys.all, 'pending-approvals', params] as const,
  details: () => [...withdrawRequestKeys.all, 'detail'] as const,
  detail: (id: string) => [...withdrawRequestKeys.details(), id] as const,
};

export function useWithdrawRequests(params: GetWithdrawRequestsParams = {}) {
  return useQuery({
    queryKey: withdrawRequestKeys.list(params),
    queryFn: () => getWithdrawRequests(params),
  });
}

export function usePendingApprovals(params: GetWithdrawRequestsParams = {}) {
  return useQuery({
    queryKey: withdrawRequestKeys.pendingApprovals(params),
    queryFn: () => getPendingApprovals(params),
  });
}

export function useWithdrawRequest(id: string | null) {
  return useQuery({
    queryKey: withdrawRequestKeys.detail(id || ''),
    queryFn: () => getWithdrawRequestById(id!),
    enabled: !!id,
  });
}

export function useCreateFundWithdrawal() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: CreateFundWithdrawalRequest) => createFundWithdrawal(data),
    onSuccess: () => {
      // Invalidate all withdraw request queries
      queryClient.invalidateQueries({ queryKey: withdrawRequestKeys.all });
    },
  });
}

export function useCreateRequestCancellation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: CreateRequestCancellationRequest) => createRequestCancellation(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: withdrawRequestKeys.all });
    },
  });
}

export function useCreateInvestmentRedemption() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: CreateInvestmentRedemptionRequest) => createInvestmentRedemption(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: withdrawRequestKeys.all });
    },
  });
}

export function useSubmitWithdrawRequest() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => submitWithdrawRequest(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: withdrawRequestKeys.all });
    },
  });
}

export function useApproveWithdrawRequest() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, data }: { id: string; data?: ApproveWithdrawRequestRequest }) =>
      approveWithdrawRequest(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: withdrawRequestKeys.all });
    },
  });
}

export function useRejectWithdrawRequest() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: RejectWithdrawRequestRequest }) =>
      rejectWithdrawRequest(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: withdrawRequestKeys.all });
    },
  });
}

export function useCancelWithdrawRequest() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => cancelWithdrawRequest(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: withdrawRequestKeys.all });
    },
  });
}

export function useProcessWithdrawRequest() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => processWithdrawRequest(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: withdrawRequestKeys.all });
    },
  });
}
