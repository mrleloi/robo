import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';

import { userPortfoliosApi, type CreatePortfolioChangeRequestDto } from '../apis/user-portfolios';
import type {
  UpdateUserPortfolioDto,
  UserPortfolioListParams,
} from '../types/user-portfolio.types';

export const userPortfolioKeys = {
  all: ['user-portfolios'] as const,
  lists: () => [...userPortfolioKeys.all, 'list'] as const,
  list: (params: unknown) => [...userPortfolioKeys.lists(), params] as const,
  details: () => [...userPortfolioKeys.all, 'detail'] as const,
  detail: (id: string) => [...userPortfolioKeys.details(), id] as const,
};

export function useUserPortfolios(params?: UserPortfolioListParams) {
  return useQuery({
    queryKey: userPortfolioKeys.list(params),
    queryFn: () => userPortfoliosApi.getAll(params),
  });
}

export function useUserPortfolio(id: string) {
  return useQuery({
    queryKey: userPortfolioKeys.detail(id),
    queryFn: () => userPortfoliosApi.getById(id),
    enabled: !!id,
  });
}

export function useUpdateUserPortfolio() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdateUserPortfolioDto }) =>
      userPortfoliosApi.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: userPortfolioKeys.all });
      toast.success('Portfolio updated successfully');
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Failed to update portfolio');
    },
  });
}

export function useDeleteUserPortfolio() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => userPortfoliosApi.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: userPortfolioKeys.lists() });
      toast.success('Portfolio deleted successfully');
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Failed to delete portfolio');
    },
  });
}

export function useActivatePortfolios() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (ids: string[]) => userPortfoliosApi.activateBulk(ids),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: userPortfolioKeys.all });
      toast.success(`${variables.length} portfolio(s) activated successfully`);
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Failed to activate portfolios');
    },
  });
}

export function useCreatePortfolioChangeRequest() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: CreatePortfolioChangeRequestDto) =>
      userPortfoliosApi.createChangeRequest(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: userPortfolioKeys.all });
      toast.success('Portfolio change request created successfully');
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Failed to create change request');
    },
  });
}

export function useExportUserPortfolios() {
  return useMutation({
    mutationFn: () => userPortfoliosApi.exportAll(),
    onSuccess: (response) => {
      downloadBlob(response, 'user-portfolios');
      toast.success('Portfolios exported successfully');
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Failed to export portfolios');
    },
  });
}

export function useExportPortfolioAllocations() {
  return useMutation({
    mutationFn: () => userPortfoliosApi.exportAllocations(),
    onSuccess: (response) => {
      downloadBlob(response, 'portfolio-allocations');
      toast.success('Allocations exported successfully');
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Failed to export allocations');
    },
  });
}

function downloadBlob(
  response: { headers: Record<string, unknown>; data: Blob },
  fallbackPrefix: string,
) {
  const disposition = response.headers['content-disposition'] as string | undefined;
  const match = disposition?.match(/filename[^;=\n]*=["']?([^"';\n]+)["']?/);
  const filename =
    match?.[1].trim() ?? `${fallbackPrefix}-${new Date().toISOString().slice(0, 10)}.xlsx`;

  const blob = new Blob([response.data], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const url = window.URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.URL.revokeObjectURL(url);
}
