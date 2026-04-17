import {
  approveFundingRequest,
  createFundingRequest,
  getFundingRequestById,
  getFundingRequests,
  rejectFundingRequest,
} from '@/apis/fundingRequest';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import type { CreateFundingRequestRequest, GetFundingRequestsParams } from '@/types/fundingRequest';

const fundingRequestKeys = {
  all: ['fundingRequests'] as const,
  lists: () => [...fundingRequestKeys.all, 'list'] as const,
  list: (filters: GetFundingRequestsParams) => [...fundingRequestKeys.lists(), filters] as const,
  details: () => [...fundingRequestKeys.all, 'detail'] as const,
  detail: (id: string) => [...fundingRequestKeys.details(), id] as const,
};

export function useFundingRequests(params?: GetFundingRequestsParams) {
  return useQuery({
    queryKey: fundingRequestKeys.list(params || {}),
    queryFn: () => getFundingRequests(params),
  });
}

export function useFundingRequest(id: string) {
  return useQuery({
    queryKey: fundingRequestKeys.detail(id),
    queryFn: () => getFundingRequestById(id),
    enabled: !!id,
  });
}

export function useCreateFundingRequest() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: CreateFundingRequestRequest) => createFundingRequest(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: fundingRequestKeys.lists() });
    },
  });
}

export function useApproveFundingRequest() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => approveFundingRequest(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: fundingRequestKeys.all });
    },
  });
}

export function useRejectFundingRequest() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, rejectionReason }: { id: string; rejectionReason: string }) =>
      rejectFundingRequest(id, rejectionReason),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: fundingRequestKeys.all });
    },
  });
}
