import {
  cancelPortfolioRequest,
  confirmPortfolioRequest,
  declinePortfolioRequest,
  getMyPortfolioRequests,
  getPendingConfirmations,
  getPortfolioRequestById,
} from '@/apis/portfolioRequest';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import type { GetPortfolioRequestsParams } from '@/types/portfolioRequest';

import { portfolioKeys } from '@/hooks/profiles/usePortfolioQueries';

const portfolioRequestKeys = {
  all: ['portfolioRequests'] as const,
  lists: () => [...portfolioRequestKeys.all, 'list'] as const,
  list: (filters: GetPortfolioRequestsParams) =>
    [...portfolioRequestKeys.lists(), filters] as const,
  pendingConfirmations: () => [...portfolioRequestKeys.all, 'pending-confirmations'] as const,
  details: () => [...portfolioRequestKeys.all, 'detail'] as const,
  detail: (id: string) => [...portfolioRequestKeys.details(), id] as const,
};

export function useMyPortfolioRequests(params?: GetPortfolioRequestsParams) {
  return useQuery({
    queryKey: portfolioRequestKeys.list(params || {}),
    queryFn: () => getMyPortfolioRequests(params),
  });
}

export function usePendingConfirmations() {
  return useQuery({
    queryKey: portfolioRequestKeys.pendingConfirmations(),
    queryFn: () => getPendingConfirmations(),
  });
}

export function usePortfolioRequest(id: string) {
  return useQuery({
    queryKey: portfolioRequestKeys.detail(id),
    queryFn: () => getPortfolioRequestById(id),
    enabled: !!id,
  });
}

export function useConfirmPortfolioRequest() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => confirmPortfolioRequest(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: portfolioRequestKeys.all });
      queryClient.invalidateQueries({ queryKey: portfolioKeys.all });
    },
  });
}

export function useCancelPortfolioRequest() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, reason }: { id: string; reason?: string }) =>
      cancelPortfolioRequest(id, reason),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: portfolioRequestKeys.all });
    },
  });
}

export function useDeclinePortfolioRequest() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, reason }: { id: string; reason?: string }) =>
      declinePortfolioRequest(id, reason),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: portfolioRequestKeys.all });
    },
  });
}
