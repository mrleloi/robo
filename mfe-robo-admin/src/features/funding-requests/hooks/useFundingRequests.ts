import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';

import { fundingRequestsApi } from '../apis/funding-requests';
import type {
  FundingRequestListParams,
  RejectFundingRequestData,
} from '../types/funding-request.types';

export const fundingRequestKeys = {
  all: ['funding-requests'] as const,
  lists: () => [...fundingRequestKeys.all, 'list'] as const,
  list: (params: unknown) => [...fundingRequestKeys.lists(), params] as const,
  details: () => [...fundingRequestKeys.all, 'detail'] as const,
  detail: (id: string) => [...fundingRequestKeys.details(), id] as const,
};

export function useFundingRequests(params?: FundingRequestListParams) {
  return useQuery({
    queryKey: fundingRequestKeys.list(params),
    queryFn: () => fundingRequestsApi.getAll(params),
  });
}

export function useFundingRequest(id: string) {
  return useQuery({
    queryKey: fundingRequestKeys.detail(id),
    queryFn: () => fundingRequestsApi.getById(id),
    enabled: !!id,
  });
}

export function useApproveFundingRequest() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => fundingRequestsApi.approve(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: fundingRequestKeys.all });
      toast.success('Request approved successfully');
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Failed to approve request');
    },
  });
}

export function useRejectFundingRequest() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: RejectFundingRequestData }) =>
      fundingRequestsApi.reject(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: fundingRequestKeys.all });
      toast.success('Request rejected');
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Failed to reject request');
    },
  });
}
