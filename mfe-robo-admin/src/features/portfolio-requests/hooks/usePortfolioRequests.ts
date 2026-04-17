import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';

import { portfolioRequestsApi } from '../apis/portfolio-requests';
import type {
  ApprovePortfolioRequestData,
  PortfolioRequestListParams,
  RejectPortfolioRequestData,
} from '../types/portfolio-request.types';

export const portfolioRequestKeys = {
  all: ['portfolio-requests'] as const,
  lists: () => [...portfolioRequestKeys.all, 'list'] as const,
  list: (params: unknown) => [...portfolioRequestKeys.lists(), params] as const,
  details: () => [...portfolioRequestKeys.all, 'detail'] as const,
  detail: (id: string) => [...portfolioRequestKeys.details(), id] as const,
};

export function usePortfolioRequests(params?: PortfolioRequestListParams) {
  return useQuery({
    queryKey: portfolioRequestKeys.list(params),
    queryFn: () => portfolioRequestsApi.getAll(params),
  });
}

export function usePortfolioRequest(id: string) {
  return useQuery({
    queryKey: portfolioRequestKeys.detail(id),
    queryFn: () => portfolioRequestsApi.getById(id),
    enabled: !!id,
  });
}

export function useApprovePortfolioRequest() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data?: ApprovePortfolioRequestData }) =>
      portfolioRequestsApi.approve(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: portfolioRequestKeys.all });
      toast.success('Request approved successfully');
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Failed to approve request');
    },
  });
}

export function useRejectPortfolioRequest() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: RejectPortfolioRequestData }) =>
      portfolioRequestsApi.reject(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: portfolioRequestKeys.all });
      toast.success('Request rejected');
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Failed to reject request');
    },
  });
}

export function useConfirmPortfolioRequest() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => portfolioRequestsApi.confirm(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: portfolioRequestKeys.all });
      toast.success('Request confirmed successfully');
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Failed to confirm request');
    },
  });
}

export function useCancelPortfolioRequest() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => portfolioRequestsApi.cancel(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: portfolioRequestKeys.all });
      toast.success('Request cancelled');
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Failed to cancel request');
    },
  });
}
