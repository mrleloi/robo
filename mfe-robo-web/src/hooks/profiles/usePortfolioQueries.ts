import {
  deletePortfolio,
  getMyPortfolios,
  getPortfolioById,
  updateMyStrategy,
  updatePortfolio,
  type GetMyPortfoliosParams,
} from '@/apis/portfolio';
import { useClientStore } from '@/store/useClientStore';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

/** Returns the effective userId for scoping query keys (null for non-TR). */
function useEffectiveUserId(): string | null {
  return useClientStore((s) => s.selectedClient?.userId ?? null);
}

// Query Keys
export const portfolioKeys = {
  all: ['portfolios'] as const,
  lists: () => [...portfolioKeys.all, 'list'] as const,
  list: (params: GetMyPortfoliosParams, userId: string | null) =>
    [...portfolioKeys.lists(), params, { userId }] as const,
  details: () => [...portfolioKeys.all, 'detail'] as const,
  detail: (id: string, userId: string | null) =>
    [...portfolioKeys.details(), id, { userId }] as const,
};

export function useMyPortfolios(params: GetMyPortfoliosParams = {}) {
  const userId = useEffectiveUserId();
  return useQuery({
    queryKey: portfolioKeys.list(params, userId),
    queryFn: () => getMyPortfolios(params),
  });
}

export function usePortfolio(portfolioId: string | null) {
  const userId = useEffectiveUserId();
  return useQuery({
    queryKey: portfolioKeys.detail(portfolioId ?? '', userId),
    queryFn: () => getPortfolioById(portfolioId!),
    enabled: !!portfolioId,
  });
}

export function useUpdatePortfolio() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      portfolioId,
      data,
    }: {
      portfolioId: string;
      data: { name?: string; description?: string };
    }) => updatePortfolio(portfolioId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: portfolioKeys.all });
    },
  });
}

export function useDeletePortfolio() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (portfolioId: string) => deletePortfolio(portfolioId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: portfolioKeys.all });
    },
  });
}

export function useUpdateStrategy() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (riskLevel: 'high' | 'medium' | 'low') => updateMyStrategy(riskLevel),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: portfolioKeys.all });
    },
  });
}
